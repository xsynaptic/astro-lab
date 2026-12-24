import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createStylesheetLoader } from '../../src/stylesheet.js';

beforeEach(() => {
	vi.spyOn(console, 'warn').mockReturnValue();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('createStylesheetLoader with a function', () => {
	test('runs the function once, however many triggers ask', async () => {
		const load = vi.fn(() => Promise.resolve());
		const loadStylesheet = createStylesheetLoader(load);

		await Promise.all([loadStylesheet(), loadStylesheet()]);

		expect(load).toHaveBeenCalledOnce();
		expect(loadStylesheet()).toBeUndefined();
	});

	test('resolves after a failure, and tries again on the next call', async () => {
		const load = vi.fn(() => Promise.resolve()).mockRejectedValueOnce(new Error('offline'));
		const loadStylesheet = createStylesheetLoader(load);

		await expect(loadStylesheet()).resolves.toBeUndefined();
		expect(console.warn).toHaveBeenCalledOnce();

		await loadStylesheet();
		expect(load).toHaveBeenCalledTimes(2);
	});
});
