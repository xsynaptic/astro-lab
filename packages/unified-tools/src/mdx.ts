import type { Options as RehypeSanitizeOptions } from 'rehype-sanitize';

import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';

import { cacheProcessor } from './processor-cache.js';

// Default options for stripping all tags
const defaultOptions: RehypeSanitizeOptions = { tagNames: [] };

export function sanitizeMdx(
	input: string,
	options: RehypeSanitizeOptions = defaultOptions,
): string {
	return String(getProcessor(options).processSync(input))
		.replaceAll(/\s+/g, ' ') // Normalize whitespace
		.trim();
}

function createProcessor(options: RehypeSanitizeOptions) {
	return unified()
		.use(remarkParse)
		.use(remarkMdx)
		.use(remarkRehype)
		.use(rehypeSanitize, options)
		.use(rehypeStringify)
		.freeze();
}

const getProcessor = cacheProcessor(createProcessor);
