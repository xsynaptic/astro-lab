import { describe, expect, test } from 'vitest';

import { resolveShareKitIcon } from '../../src/icons.js';

describe('resolveShareKitIcon', () => {
	test('reads a bare path as a filled glyph on the 24 grid', () => {
		expect(resolveShareKitIcon('M0 0h24v24H0z')).toEqual({
			attributes: { fill: 'currentColor' },
			paths: ['M0 0h24v24H0z'],
			viewBox: '0 0 24 24',
		});
	});

	test('keeps a shape on its own grid, with every path in order', () => {
		const resolved = resolveShareKitIcon({ d: ['M1 1', 'M2 2'], viewBox: '0 0 256 256' });

		expect(resolved.viewBox).toBe('0 0 256 256');
		expect(resolved.paths).toEqual(['M1 1', 'M2 2']);
	});

	test('passes the fill rule through', () => {
		expect(resolveShareKitIcon({ d: 'M1 1', fillRule: 'evenodd' }).attributes).toEqual({
			fill: 'currentColor',
			'fill-rule': 'evenodd',
		});
	});

	test('draws a stroke width as an unfilled outline', () => {
		expect(
			resolveShareKitIcon({ d: 'M1 1', fillRule: 'evenodd', strokeWidth: 2 }).attributes,
		).toEqual({
			fill: 'none',
			stroke: 'currentColor',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round',
			'stroke-width': '2',
		});
	});
});
