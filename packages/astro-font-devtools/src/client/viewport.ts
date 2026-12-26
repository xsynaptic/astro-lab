export function onViewportChange(root: ShadowRoot, listener: () => void, signal: AbortSignal) {
	globalThis.addEventListener('resize', listener, { signal });
	root.addEventListener('scroll', listener, { capture: true, passive: true, signal });
}
