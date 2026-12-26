import type { ImageFormat, Operations, TransformerFunction } from 'unpic';

export type ImagorFormats = ImageFormat | 'gif' | 'tiff' | 'jp2' | 'jxl' | 'heif' | (string & {});

/** imagor uses a positional, thumbor-derived URL grammar; the `filters:` segment is a flat name -> args map. */
export interface ImagorOperations extends Operations<ImagorFormats> {
	/** Resize fit, mapped to imagor: contain=fit-in, inside=fit-in+no_upscale, outside=full-fit-in, fill=stretch */
	fit?: 'cover' | 'contain' | 'inside' | 'outside' | 'fill';

	/** Mirror vertically */
	flip?: boolean;
	/** Mirror horizontally */
	flop?: boolean;

	smart?: boolean;

	hAlign?: 'left' | 'center' | 'right';
	vAlign?: 'top' | 'middle' | 'bottom';

	/** Trim surrounding border pixels. The object form sets the reference corner and tolerance. */
	trim?: boolean | { tolerance?: number; corner?: 'top-left' | 'bottom-right' };

	/** Manual crop before resizing. Values below 1 are source ratios, 1 or greater are pixels. */
	crop?: { left: number; top: number; right: number; bottom: number };

	/** Padding in pixels. A single number pads all sides equally. */
	padding?: number | { left: number; top: number; right: number; bottom: number };

	/** imagor filters as name -> args, e.g. `{ blur: '5', grayscale: '', rgb: '10,20,30' }` */
	filters?: Record<string, string>;
}

export interface ImagorOptions {
	/** Mount prefix prepended to generated URLs and stripped from incoming ones */
	baseURL?: string;
	/**
	 * Emit imagor's unsigned `unsafe` form (default true), which the server
	 * accepts only when run with IMAGOR_UNSAFE. For production, set IMAGOR_SECRET
	 * and sign at your edge, or set this false to emit the bare signable path.
	 */
	unsafe?: boolean;
}

type ImagorExtractor = (
	url: string | URL,
	options?: ImagorOptions,
) => { src: string; operations: ImagorOperations; options: ImagorOptions } | null;

export const generate: TransformerFunction<ImagorOperations, ImagorOptions> = (
	src,
	operations,
	options,
) => {
	const segments: Array<string> = [];

	appendTrim(segments, operations.trim);
	appendCrop(segments, operations.crop);
	appendFit(segments, operations.fit);
	appendDimensions(segments, operations);
	appendPadding(segments, operations.padding);
	appendAlign(segments, operations.hAlign, operations.vAlign);

	if (operations.smart === true) segments.push('smart');

	const filters = buildFilters(operations);
	if (filters.length > 0) segments.push(`filters:${filters.join(':')}`);

	segments.push(escapeSource(normaliseSource(src, options?.baseURL)));

	const path = options?.unsafe === false ? segments.join('/') : `unsafe/${segments.join('/')}`;

	const baseURL = options?.baseURL;
	if (baseURL === undefined) return path;
	const trimmedBase = baseURL.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
	return `${trimmedBase}/${path}`;
};

export const extract: ImagorExtractor = (url, options) => {
	const mount = options?.baseURL === undefined ? splitAbsoluteMount(url) : undefined;
	const baseURL = options?.baseURL ?? mount?.baseURL;

	const path = mount?.path ?? normaliseSource(url, baseURL);
	if (path === '') return null;

	const segments = createSegmentReader(path.split('/'));
	const operations = readOperations(segments);

	const src = decodeSource(segments.readRest());
	if (src === '') return null;

	return {
		src,
		operations,
		options: baseURL === undefined ? {} : { baseURL },
	};
};

function createSegmentReader(segments: ReadonlyArray<string>) {
	let index = 0;

	return {
		readRest: () => segments.slice(index).join('/'),
		takeMatch(pattern: RegExp) {
			const segment = segments[index];
			if (segment === undefined || !pattern.test(segment)) return undefined;
			index += 1;
			return segment;
		},
		takeOneOf<const Value extends string>(values: ReadonlyArray<Value>) {
			const value = values.find((candidate) => candidate === segments[index]);
			if (value !== undefined) index += 1;
			return value;
		},
	};
}

