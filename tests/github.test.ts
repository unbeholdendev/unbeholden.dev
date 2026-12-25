import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.GITHUB_TOKEN = 'test';
// The query string gives a copy of the module that reads the token, apart from the one other tests load.
const { getActivity } = await import(`../src/lib/activity?${'token'}`);
delete process.env.GITHUB_TOKEN;

test('a partial answer from GitHub is not served', async () => {
	const { fetch: realFetch } = globalThis;
	const { error: realError } = console;
	const data = { user: { repositories: { nodes: [] } }, search: { nodes: [] } };
	globalThis.fetch = (async () => Response.json({ data, errors: [{ message: 'timeout' }] })) as unknown as typeof fetch;
	console.error = () => {};
	try {
		assert.equal(await getActivity(), undefined);
	} finally {
		globalThis.fetch = realFetch;
		console.error = realError;
	}
});
