import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import satori from 'satori';
import sharp from 'sharp';
import Logo from '../components/Logo.astro';
import { site } from '../data/site';

const WIDTH = 1200;
const HEIGHT = 630;
const INK = '#1c1915';
const DIM = '#4a4238';
const CREAM = '#e9dec6';
const PANEL = '#fffbf2';
const RUST = '#b0551c';

const resolve = createRequire(import.meta.url).resolve;

const font = async (name: string, family: string, subset: string, weight: 400 | 800) => ({
	name,
	weight,
	data: await readFile(resolve(`@fontsource/${family}/files/${family}-${subset}-${weight}-normal.woff2`)),
});

const loadFonts = () =>
	Promise.all([
		font('Rubik', 'rubik', 'latin', 800),
		font('Rubik Ext', 'rubik', 'latin-ext', 800),
		font('Nunito Sans', 'nunito-sans', 'latin', 400),
		font('Nunito Sans Ext', 'nunito-sans', 'latin-ext', 400),
	]);

async function logoUri() {
	const container = await AstroContainer.create();
	const svg = (await container.renderToString(Logo))
		.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="272" height="272"')
		.replace('viewBox="0 0 64 64"', 'viewBox="-2 -2 68 68"')
		.replaceAll('var(--edge)', PANEL);
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

type Style = Record<string, string | number>;

const box = (style: Style, ...children: unknown[]) => ({
	type: 'div',
	props: { style: { display: 'flex', ...style }, children },
});

interface Card {
	heading: string;
	size: number;
	footer: string;
	number?: number;
	poster?: { path: string; position?: 'left' | 'center' | 'right' };
}

const POSTER = { width: 456, height: 304 };

async function posterUri({ path, position = 'center' }: NonNullable<Card['poster']>) {
	const png = await sharp(await readFile(path))
		.resize({ ...POSTER, fit: 'cover', position })
		.png()
		.toBuffer();
	return `data:image/png;base64,${png.toString('base64')}`;
}

export async function shareCard({ heading, size, footer, number, poster }: Card) {
	const lockup = box(
		{
			alignItems: 'center',
			gap: 16,
			padding: '12px 28px 12px 18px',
			background: PANEL,
			border: `3px solid ${INK}`,
			borderRadius: 12,
		},
		{ type: 'img', props: { src: await logoUri(), width: 80, height: 80 } },
		box({ fontFamily: 'Rubik', fontSize: 48, letterSpacing: '-0.02em' }, site.name),
	);

	const card = box(
		{
			boxSizing: 'border-box',
			width: WIDTH,
			height: HEIGHT,
			flexDirection: 'column',
			padding: '48px 72px 40px',
			backgroundColor: CREAM,
			backgroundImage: 'radial-gradient(circle at center, rgba(28, 25, 21, 0.14) 9%, transparent 12%)',
			backgroundSize: '24px 24px',
			color: INK,
		},
		box(
			{ justifyContent: 'space-between', alignItems: 'center' },
			lockup,
			number === undefined
				? null
				: box({ fontFamily: 'Rubik', fontSize: 104, letterSpacing: '-0.04em', color: RUST }, String(number)),
		),
		box(
			{ flexGrow: 1, alignItems: 'center', justifyContent: 'space-between' },
			box(
				{
					display: 'block',
					width: poster ? 548 : '100%',
					fontFamily: 'Rubik',
					fontSize: size,
					lineHeight: 1.08,
					letterSpacing: '-0.025em',
					whiteSpace: 'pre-wrap',
					textWrap: 'balance',
				},
				heading,
			),
			poster
				? {
						type: 'img',
						props: {
							src: await posterUri(poster),
							...POSTER,
							style: { border: `3px solid ${INK}`, borderRadius: 12 },
						},
					}
				: null,
		),
		box(
			{
				justifyContent: 'space-between',
				paddingTop: 20,
				borderTop: `4px solid ${INK}`,
				fontFamily: 'Nunito Sans',
				fontSize: 28,
				color: DIM,
			},
			box({}, footer),
			box({}, 'unbeholden.dev'),
		),
	);

	const svg = await satori(card as Parameters<typeof satori>[0], {
		width: WIDTH,
		height: HEIGHT,
		fonts: await loadFonts(),
	});
	const png = await sharp(Buffer.from(svg)).png().toBuffer();
	return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
