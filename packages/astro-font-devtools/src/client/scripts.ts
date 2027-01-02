import type { CatalogFont } from '../shared/types.js';

const scriptLabels: Record<string, string> = {
	arabic: 'Arabic',
	armenian: 'Armenian',
	bengali: 'Bengali',
	cherokee: 'Cherokee',
	'chinese-hongkong': 'Chinese (Hong Kong)',
	'chinese-simplified': 'Chinese (Simplified)',
	'chinese-traditional': 'Chinese (Traditional)',
	cyrillic: 'Cyrillic',
	devanagari: 'Devanagari',
	ethiopic: 'Ethiopic',
	georgian: 'Georgian',
	greek: 'Greek',
	gujarati: 'Gujarati',
	gurmukhi: 'Gurmukhi',
	hebrew: 'Hebrew',
	japanese: 'Japanese',
	kannada: 'Kannada',
	khmer: 'Khmer',
	korean: 'Korean',
	latin: 'Latin',
	malayalam: 'Malayalam',
	myanmar: 'Myanmar',
	sinhala: 'Sinhala',
	tamil: 'Tamil',
	telugu: 'Telugu',
	thai: 'Thai',
};

export function scriptLabel(script: string): string {
	return scriptLabels[script] ?? toTitleCase(script);
}

// These subsets are sets of symbols rather than writing systems
const auxiliarySubsets = new Set(['braille', 'emoji', 'math', 'menu', 'symbols']);

// Scripts that fewer families than this support are left out of the picker
const scriptThreshold = 5;

export function sortedScripts(fonts: Array<CatalogFont>): Array<string> {
	const counts = new Map<string, number>();
	for (const font of fonts) {
		for (const script of toBaseScripts(font.scripts)) {
			counts.set(script, (counts.get(script) ?? 0) + 1);
		}
	}

	return [...counts.keys()]
		.filter((script) => (counts.get(script) ?? 0) >= scriptThreshold)
		.toSorted((first, second) => {
			const byCount = (counts.get(second) ?? 0) - (counts.get(first) ?? 0);

			return byCount === 0 ? first.localeCompare(second) : byCount;
		});
}

// Vietnamese and the `-ext` subsets only add letters to an existing script, so they count as that script
export function toBaseScripts(scripts: Array<string>): Array<string> {
	const base = new Set<string>();
	for (const subset of scripts) {
		if (auxiliarySubsets.has(subset)) continue;
		base.add(subset === 'vietnamese' ? 'latin' : subset.replace(/-ext$/, ''));
	}

	return [...base];
}

function toTitleCase(raw: string): string {
	return raw
		.split('-')
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' ');
}
