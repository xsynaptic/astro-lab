import { defineConfig } from 'tsdown';

export default defineConfig({
	copy: ['src/show-more/show-more.css'],
	dts: true,
	entry: {
		'pagination-controls': 'src/pagination-controls/index.ts',
		'path-suggestions': 'src/path-suggestions/index.ts',
		'progress-loading': 'src/progress-loading/index.ts',
		'progress-reading': 'src/progress-reading/index.ts',
		'show-more': 'src/show-more/index.ts',
		'top-button': 'src/top-button/index.ts',
	},
	format: 'esm',
	publint: true,
	sourcemap: true,
});
