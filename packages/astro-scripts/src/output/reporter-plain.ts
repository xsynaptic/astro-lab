import chalk from 'chalk';
import { stripVTControlCharacters } from 'node:util';

import type { OutputEvent, Reporter, ReporterStreams } from './events.js';
import type { Palette } from './human-format.js';

import { formatProgressText } from './format.js';
import {
	formatData,
	formatEnd,
	formatLines,
	formatMessage,
	formatStatusClose,
	getStateSymbol,
	isClosingStatus,
	plainPalette,
} from './human-format.js';

interface PlainReporterOptions {
	isColour?: boolean;
	isNested?: boolean;
	now?: () => number;
}

interface OpenStatus {
	lastPrint: number;
	lastTenth: number;
	text: string;
}

const progressIntervalMs = 10_000;

function getTenth(done: number, total: number) {
	return total > 0 ? Math.floor((done / total) * 10) : 0;
}

export function createPlainReporter(
	{ stderr, stdout }: ReporterStreams,
	{ isColour = false, isNested = false, now = Date.now }: PlainReporterOptions = {},
): Reporter {
	type EndEvent = Extract<OutputEvent, { type: 'end' }>;
	type ProgressEvent = Extract<OutputEvent, { type: 'progress' }>;
	type StatusEvent = Extract<OutputEvent, { type: 'status' }>;

	const palette: Palette = isColour ? chalk : plainPalette;
	const statuses = new Map<number, OpenStatus>();
	const openIds: Array<number> = [];

	function writeLine(line: string) {
		stderr.write(`${isColour ? line : stripVTControlCharacters(line)}\n`);
	}

	function closeStatus(id: number) {
		statuses.delete(id);
		openIds.splice(openIds.indexOf(id), 1);
	}

	function onStatus(event: StatusEvent) {
		const { id, state, text } = event;

		if (state === 'start') {
			statuses.set(id, { lastPrint: now(), lastTenth: 0, text });
			openIds.push(id);
			writeLine(text);
			return;
		}

		const status = statuses.get(id);

		if (!status) return;

		if (state === 'update') {
			status.text = text;
			return;
		}

		if (isClosingStatus(event)) {
			for (const line of formatStatusClose(event, palette)) writeLine(line);
		}

		closeStatus(id);
	}

	function onEnd(event: EndEvent) {
		const activeId = openIds.at(-1);
		const active = activeId === undefined ? undefined : statuses.get(activeId);

		if (active && event.status !== 'ok') {
			writeLine(`${getStateSymbol('fail', palette)} ${active.text}`);
		}

		statuses.clear();
		openIds.length = 0;

		if (isNested && event.status === 'ok') return;

		for (const line of formatEnd(event, palette)) writeLine(line);
	}

	function onProgress(event: ProgressEvent) {
		const status = statuses.get(event.id);

		if (!status) return;

		const time = now();
		const tenth = getTenth(event.done, event.total);

		if (time - status.lastPrint < progressIntervalMs && tenth <= status.lastTenth) return;

		status.lastPrint = time;
		status.lastTenth = tenth;
		writeLine(formatProgressText(event));
	}

	return {
		emit(event) {
			switch (event.type) {
				case 'data': {
					const line =
						event.render === undefined
							? formatData(event.value)
							: stripVTControlCharacters(event.render());

					stdout.write(`${line}\n`);
					break;
				}
				case 'end': {
					onEnd(event);
					break;
				}
				case 'message':
				case 'nested':
				case 'output':
				case 'summary': {
					for (const line of formatLines(event, palette)) writeLine(line);
					break;
				}
				case 'progress': {
					onProgress(event);
					break;
				}
				case 'start': {
					if (isNested) break;

					writeLine(formatMessage('title', event.title, palette));
					break;
				}
				case 'status': {
					onStatus(event);
					break;
				}
			}
		},
	};
}
