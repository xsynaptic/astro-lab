import { z } from 'zod';

export const patternsSchema = z.array(
	z.object({ message: z.string(), pattern: z.string(), replace: z.string() }),
);

export const termsSchema = z.array(z.tuple([z.string(), z.string()]));

export const wordsSchema = z.array(z.string());

const punctuation = String.raw`[\.,;:!?'"’”)]`;

const sentenceStart = /\w+[!.?]\)? $/;

// `\b` only knows ASCII letters, so it treats é or ü as the edge of a word
const wordStart = String.raw`(?<![\p{L}\p{M}\p{N}_])`;
const wordEnd = String.raw`(?![\p{L}\p{M}\p{N}_])`;

interface RuleSource {
	patterns: z.output<typeof patternsSchema>;
	terms: z.output<typeof termsSchema>;
	words: z.output<typeof wordsSchema>;
}

export interface CompiledBuckets {
	patterns: Array<CompiledRule>;
	terms: Array<CompiledRule>;
	words: Array<CompiledRule>;
}

export interface CompiledRule {
	// Editorial rules report but only rewrite under the fix flag
	isEditorial: boolean;
	matcher: RegExp;
	reason: (value: string, replacement: string) => string;
	resolve: (match: RegExpExecArray, text: string) => string | undefined;
}

export interface ProseMatch {
	end: number;
	isFixable: boolean;
	reason: string;
	replacement: string;
	start: number;
	value: string;
}

export type Replacement = Pick<ProseMatch, 'end' | 'isFixable' | 'replacement' | 'start'>;

// Each derived pattern maps one character to one character, so the match and the word align by index
// Transferring case per position keeps multi-word title case, which a whole-string check cannot
function applyCasing(value: string, corrected: string) {
	let result = '';
	let index = 0;

	for (const char of corrected) {
		const original = value.charAt(index);

		result += original === original.toLowerCase() ? char : char.toUpperCase();
		index += char.length;
	}

	return result;
}

export function applyReplacements(text: string, matches: ReadonlyArray<Replacement>) {
	let result = '';
	let cursor = 0;

	for (const match of matches) {
		if (!match.isFixable) continue;

		result += text.slice(cursor, match.start) + match.replacement;
		cursor = match.end;
	}

	return result + text.slice(cursor);
}

export function collect(text: string, rule: CompiledRule, shouldFix: boolean) {
	const matches: Array<ProseMatch> = [];

	rule.matcher.lastIndex = 0;

	let match: null | RegExpExecArray;

	while ((match = rule.matcher.exec(text))) {
		const value = match[0];
		const replacement = rule.resolve(match, text);

		if (replacement === undefined || replacement === value) continue;

		matches.push({
			end: match.index + value.length,
			isFixable: shouldFix || !rule.isEditorial,
			reason: rule.reason(value, replacement),
			replacement,
			start: match.index,
			value,
		});
	}

	return matches;
}

// Compiling once here rather than per node is most of the speed win over the textlint rules
export function compileBuckets(source: RuleSource, marks: ReadonlyArray<string>): CompiledBuckets {
	return {
		patterns: compilePatterns(source.patterns),
		terms: compileTerms(source.terms),
		words: compileWords(source.words, marks),
	};
}

export function compilePatterns(patterns: z.output<typeof patternsSchema>): Array<CompiledRule> {
	return patterns.map((pattern) => {
		const matcher = new RegExp(pattern.pattern, '');

		return {
			isEditorial: false,
			matcher: new RegExp(pattern.pattern, 'g'),
			reason: () => pattern.message,
			resolve: (match: RegExpExecArray) => substitute(match[0], matcher, pattern.replace),
		};
	});
}

export function compileTerms(terms: z.output<typeof termsSchema>): Array<CompiledRule> {
	return terms.map(([pattern, replacement]) => {
		const matcher = new RegExp(pattern, 'i');

		return {
			isEditorial: true,
			matcher: new RegExp(guardBoundaries(pattern), 'igm'),
			reason: (value: string, next: string) =>
				`Incorrect term: “${value.trim()}”, use “${next.trim()}” instead`,
			resolve: (match: RegExpExecArray, text: string) =>
				resolveTerm(matcher, replacement, match, text),
		};
	});
}

