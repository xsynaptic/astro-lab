import type { ProviderName } from '../shared/types.js';

// A rejected promise is dropped from the cache so the next call tries again
export function memoizeByProviders<T>(
	factory: (providers: Array<ProviderName>) => Promise<T>,
): (providers: Array<ProviderName>) => Promise<T> {
	const cache = new Map<string, Promise<T>>();

	return (providers) => {
		const key = [...providers].toSorted((first, second) => first.localeCompare(second)).join(',');
		const cached = cache.get(key);

		if (cached) return cached;

		const promise = factory(providers);

		cache.set(key, promise);

		void promise.catch(() => {
			cache.delete(key);
		});

		return promise;
	};
}
