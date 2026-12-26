import { hash } from 'ohash';

export function cacheProcessor<Options, Processor>(
	createProcessor: (options: Options) => Processor,
) {
	const processors = new Map<string, Processor>();

	return function getProcessor(options: Options) {
		const cacheKey = hash(options);
		const cached = processors.get(cacheKey);

		if (cached !== undefined) return cached;

		const processor = createProcessor(options);

		processors.set(cacheKey, processor);

		return processor;
	};
}
