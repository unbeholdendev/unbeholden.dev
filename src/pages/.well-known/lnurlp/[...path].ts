import type { APIRoute } from 'astro';
import { clientIp } from '../../../lib/client-ip';

export const prerender = false;

const upstream = process.env.LNURL_URL;

export const GET: APIRoute = async ({ url, request, clientAddress }) => {
	if (!upstream) return new Response(null, { status: 404 });
	try {
		// The raw pathname, not the decoded param, so an encoded `../` stays inside the name.
		return await fetch(`${upstream}${url.pathname}${url.search}`, {
			// fetch unzips the body but keeps the upstream's content-encoding, which would reach the wallet.
			headers: {
				'accept-encoding': 'identity',
				'x-forwarded-host': url.host,
				'x-forwarded-for': clientIp(request, clientAddress),
			},
			signal: AbortSignal.timeout(10000),
		});
	} catch (error) {
		console.error('lnurl proxy:', error);
		return new Response(null, { status: 502 });
	}
};
