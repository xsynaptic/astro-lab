import { BaseElement } from '../shared/base-element.js';

export const paginationControlsElementName = 'pagination-controls';

function scrollToTarget() {
	document.querySelector('[data-pagination-target]')?.scrollIntoView();
}

function getSourceElement(event: Event) {
	return 'sourceElement' in event && event.sourceElement instanceof Element
		? event.sourceElement
		: undefined;
}

function getWidestOptionIndex(select: HTMLSelectElement) {
	let widestIndex = 0;
	let widestLength = 0;

	for (const option of select.options) {
		if (option.text.length <= widestLength) continue;

		widestIndex = option.index;
		widestLength = option.text.length;
	}

	return widestIndex;
}

// With `appearance: base-select`, a select resizes to fit whichever label is chosen, so this holds it at the width of the longest one
// Longest is judged by character count, so the extra 0.5ch covers a shorter label that happens to render wider
function lockWidth(select: HTMLSelectElement) {
	const { selectedIndex } = select;

	select.style.minInlineSize = '';
	select.selectedIndex = getWidestOptionIndex(select);

	const width = Math.ceil(select.getBoundingClientRect().width);

	select.selectedIndex = selectedIndex;

	if (width > 0) select.style.minInlineSize = `calc(${String(width)}px + 0.5ch)`;
}

export class PaginationControlsElement extends BaseElement {
	#abortController: AbortController | undefined;
	#currentUrl = '';
	#isInitialized = false;
	#isPointerDriven = false;
	#link: HTMLAnchorElement | undefined;
	#select: HTMLSelectElement | undefined;

	connectedCallback() {
		// The browser can still call this after the element has been removed, when the select would measure 0 wide
		if (this.#abortController || !this.isConnected) return;

		const form = this.querySelector('form');
		const select = this.querySelector('select');

		if (!form || !select) return;

		if (!this.#isInitialized) {
			this.#initialize(form, select);
			this.#isInitialized = true;
		}

		this.#abortController = new AbortController();

		const { signal } = this.#abortController;

		document.addEventListener('astro:before-swap', this.#handleBeforeSwap, { signal });
		window.addEventListener('pageshow', this.#handlePageShow, { signal });
		form.addEventListener('submit', this.#handleSubmit, { signal });
		select.addEventListener('change', this.#handleChange, { signal });
		select.addEventListener('pointerdown', this.#handlePointerDown, { signal });
		select.addEventListener('keydown', this.#clearPointerIntent, { signal });
		select.addEventListener('wheel', this.#clearPointerIntent, { passive: true, signal });
	}

	disconnectedCallback() {
		this.#abortController?.abort();
		this.#abortController = undefined;
	}

	#clearPointerIntent = () => {
		this.#isPointerDriven = false;
	};

	#handleBeforeSwap = (event: Event) => {
		const sourceElement = getSourceElement(event);

		if (!sourceElement || !this.contains(sourceElement)) return;

		document.addEventListener('astro:after-swap', scrollToTarget, { once: true });
	};

	#handleChange = () => {
		// Firefox changes a closed select on arrow keys and the scroll wheel, so only a change that follows a press navigates at once
		// Touch waits for the button too, because it is easy to tap the wrong option
		const shouldNavigate = this.#isPointerDriven && !matchMedia('(pointer: coarse)').matches;

		this.#isPointerDriven = false;

		if (shouldNavigate && this.#select?.value !== this.#currentUrl) {
			this.#navigate();
			return;
		}

		this.#syncState();
	};

	#handlePageShow = (event: PageTransitionEvent) => {
		if (event.persisted) this.#resetSelect();
	};

	#handlePointerDown = () => {
		this.#isPointerDriven = true;
	};

	#handleSubmit = (event: SubmitEvent) => {
		event.preventDefault();
		this.#navigate();
	};

	#initialize(form: HTMLFormElement, select: HTMLSelectElement) {
		const fallback = this.querySelector<HTMLElement>('[data-pagination-fallback]');
		const navigation = this.querySelector('nav');

		if (fallback) fallback.hidden = true;
		if (navigation) navigation.hidden = false;
		form.hidden = false;

		// Going Back can restore the reader's last pick into the select, so the current page is read from the markup and the select is set to match
		this.#currentUrl = select.querySelector<HTMLOptionElement>('option[selected]')?.value ?? '';
		this.#select = select;
		this.#resetSelect();

		lockWidth(select);

		if (document.fonts.status === 'loaded') return;

		void document.fonts.ready.then(() => {
			lockWidth(select);
		});
	}

	// Clicking a real link lets `<ClientRouter />` handle the navigation without this package importing Astro
	// The link has to stay inside the element, because that is how `#handleBeforeSwap` knows the navigation started here
	#navigate() {
		const url = this.#select?.value;

		if (!url || url === this.#currentUrl) return;

		if (!this.#link) {
			this.#link = document.createElement('a');
			this.#link.hidden = true;
			this.append(this.#link);
		}

		this.#link.href = url;
		this.#link.click();
	}

	#resetSelect() {
		if (!this.#select) return;

		this.#select.value = this.#currentUrl;
		this.#syncState();
	}

	#syncState() {
		if (this.#select?.value === this.#currentUrl) {
			delete this.dataset.state;
			return;
		}

		this.dataset.state = 'changed';
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'pagination-controls': PaginationControlsElement;
	}
}
