import type { Options as RetextSmartypantsOptions } from 'retext-smartypants';

import { retext } from 'retext';
import retextSmartypants from 'retext-smartypants';

import { cacheProcessor } from './processor-cache.js';

const defaultOptions: RetextSmartypantsOptions = { dashes: 'oldschool' };

export function stylizeText(input: string, options?: RetextSmartypantsOptions): string {
	const resolvedOptions = { ...defaultOptions, ...options };

	return String(getProcessor(resolvedOptions).processSync(input)).trim();
}

function createProcessor(options: RetextSmartypantsOptions) {
	return retext().use(retextSmartypants, options).freeze();
}

const getProcessor = cacheProcessor(createProcessor);
