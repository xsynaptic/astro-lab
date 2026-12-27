import { PaginationControlsElement, paginationControlsElementName } from './element.js';

export function definePaginationControls() {
	if (customElements.get(paginationControlsElementName)) return;

	customElements.define(paginationControlsElementName, PaginationControlsElement);
}

export { PaginationControlsElement } from './element.js';
