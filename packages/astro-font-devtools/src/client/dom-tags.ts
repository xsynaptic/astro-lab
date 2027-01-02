// Prettier only formats embedded CSS and HTML inside templates tagged `css` and `html`
export const css = (strings: TemplateStringsArray, ...values: Array<number | string>): string =>
	String.raw({ raw: strings }, ...values);

export const html = (strings: TemplateStringsArray, ...values: Array<number | string>): string =>
	String.raw({ raw: strings }, ...values);
