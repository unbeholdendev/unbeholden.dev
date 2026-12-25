import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.LNURL_URL = 'https://lnurl.internal';
const { GET } = await import('../src/pages/.well-known/lnurlp/[...path]');
delete process.env.LNURL_URL;

test("the payer's address goes upstream as the one the proxy added, not what the client sent", async () => {
	const realFetch = globalThis.fetch;
	let sent = new Headers();
	globalThis.fetch = (async (_url: string, init: RequestInit) => {
		sent = new Headers(init.headers);
		return new Response('{}');
	}) as typeof fetch;
	try {
		const url = new URL('https://unbeholden.dev/.well-known/lnurlp/me');
		const request = new Request(url, { headers: { 'x-forwarded-for': '6.6.6.6, 203.0.113.7' } });
		await GET({ url, request, clientAddress: '6.6.6.6' } as unknown as Parameters<typeof GET>[0]);
	} finally {
		globalThis.fetch = realFetch;
	}
	assert.equal(sent.get('x-forwarded-for'), '203.0.113.7');
});
