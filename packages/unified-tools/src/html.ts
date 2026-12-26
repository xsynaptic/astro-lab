import type { Options as RehypeSanitizeOptions } from 'rehype-sanitize';

import rehypeParse from 'rehype-parse';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';

import { cacheProcessor } from './processor-cache.js';

export function sanitizeHtml(input: string, options?: RehypeSanitizeOptions): string {
	const processor = getProcessor(options);

	return String(processor.processSync(input));
}

// Handy shortcut for when you just want to strip tags from text
export function stripTags(input: string, options?: RehypeSanitizeOptions): string {
	return sanitizeHtml(input, { ...options, tagNames: [] });
}

function createProcessor(options?: RehypeSanitizeOptions) {
	return unified()
		.use(rehypeParse, { fragment: true })
		.use(rehypeSanitize, options)
		.use(rehypeStringify)
		.freeze();
}

const getProcessor = cacheProcessor(createProcessor);
