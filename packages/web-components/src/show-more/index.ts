import { ShowMoreElement, showMoreElementName } from './element.js';

export function defineShowMore() {
	if (customElements.get(showMoreElementName)) return;

	customElements.define(showMoreElementName, ShowMoreElement);
}

export type { ShowMoreToggleDetail } from './element.js';
export { ShowMoreElement, showMoreToggleEvent } from './element.js';
