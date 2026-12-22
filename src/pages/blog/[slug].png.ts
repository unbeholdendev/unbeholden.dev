import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { entryPaths } from '../../lib/entries';
import { shareCard } from '../../lib/share-card';

export const getStaticPaths = entryPaths;

export const GET: APIRoute<InferGetStaticPropsType<typeof entryPaths>> = ({ props: { entry, n } }) => {
	const { title, topic, poster } = entry.data;
	// Astro sets fsPath on every imported image but leaves it out of the type.
	const { fsPath } = poster.src as typeof poster.src & { fsPath: string };
	return shareCard({
		heading: title,
		size: title.length > 32 ? 58 : 72,
		footer: topic,
		number: n,
		poster: { path: fsPath, position: poster.thumbnailPosition },
	});
};
