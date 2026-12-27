import { definePlaygroundConfig } from '../../playwright.base.ts';

// Dev serves scripts under unhashed names, which the refresh ignores
export default definePlaygroundConfig({
	playground: 'astro-refresh',
	port: 4335,
	server: 'preview',
});
