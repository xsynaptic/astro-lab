import type { Yaml } from 'mdast';
import type { Scalar } from 'yaml';

import { isMap, isScalar, isSeq, parseDocument } from 'yaml';

import type { CompiledRule, ProseMatch, Replacement } from './rules.js';

import { applyReplacements, collect, resolveOverlaps } from './rules.js';

interface FrontmatterResult {
	bodyOffset: number;
	canFix: boolean;
	matches: Array<ScalarMatch>;
	value: string;
}

interface ScalarMatch extends ProseMatch {
	isPlaced: boolean;
}

interface ScalarResult {
	fix: Replacement | undefined;
	matches: Array<ScalarMatch>;
}

export interface CompiledField {
	rules: Array<CompiledRule>;
	segments: Array<string>;
}

// Splicing the body keeps the original styling; reserializing would restyle every file
export function lintFrontmatter(
	node: Yaml,
	fields: ReadonlyArray<CompiledField>,
	shouldFix: boolean,
	source: string,
): FrontmatterResult | undefined {
	const start = node.position?.start.offset;

	if (start === undefined) return;

	const bodyOffset = source.indexOf('\n', start) + 1;

	if (bodyOffset === 0 || source.slice(bodyOffset, bodyOffset + node.value.length) !== node.value) {
		return;
	}

	const document = parseDocument(node.value);

	const results = fields
		.flatMap((field) =>
			resolveScalars(document.contents, field.segments).map((scalar) =>
				lintScalar(scalar, field.rules, node.value, shouldFix),
			),
		)
		.filter((result) => result !== undefined);

	const matches = results.flatMap((result) => result.matches);
	const fixes = results.map((result) => result.fix).filter((fix) => fix !== undefined);

	if (fixes.length === 0) return { bodyOffset, canFix: true, matches, value: node.value };

	fixes.sort((a, b) => a.start - b.start);

	const value = applyReplacements(node.value, fixes);
	const reparsed = parseDocument(value);

	// A replacement carrying YAML syntax would restructure the block rather than correct a word
	const canFix =
		reparsed.errors.length === 0 &&
		JSON.stringify(reparsed.toJSON()) === JSON.stringify(document.toJSON());

	return { bodyOffset, canFix, matches, value: canFix ? value : node.value };
}

// Updates the parsed scalar too, so the document carries the intended result for the reparse check
function lintScalar(
	scalar: Scalar,
	rules: ReadonlyArray<CompiledRule>,
	body: string,
	shouldFix: boolean,
): ScalarResult | undefined {
	const value = scalar.value;

	if (typeof value !== 'string' || !scalar.range) return;

	const [start, valueEnd] = scalar.range;

	// A quoted scalar carries quotes and escapes, so its offsets no longer track the source
	const isPlain = body.slice(start, valueEnd) === value;

	const matches = resolveOverlaps(rules.flatMap((rule) => collect(value, rule, shouldFix))).map(
		(match) => ({ ...match, isFixable: match.isFixable && isPlain }),
	);

	if (matches.length === 0) return;

	const next = applyReplacements(value, matches);
	const isChanged = isPlain && next !== value;

	if (isChanged) scalar.value = next;

	return {
		fix: isChanged ? { end: valueEnd, isFixable: true, replacement: next, start } : undefined,
		matches: matches.map((match) => ({
			...match,
			end: start + match.end,
			isPlaced: isPlain,
			start: start + match.start,
		})),
	};
}

// A `[]` segment forks the walk, so every item continues down the remaining path
function resolveScalars(node: unknown, segments: ReadonlyArray<string>): Array<Scalar> {
	let current = node;

	for (const [index, segment] of segments.entries()) {
		if (!isMap(current)) return [];

		const isSequence = segment.endsWith('[]');
		const value = current.get(isSequence ? segment.slice(0, -2) : segment, true);

		if (!isSequence) {
			current = value;
			continue;
		}

		if (!isSeq(value)) return [];

		const rest = segments.slice(index + 1);

		return value.items.flatMap((item) => resolveScalars(item, rest));
	}

	return isScalar(current) ? [current] : [];
}
