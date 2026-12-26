import type { Node, Root } from 'mdast';
import type { Plugin, Transformer } from 'unified';
import type { Location } from 'vfile-location';

import { visitParents } from 'unist-util-visit-parents';
import { location } from 'vfile-location';
import { z } from 'zod';

import type { CompiledField } from './frontmatter.js';
import type { CompiledBuckets, CompiledRule, ProseMatch } from './rules.js';

import { lintFrontmatter } from './frontmatter.js';
import {
	applyReplacements,
	collect,
	compileBuckets,
	compilePatterns,
	compileTerms,
	compileWords,
	orderRules,
	patternsSchema,
	resolveOverlaps,
	termsSchema,
	wordsSchema,
} from './rules.js';
import { diacriticsMarks } from './words.js';

declare module 'unified' {
	interface Data {
		editorialFixes?: boolean;
	}
}

const fieldSchema = z.object({
	patterns: z.union([z.boolean(), patternsSchema]).optional(),
	terms: z.union([z.boolean(), termsSchema]).optional(),
	words: z.union([z.boolean(), wordsSchema]).optional(),
});

const optionsSchema = z.object({
	frontmatter: z.record(z.string(), fieldSchema).default({}),
	marks: z.array(z.string()).default(diacriticsMarks),
	patterns: patternsSchema.default([]),
	skip: z.array(z.string()).default(['blockquote']),
	terms: termsSchema.default([]),
	words: wordsSchema.default([]),
});

type RemarkProseRulesOptions = z.input<typeof optionsSchema>;

export function remarkProseRules(options: RemarkProseRulesOptions = {}): Plugin<[], Root> {
	const settings = optionsSchema.parse(options);
	const buckets = compileBuckets(settings, settings.marks);
	const rules = orderRules(buckets);
	const fields = compileFields(settings, buckets);
	const skip = new Set(settings.skip);

	return function () {
		// Set by a batch fix run; unset on format-on-save, so terminology stays quickfix-only there
		// eslint-disable-next-line unicorn/no-this-outside-of-class -- `this` is the processor in a unified attacher
		const shouldFix = this.data('editorialFixes') === true;

		return function (tree, file) {
			const source = String(file.value);
			const place = location(file);

			visitParents(tree, 'text', (node, ancestors) => {
				if (ancestors.some((ancestor) => skip.has(ancestor.type))) return;

				const matches = resolveOverlaps(
					rules.flatMap((rule) => collect(node.value, rule, shouldFix)),
				);

				for (const match of matches) {
					const position = toPlace(
						{ base: node.position?.start.offset, match, text: node.value },
						place,
						source,
					);

					report(file, match, { canFix: true, nodes: [...ancestors, node], position });
				}

				// Rewriting last keeps node.position describing the string the matches were found in
				node.value = applyReplacements(node.value, matches);
			});

			if (fields.length === 0) return;

			visitParents(tree, 'yaml', (node, ancestors) => {
				const result = lintFrontmatter(node, fields, shouldFix, source);

				if (!result) return;

				for (const match of result.matches) {
					const position = match.isPlaced
						? toPlace({ base: result.bodyOffset, match, text: node.value }, place, source)
						: undefined;

					report(file, match, {
						canFix: result.canFix,
						nodes: [...ancestors, node],
						position,
					});
				}

				node.value = result.value;
			});
		};
	};
}

function report(
	file: Parameters<Transformer<Root>>[1],
	match: ProseMatch,
	{
		canFix,
		nodes,
		position,
	}: { canFix: boolean; nodes: Array<Node>; position: ReturnType<typeof toPlace> },
) {
	const message = file.message(match.reason, {
		ancestors: nodes,
		place: position ?? nodes.at(-1)?.position,
		ruleId: 'prose-rules',
		source: 'remark-prose-rules',
	});

	message.actual = match.value;

	// Without a verified span a quickfix would rewrite the whole node
	if (position && canFix) message.expected = [match.replacement];
}

function compileFields(
	settings: z.output<typeof optionsSchema>,
	buckets: CompiledBuckets,
): Array<CompiledField> {
	return Object.entries(settings.frontmatter)
		.map(([path, field]) => ({
			rules: orderRules({
				patterns: resolveBucket(field.patterns, buckets.patterns, compilePatterns),
				terms: resolveBucket(field.terms, buckets.terms, compileTerms),
				words: resolveBucket(field.words, buckets.words, (words) =>
					compileWords(words, settings.marks),
				),
			}),
			segments: path.split('.'),
		}))
		.filter((field) => field.rules.length > 0);
}

function resolveBucket<Value>(
	field: Array<Value> | boolean | undefined,
	inherited: Array<CompiledRule>,
	compile: (values: Array<Value>) => Array<CompiledRule>,
) {
	if (field === undefined || field === false) return [];
	if (field === true) return inherited;

	return compile(field);
}

// Checking the match alone passes a span shifted along a run like `......`
// Returning nothing leaves the caller to fall back rather than emit a shifted range
function toPlace(
	{ base, match, text }: { base: number | undefined; match: ProseMatch; text: string },
	place: Location,
	source: string,
) {
	if (base === undefined) return;

	const start = base + match.start;
	const end = base + match.end;

	if (source.slice(base, end) !== text.slice(0, match.end)) return;

	// `&amp;` and `\\` decode to their own first character, which the prefix check cannot tell apart
	if (source.slice(base, base + text.length) !== text && /[&\\]/.test(source.slice(start, end)))
		return;

	const startPoint = place.toPoint(start);
	const endPoint = place.toPoint(end);

	if (!startPoint || !endPoint) return;

	return { end: endPoint, start: startPoint };
}

export { diacriticsMarks, diacriticsWords } from './words.js';

export type { RemarkProseRulesOptions };
