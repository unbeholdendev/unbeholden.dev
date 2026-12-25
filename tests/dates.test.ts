import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('dates read as their UTC day in a zone behind UTC', () => {
	const year = new Date().getUTCFullYear();
	// A new process, because the formatters take the zone when their module loads.
	const out = execFileSync(
		process.execPath,
		[
			'-e',
			`const { day } = await import('./src/lib/entries');
			const { shortDate } = await import('./src/lib/activity');
			console.log(JSON.stringify([day(new Date('2026-12-20')), shortDate(new Date('${year}-01-01T02:00:00Z'))]));`,
		],
		{ cwd: fileURLToPath(new URL('../', import.meta.url)), env: { ...process.env, TZ: 'America/New_York' } },
	);
	assert.deepEqual(JSON.parse(String(out)), ['20 December 2026', '1 Jan']);
});
