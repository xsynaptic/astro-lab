import { defineConfig } from 'astro/config';

export default defineConfig({
	// Astro inlines small scripts, which leaves no file name to compare
	vite: { build: { assetsInlineLimit: 0 } },
});
