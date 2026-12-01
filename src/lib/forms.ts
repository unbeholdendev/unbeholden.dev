import type { push } from './ntfy';
import type { Admission } from './rate-limit';

type Notify = typeof push;

export const MAX_MESSAGE = 3500;
const PUSH_BYTES = 3700;

// A bot fills the hidden field. Tell it yes and send nothing.
const filledByBot = (form: FormData) => String(form.get('website') ?? '') !== '';

// ntfy caps a message at 4096 bytes, and 3500 characters outside ASCII can pass that. The
// log holds every message whole, so the push can be cut short.
export function truncateForPush(text: string) {
	const bytes = new TextEncoder().encode(text);
	if (bytes.length <= PUSH_BYTES) return text;
	const cut = new TextDecoder().decode(bytes.slice(0, PUSH_BYTES)).replace(/\uFFFD$/, '');
	return `${cut}\n\n[Cut short. The whole message is in the server log.]`;
}

export interface Contact {
	state: 'sent' | 'failed' | 'limited';
	name: string;
	email: string;
	message: string;
}

export async function sendContact(form: FormData, admit: () => Admission, notify: Notify): Promise<Contact> {
	const name = String(form.get('name') ?? '')
		.trim()
		.slice(0, 100);
	const email = String(form.get('email') ?? '')
		.trim()
		.slice(0, 254);
	const message = String(form.get('message') ?? '').trim();
	const fields = { name, email, message };

	if (filledByBot(form)) return { state: 'sent', ...fields };
	if (!message || message.length > MAX_MESSAGE) return { state: 'failed', ...fields };

	const admitted = admit();
	console.log(JSON.stringify({ contact: { name, email, message, admitted } }));
	if (admitted === 'first-over') {
		void notify({
			title: 'Contact form rate-limited',
			message: 'Ten messages this hour. The rest are in the server log.',
			tags: ['warning'],
		});
	}
	if (admitted !== 'ok') return { state: 'limited', ...fields };

	const replyable = /^[^\s@?&]+@[^\s@?&]+$/.test(email);
	const sent = await notify({
		title: name ? `Message from ${name}` : 'Message',
		message: email ? `${truncateForPush(message)}\n\n${email}` : truncateForPush(message),
		tags: ['speech_balloon'],
		actions: replyable
			? [
					{
						action: 'view',
						label: 'Reply',
						url: `mailto:${email}?subject=${encodeURIComponent('Your message on unbeholden.dev')}`,
					},
				]
			: undefined,
	});
	return { state: sent ? 'sent' : 'failed', ...fields };
}
