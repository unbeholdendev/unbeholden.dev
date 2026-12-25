import type { APIRoute } from 'astro';
import { clientIp } from '../../lib/client-ip';

export const prerender = false;

const forward = ['content-type', 'user-agent', 'x-umami-cache'];

// Allowlisted, so a response header naming the origin cannot leak by being added upstream.
const expose = ['content-type', 'cache-control'];

const proxy: APIRoute = async ({ params, request, clientAddress }) => {
	const upstream = process.env.UMAMI_URL;
	// A catch-all would publish Umami's login route on this domain.
	const path = params.path;
	if (!upstream || (path !== 'script.js' && path !== 'api/send')) {
		return new Response(null, { status: 404 });
	}

	const headers = new Headers();
	for (const name of forward) {
		const value = request.headers.get(name);
		if (value) headers.set(name, value);
	}

	let body: string | undefined;
	if (request.method === 'POST') {
		const ip = clientIp(request, clientAddress);
		let text: string;
		try {
			text = await request.text();
		} catch {
			return new Response(null, { status: 413 });
		}
		try {
			const sent = JSON.parse(text);
			body = sent?.payload ? JSON.stringify({ ...sent, payload: { ...sent.payload, ip } }) : text;
		} catch {
			body = text;
		}
	}

	let response: Response;
	try {
		response = await fetch(`${upstream}/${path}`, {
			method: request.method,
			headers,
			body,
			signal: AbortSignal.timeout(3000),
		});
	} catch {
		return new Response(null, { status: 502 });
	}

	const out = new Headers();
	for (const name of expose) {
		const value = response.headers.get(name);
		if (value) out.set(name, value);
	}
	return new Response(response.body, { status: response.status, headers: out });
};

export const GET = proxy;
export const POST = proxy;
