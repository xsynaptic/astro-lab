import { BaseElement } from '../shared/base-element.js';

export const showMoreElementName = 'show-more';

export const showMoreToggleEvent = 'show-more:toggle';

export interface ShowMoreToggleDetail {
	isExpanded: boolean;
}

// Markup arrives collapsed so nothing shifts on upgrade; the element only lifts the clamp
export class ShowMoreElement extends BaseElement {
	#abortController: AbortController | undefined;
	#body: HTMLElement | undefined;
	#frame: number | undefined;
	#resizeObserver: ResizeObserver | undefined;
	#slack = 0;
	#trigger: HTMLElement | undefined;

	get #isExpanded() {
		return this.dataset.state === 'expanded';
	}

	get #isOnce() {
		return this.hasAttribute('once');
	}

	connectedCallback() {
		if (this.#abortController || (this.#isOnce && this.#isExpanded)) return;

		const body = this.querySelector<HTMLElement>('[data-show-more-body]');
		const trigger = this.querySelector<HTMLElement>('[data-show-more-trigger]');

		if (!body || !trigger) return;

		this.#abortController = new AbortController();
		this.#body = body;
		this.#trigger = trigger;
		trigger.setAttribute('aria-expanded', String(this.#isExpanded));

		const { signal } = this.#abortController;

		trigger.addEventListener('click', this.#handleClick, { signal });
		this.addEventListener('focusin', this.#handleFocusIn, { signal });
		this.#resizeObserver = new ResizeObserver(this.#requestMeasure);
		this.#resizeObserver.observe(body);
		void document.fonts.ready.then(this.#requestMeasure);
	}

	disconnectedCallback() {
		this.#abortController?.abort();
		this.#abortController = undefined;
		this.#resizeObserver?.disconnect();
		this.#resizeObserver = undefined;

		if (this.#frame === undefined) return;

		cancelAnimationFrame(this.#frame);
		this.#frame = undefined;
	}

	#handleClick = () => {
		this.#setExpanded(!this.#isExpanded, true);
	};

	// Tabbing onto a link the clamp hides would put focus out of sight
	#handleFocusIn = (event: FocusEvent) => {
		if (this.dataset.state !== undefined || !this.#trigger) return;
		if (!(event.target instanceof Element) || this.#trigger.contains(event.target)) return;

		const visibleBottom = this.#trigger.getBoundingClientRect().top;

		if (event.target.getBoundingClientRect().bottom > visibleBottom) this.#setExpanded(true, false);
	};

	#measure = () => {
		if (!this.#body || !this.#trigger || this.#isExpanded) return;

		const isFitState = this.dataset.state === 'fits';
		const clampHeight = Number(
			getComputedStyle(this).getPropertyValue('--_show-more-height').replace('px', ''),
		);

		// The trigger's height is kept from the last collapsed measure, since `fits` hides it
		if (!isFitState) this.#slack = this.#trigger.offsetHeight;

		// Hiding less than the trigger's own height would cost more room than revealing it
		const isFit = this.#body.scrollHeight <= clampHeight + this.#slack;

		if (isFit === isFitState) return;

		if (isFit) {
			this.dataset.state = 'fits';
			return;
		}

		delete this.dataset.state;
	};

	// Measuring inside the observer's callback would resize what it observes and raise a loop error
	#requestMeasure = () => {
		if (this.#frame !== undefined || !this.#abortController) return;

		this.#frame = requestAnimationFrame(() => {
			this.#frame = undefined;
			this.#measure();
		});
	};

	#setExpanded(isExpanded: boolean, isFromTrigger: boolean) {
		if (!this.#body || !this.#trigger) return;

		if (isExpanded) {
			this.dataset.state = 'expanded';
		} else {
			delete this.dataset.state;
		}

		this.#trigger.setAttribute('aria-expanded', String(isExpanded));
		this.dispatchEvent(
			new CustomEvent<ShowMoreToggleDetail>(showMoreToggleEvent, {
				bubbles: true,
				detail: { isExpanded },
			}),
		);

		if (!isExpanded) {
			this.#measure();

			// Collapsing a long body can leave the trigger far above the reader
			if (this.#trigger.getBoundingClientRect().top < 0) {
				this.#trigger.scrollIntoView({ block: 'nearest' });
			}

			return;
		}

		if (!this.#isOnce) return;

		this.disconnectedCallback();

		if (!isFromTrigger) return;

		// The trigger leaves with the click, so focus moves to the body instead of falling to <body>
		this.#body.tabIndex = -1;
		this.#body.focus({ preventScroll: true });
	}
}

declare global {
	interface GlobalEventHandlersEventMap {
		'show-more:toggle': CustomEvent<ShowMoreToggleDetail>;
	}

	interface HTMLElementTagNameMap {
		'show-more': ShowMoreElement;
	}
}