function readOperations(segments: ReturnType<typeof createSegmentReader>): ImagorOperations {
	const operations: ImagorOperations = {};

	// `unsafe` is imagor's unsigned-mode marker, not an operation, so skip it
	segments.takeOneOf(['unsafe']);

	const trimToken = segments.takeMatch(trimRegex);
	if (trimToken !== undefined) applyTrim(operations, trimToken);

	const cropToken = segments.takeMatch(cropRegex);
	if (cropToken !== undefined) applyCrop(operations, cropToken);

	const fitToken = segments.takeMatch(fitRegex);
	const isStretchSeen = segments.takeOneOf(['stretch']) !== undefined;

	const dimensionsToken = segments.takeMatch(dimensionsRegex);
	if (dimensionsToken !== undefined) applyDimensions(operations, dimensionsToken);

	const paddingToken = segments.takeMatch(paddingRegex);
	if (paddingToken !== undefined) applyPadding(operations, paddingToken);

	const hAlign = segments.takeOneOf(['left', 'right', 'center']);
	if (hAlign !== undefined) operations.hAlign = hAlign;

	const vAlign = segments.takeOneOf(['top', 'bottom', 'middle']);
	if (vAlign !== undefined) operations.vAlign = vAlign;

	if (segments.takeOneOf(['smart']) !== undefined) operations.smart = true;

	const filterToken = segments.takeMatch(/^filters:/) ?? '';
	const filters = parseFilters(filterToken.slice('filters:'.length));

	resolveFit(operations, fitToken, isStretchSeen, filters.no_upscale !== undefined);
	applyFilters(operations, filters);

	return operations;
}

function applyFilters(
	operations: ImagorOperations,
	{ format, quality, ...filters }: Record<string, string>,
): void {
	if (quality !== undefined) operations.quality = Number(quality);
	if (format !== undefined) operations.format = format;
	if (operations.fit === 'inside') delete filters.no_upscale;
	if (Object.keys(filters).length > 0) operations.filters = filters;
}

export const transform: TransformerFunction<ImagorOperations, ImagorOptions> = (
	src,
	operations,
	options,
) => {
	const extracted = extract(src, options);
	if (extracted === null) return generate(src, operations, options);

	return generate(
		extracted.src,
		{ ...extracted.operations, ...removeUndefined(operations) },
		{ ...extracted.options, ...options },
	);
};

// Explicit undefined in new operations must not clobber extracted ones
function removeUndefined(operations: ImagorOperations): ImagorOperations {
	return Object.fromEntries(Object.entries(operations).filter(([, value]) => value !== undefined));
}

function appendTrim(segments: Array<string>, trim: ImagorOperations['trim']): void {
	if (trim === undefined || trim === false) return;
	const parts = ['trim'];
	if (trim !== true) {
		if (trim.corner === 'bottom-right') parts.push('bottom-right');
		if (trim.tolerance !== undefined) parts.push(String(trim.tolerance));
	}
	segments.push(parts.join(':'));
}

function appendCrop(segments: Array<string>, crop: ImagorOperations['crop']): void {
	if (crop === undefined) return;
	segments.push(
		`${String(crop.left)}x${String(crop.top)}:${String(crop.right)}x${String(crop.bottom)}`,
	);
}

function appendFit(segments: Array<string>, fit: ImagorOperations['fit']): void {
	switch (fit) {
		case 'contain':
		case 'inside': {
			segments.push('fit-in');
			break;
		}
		case 'outside': {
			segments.push('full-fit-in');
			break;
		}
		case 'fill': {
			segments.push('stretch');
			break;
		}
	}
}

function appendDimensions(segments: Array<string>, operations: ImagorOperations): void {
	const width = toNumber(operations.width) ?? 0;
	const height = toNumber(operations.height) ?? 0;
	const isFlip = operations.flip === true;
	const isFlop = operations.flop === true;
	const hasPadding = operations.padding !== undefined;

	if (width === 0 && height === 0 && !isFlip && !isFlop && !hasPadding) return;

	const widthPrefix = isFlop ? '-' : '';
	const heightPrefix = isFlip ? '-' : '';
	segments.push(`${widthPrefix}${String(width)}x${heightPrefix}${String(height)}`);
}

