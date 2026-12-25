import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { pushText, sendContact } from '../src/lib/forms';
import type { push } from '../src/lib/ntfy';

type Push = Parameters<typeof push>[0];

const form = (fields: Record<string, string>) => {
	const data = new FormData();
	for (const [name, value] of Object.entries(fields)) data.set(name, value);
	return data;
};

let pushed: Push[];
const notify = (result: boolean) => async (body: Push) => {
	pushed.push(body);
	return result;
};

let logged: unknown[];
const realLog = console.log;
beforeEach(() => {
	pushed = [];
	logged = [];
	console.log = (line: string) => logged.push(JSON.parse(line));
});
afterEach(() => {
	console.log = realLog;
});

test('a message is pushed whole when it fits', () => {
	const ascii = 'x'.repeat(3500);
	assert.equal(pushText(ascii, ''), ascii);
	assert.equal(pushText(ascii, 'ada@example.org'), `${ascii}\n\nada@example.org`);
});

test("a message too long for ntfy's 4096 bytes is cut between characters and keeps the whole address", () => {
	const email = `${'€'.repeat(100)}@${'€'.repeat(153)}`;
	for (const sender of ['', 'ada@example.org', email]) {
		for (const message of ['é'.repeat(3500), `x${'é'.repeat(3499)}`]) {
			const text = pushText(message, sender);
			assert.ok(Buffer.byteLength(text) <= 4096);
			assert.match(text, /^x?é+\n\n\[Cut short\. The whole message is in the server log\.\]/);
			assert.ok(text.endsWith(sender));
		}
	}
});

const admit = (result: 'ok' | 'first-over' | 'over') => () => result;

test('a filled honeypot looks sent and does nothing', async () => {
	const result = await sendContact(form({ message: 'Buy now', website: 'spam.example' }), admit('ok'), notify(true));
	assert.equal(result.state, 'sent');
	assert.deepEqual([pushed, logged], [[], []]);
});

test('an empty or overlong message fails without counting against the limit', async () => {
	let counted = 0;
	const counting = () => {
		counted++;
		return 'ok' as const;
	};
	for (const message of ['', '   ', 'x'.repeat(3501)]) {
		assert.equal((await sendContact(form({ message }), counting, notify(true))).state, 'failed');
	}
	assert.equal(counted, 0);
	assert.equal((await sendContact(form({ message: 'x'.repeat(3500) }), counting, notify(true))).state, 'sent');
});

test('a line break the form sends as CRLF counts as one character', async () => {
	const message = `${'x'.repeat(1749)}\r\n${'x'.repeat(1750)}`;
	assert.equal((await sendContact(form({ message }), admit('ok'), notify(true))).state, 'sent');
});

test('a refused message leaves its length in the log and nothing else', async () => {
	await sendContact(
		form({ name: 'Ada', email: 'ada@example.org', message: 'z'.repeat(3501) }),
		admit('ok'),
		notify(true),
	);
	assert.deepEqual(logged, [{ contact: { refused: true, length: 3501 } }]);
});

test('the fields come back trimmed and capped for the form to show again', async () => {
	const result = await sendContact(
		form({ name: ` ${'n'.repeat(120)} `, email: ' a@b.c ', message: ' hi ' }),
		admit('ok'),
		notify(false),
	);
	assert.deepEqual(result, { state: 'failed', name: 'n'.repeat(100), email: 'a@b.c', message: 'hi' });
});

test('a sent message is logged and pushed with a reply action', async () => {
	const result = await sendContact(
		form({ name: 'Ada', email: 'ada@example.org', message: 'Hello' }),
		admit('ok'),
		notify(true),
	);
	assert.equal(result.state, 'sent');
	assert.deepEqual(logged, [{ contact: { name: 'Ada', email: 'ada@example.org', message: 'Hello', admitted: 'ok' } }]);
	assert.deepEqual(pushed, [
		{
			title: 'Message from Ada',
			message: 'Hello\n\nada@example.org',
			tags: ['speech_balloon'],
			actions: [
				{
					action: 'view',
					label: 'Reply',
					url: 'mailto:ada@example.org?subject=Your%20message%20on%20unbeholden.dev',
				},
			],
		},
	]);
});

test('only a plain address gets a reply action', async () => {
	for (const email of ['', '@handle on Mastodon', 'ada@example.org?cc=x@y.z', 'a@b@c']) {
		pushed = [];
		await sendContact(form({ email, message: 'Hello' }), admit('ok'), notify(true));
		assert.equal(pushed[0].actions, undefined, email);
	}
	assert.deepEqual(pushed[0], {
		title: 'Message',
		message: 'Hello\n\na@b@c',
		tags: ['speech_balloon'],
		actions: undefined,
	});
});

test('the first message over the limit warns once; every one over is logged and refused', async () => {
	const first = await sendContact(form({ message: 'one' }), admit('first-over'), notify(true));
	const later = await sendContact(form({ message: 'two' }), admit('over'), notify(true));
	assert.deepEqual([first.state, later.state], ['limited', 'limited']);
	assert.deepEqual(
		logged.map((line) => (line as { contact: { admitted: string } }).contact.admitted),
		['first-over', 'over'],
	);
	assert.deepEqual(pushed, [
		{
			title: 'Contact form rate-limited',
			message: 'Ten messages this hour. The rest are in the server log.',
			tags: ['warning'],
		},
	]);
});