export function compileWords(
	words: z.output<typeof wordsSchema>,
	marks: ReadonlyArray<string>,
): Array<CompiledRule> {
	// An empty list would compile to `\b(?:)\b`, which matches endlessly at every word boundary
	if (words.length === 0) return [];

	const corrections = words.map((word) => {
		const source = getPattern(word, marks);

		return { pattern: new RegExp(`${wordStart}${source}${wordEnd}`, 'iu'), source, word };
	});

	return [
		{
			isEditorial: false,
			matcher: new RegExp(
				`${wordStart}(?:${corrections.map((correction) => correction.source).join('|')})${wordEnd}`,
				'giu',
			),
			reason: (value: string, replacement: string) =>
				`Incorrect usage of the word: “${value}”, use “${replacement}” instead`,
			resolve: (match: RegExpExecArray) => getCorrection(corrections, match[0]),
		},
	];
}

// The alternation regex reports that a word matched, not which one
function getCorrection(
	corrections: ReadonlyArray<{ pattern: RegExp; word: string }>,
	value: string,
) {
	for (const correction of corrections) {
		if (!correction.pattern.test(value)) continue;

		return applyCasing(
			value,
			value.replace(correction.pattern, () => correction.word),
		);
	}
	return;
}

// Turn each diacritic into a class matching that letter with or without its mark: décor → d[éèêëe]cor
function getPattern(word: string, markGroups: ReadonlyArray<string>) {
	let pattern = '';

	for (const char of word) {
		const group = markGroups.find((marks) =>
			marks.slice(0, -1).toLowerCase().includes(char.toLowerCase()),
		);

		pattern += group ? `[${group}]` : char;
	}

	return pattern;
}

// Leading boundary rejects a hyphen, word character, or dot; the dot skips file extensions
// Trailing boundary wants a space, punctuation, or end of string
// A pattern carrying its own lookarounds is left alone
function guardBoundaries(pattern: string) {
	if (pattern.startsWith('(?<') || pattern.includes('(?=') || pattern.includes('(?!')) {
		return pattern;
	}
	return String.raw`(?<=^|[^-\w])(?<!\.)\b${pattern}\b(?= |${punctuation} |${punctuation}${punctuation}|${punctuation}$|$)`;
}

export function orderRules(buckets: CompiledBuckets) {
	// Words stay first so an identical span beats a term on the stable sort in `resolveOverlaps`
	return [...buckets.words, ...buckets.terms, ...buckets.patterns];
}

// Rules match independently, so two can land on the same span
// The earlier and longer match wins; the rest are dropped rather than spliced over each other
export function resolveOverlaps(matches: Array<ProseMatch>) {
	matches.sort((a, b) => a.start - b.start || b.end - a.end);

	const resolved: Array<ProseMatch> = [];

	let cursor = 0;

	for (const match of matches) {
		if (match.start < cursor) continue;

		resolved.push(match);
		cursor = match.end;
	}

	return resolved;
}

function resolveTerm(
	matcher: RegExp,
	replacement: string,
	match: RegExpExecArray,
	text: string,
): string {
	const value = match[0];
	const tag = 'xyz';

	// textlint pads the match so a bare pattern can still resolve $n captures; ported as-is
	const padded = substitute(`${tag} ${value} ${tag}`, matcher, replacement);
	const next = padded.slice(tag.length + 1, -(tag.length + 1));

	const isSentenceStart = match.index === 0 || sentenceStart.test(text.slice(0, match.index));

	return isSentenceStart && upperFirst(value) === value ? upperFirst(next) : next;
}

function substitute(value: string, matcher: RegExp, replacement: string) {
	// eslint-disable-next-line unicorn/no-unsafe-string-replacement -- $n captures are the point
	return value.replace(matcher, replacement);
}

function upperFirst(text: string) {
	return text.charAt(0).toUpperCase() + text.slice(1);
}