function appendPadding(segments: Array<string>, padding: ImagorOperations['padding']): void {
	if (padding === undefined) return;
	if (typeof padding === 'number') {
		segments.push(`${String(padding)}x${String(padding)}`);
		return;
	}
	const { left, top, right, bottom } = padding;
	if (left === right && top === bottom) {
		segments.push(`${String(left)}x${String(top)}`);
		return;
	}
	segments.push(`${String(left)}x${String(top)}:${String(right)}x${String(bottom)}`);
}

function appendAlign(
	segments: Array<string>,
	hAlign: ImagorOperations['hAlign'],
	vAlign: ImagorOperations['vAlign'],
): void {
	if (hAlign === 'left' || hAlign === 'right') segments.push(hAlign);
	if (vAlign === 'top' || vAlign === 'bottom') segments.push(vAlign);
}

// Quality and format have no native imagor slot, so they become filters
function buildFilters(operations: ImagorOperations): Array<string> {
	const entries: Record<string, string> = {};
	if (operations.quality !== undefined) entries.quality = String(operations.quality);
	if (operations.format !== undefined) entries.format = operations.format;
	if (operations.fit === 'inside') entries.no_upscale = '';
	if (operations.filters !== undefined) Object.assign(entries, operations.filters);

	return Object.entries(entries).map(([name, args]) => `${name}(${args})`);
}

function parseFilters(filterList: string): Record<string, string> {
	const record: Record<string, string> = {};
	for (const token of splitFilters(filterList)) {
		const match = filterRegex.exec(token);
		if (match === null) continue;
		const name = match[1];
		if (name !== undefined) record[name] = match[2] ?? '';
	}
	return record;
}

// Split on the `:` between filters while ignoring `:` inside args, e.g. focal(1x2:3x4)
function splitFilters(filterList: string): Array<string> {
	const result: Array<string> = [];
	let depth = 0;
	let current = '';
	for (const character of filterList) {
		if (character === '(') depth += 1;
		else if (character === ')') depth -= 1;
		if (character === ':' && depth === 0) {
			result.push(current);
			current = '';
			continue;
		}
		current += character;
	}
	if (current !== '') result.push(current);
	return result;
}

function resolveFit(
	operations: ImagorOperations,
	fitToken: string | undefined,
	isStretchSeen: boolean,
	hasNoUpscale: boolean,
): void {
	if (isStretchSeen) {
		operations.fit = 'fill';
		return;
	}
	if (fitToken === 'full-fit-in' || fitToken === 'adaptive-full-fit-in') {
		operations.fit = 'outside';
		return;
	}
	if (fitToken === 'fit-in' || fitToken === 'adaptive-fit-in') {
		operations.fit = hasNoUpscale ? 'inside' : 'contain';
	}
}

function applyTrim(operations: ImagorOperations, token: string): void {
	const match = trimRegex.exec(token);
	const corner = match?.[1];
	const tolerance = match?.[2];
	if (corner === undefined && tolerance === undefined) {
		operations.trim = true;
		return;
	}
	const trim: { tolerance?: number; corner?: 'top-left' | 'bottom-right' } = {};
	if (corner === 'top-left' || corner === 'bottom-right') trim.corner = corner;
	if (tolerance !== undefined) trim.tolerance = Number(tolerance);
	operations.trim = trim;
}

function applyCrop(operations: ImagorOperations, token: string): void {
	const [leftTop = '', rightBottom = ''] = token.split(':', 2);
	const [left, top] = leftTop.split('x', 2);
	const [right, bottom] = rightBottom.split('x', 2);
	operations.crop = {
		left: Number(left),
		top: Number(top),
		right: Number(right),
		bottom: Number(bottom),
	};
}

