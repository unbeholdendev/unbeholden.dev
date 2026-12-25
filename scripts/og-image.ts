import { writeFile } from 'node:fs/promises';

for (const link of process.argv.slice(2)) {
	const page = await fetch(link);
	if (!page.ok) {
		console.error(`${link}: answered ${page.status}`);
		continue;
	}
	const html = await page.text();
	const tag = html.match(/<meta[^>]*og:image["'][^>]*>/)?.[0];
	const src = tag?.match(/content=["']([^"']+)/)?.[1].replaceAll('&amp;', '&');
	if (!src) {
		console.error(`${link}: no og:image`);
		continue;
	}
	const res = await fetch(new URL(src, link));
	if (!res.ok) {
		console.error(`${link}: ${src} answered ${res.status}`);
		continue;
	}
	const ext = res.headers.get('content-type')?.split('/')[1] ?? 'png';
	const { hostname, pathname } = new URL(link);
	const name = hostname + pathname.replace(/\/$/, '').replaceAll('/', '.');
	await writeFile(`src/assets/work/${name}.${ext}`, Buffer.from(await res.arrayBuffer()));
}
