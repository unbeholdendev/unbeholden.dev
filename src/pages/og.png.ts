import type { APIRoute } from 'astro';
import { shareCard } from '../lib/share-card';

export const GET: APIRoute = () =>
	shareCard({
		heading: 'I run the services I depend on,\non a shelf of hardware\nand a rented VPS.',
		size: 72,
		footer: 'Self-hosting, homelab, Linux and agent tooling',
	});