function applyDimensions(operations: ImagorOperations, token: string): void {
	const match = /^(-?)(\d*)x(-?)(\d*)$/.exec(token);
	if (!match) return;
	const width = match[2] ? Number(match[2]) : 0;
	const height = match[4] ? Number(match[4]) : 0;
	if (match[1] === '-') operations.flop = true;
	if (match[3] === '-') operations.flip = true;
	if (width > 0) operations.width = width;
	if (height > 0) operations.height = height;
}

function applyPadding(operations: ImagorOperations, token: string): void {
	const [leftTop = '', rightBottom] = token.split(':', 2);
	const [left, top] = leftTop.split('x', 2);
	const leftValue = Number(left);
	const topValue = Number(top);
	if (rightBottom === undefined) {
		operations.padding =
			leftValue === topValue
				? leftValue
				: { left: leftValue, top: topValue, right: leftValue, bottom: topValue };
		return;
	}
	const [right, bottom] = rightBottom.split('x', 2);
	operations.padding = {
		left: leftValue,
		top: topValue,
		right: Number(right),
		bottom: Number(bottom),
	};
}

function toNumber(value: string | number | undefined): number | undefined {
	if (value === undefined) return undefined;
	if (typeof value === 'number') return value;
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function splitAbsoluteMount(url: string | URL): { baseURL: string; path: string } | undefined {
	const parsedUrl = URL.parse(url);
	if (parsedUrl === null) return undefined;

	const segments = parsedUrl.pathname.split('/');
	const unsafeIndex = segments.indexOf('unsafe');
	if (unsafeIndex === -1) return undefined;

	return {
		baseURL: `${parsedUrl.origin}${segments.slice(0, unsafeIndex).join('/')}`,
		path: `${segments.slice(unsafeIndex).join('/')}${parsedUrl.search}`,
	};
}

function normaliseSource(src: string | URL, baseURL?: string): string {
	const rawSource = typeof src === 'string' ? src : src.href;
	const withoutBase =
		baseURL && rawSource.startsWith(baseURL) ? rawSource.slice(baseURL.length) : rawSource;
	return withoutBase.startsWith('/') ? withoutBase.slice(1) : withoutBase;
}

const reservedSourcePrefixes = [
	'trim/',
	'meta/',
	'fit-in/',
	'stretch/',
	'unsafe/',
	'top/',
	'left/',
	'right/',
	'bottom/',
	'center/',
	'smart/',
];

// imagor only escapes a source that would otherwise be mis-parsed; clean keys pass through
// Mirrors imagor's GeneratePath condition plus url.PathEscape
function escapeSource(source: string): string {
	const isNeedsEscape =
		/[?(),]/.test(source) || reservedSourcePrefixes.some((prefix) => source.startsWith(prefix));
	return isNeedsEscape ? pathEscape(source) : source;
}

function pathEscape(value: string): string {
	let result = '';
	const bytes = new TextEncoder().encode(value);
	for (const byte of bytes) {
		result += isPathSegmentByte(byte)
			? String.fromCodePoint(byte)
			: `%${byte.toString(16).toUpperCase().padStart(2, '0')}`;
	}
	return result;
}

// Go url.PathEscape (encodePathSegment) keeps unreserved chars plus $ & + : = @
function isPathSegmentByte(byte: number): boolean {
	const char = String.fromCodePoint(byte);
	if (/[A-Za-z0-9]/.test(char)) return true;
	return '-_.~$&+:=@'.includes(char);
}

function decodeSource(source: string): string {
	try {
		return decodeURIComponent(source);
	} catch {
		return source;
	}
}

const trimRegex = /^trim(?::(top-left|bottom-right))?(?::(\d+))?$/;
const cropRegex = /^\d*\.?\d+x\d*\.?\d+:\d*\.?\d+x\d*\.?\d+$/;
const fitRegex = /^(adaptive-full-fit-in|adaptive-fit-in|full-fit-in|fit-in)$/;
const dimensionsRegex = /^(-?\d*x-?\d+|-?\d+x-?\d*)$/;
const paddingRegex = /^\d+x\d+(:\d+x\d+)?$/;
const filterRegex = /^([a-z_]+)\((.*)\)$/;
