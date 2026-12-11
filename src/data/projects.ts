export type Project = {
	name: string;
	description: string;
	stack: string[];
	featured?: true;
} & ({ link: string; code?: string } | { link?: undefined; code: string });

export const projects: Project[] = [
	{
		name: 'Foray',
		featured: true,
		stack: ['TypeScript', 'Astro', 'React', 'Hono', 'Postgres', 'Bun'],
		description:
			'A daily publication with one spotlight per category across 20 categories, chosen by an editor rather than votes or submissions. The public site and Postgres run on a VPS behind Bunny CDN, and the admin panel and background worker run at home.',
		link: 'https://foray.day',
	},
	{
		name: 'Groat',
		featured: true,
		stack: ['TypeScript', 'React', 'Hono', 'SQLite', 'Bun'],
		description:
			'An expense tracker you run yourself. You add an expense in one line, like "ramen 24.50 #friends", and an optional AI can answer questions about your spending.',
		link: 'https://groat.unbeholden.dev',
		code: 'https://github.com/unbeholdendev/groat',
	},
	{
		name: 'AI PR reviewer',
		featured: true,
		stack: ['TypeScript', 'Bun', 'Hono'],
		description:
			'A self-hosted code review bot for Forgejo that runs coding agents inside isolated containers, leaves inline review comments, and keeps merges human-controlled.',
		code: 'https://github.com/unbeholdendev/reviewer',
	},
	{
		name: 'infra',
		featured: true,
		stack: ['Kubernetes', 'Flux', 'Talos', 'OpenTofu', 'Ansible'],
		description:
			'A homelab in Git. Ansible sets up the hosts, OpenTofu creates the VMs and Flux reconciles the Kubernetes cluster.',
		code: 'https://github.com/unbeholdendev/infra',
	},
	{
		name: 'Lightning payments for UCP',
		featured: true,
		stack: ['BOLT12', 'Lightning Address'],
		description:
			'A spec for paying over Lightning in the Universal Commerce Protocol. It defines three handlers: BOLT12, Lightning Address and an invoice API. The payment preimage proves each payment.',
		code: 'https://github.com/Musqet/ucp-lightning-spec',
	},
	{
		name: 'Stack Orange',
		stack: ['TypeScript', 'React', 'Astro', 'Hono', 'Bun'],
		description:
			'Send sats to someone who has never held bitcoin. You pay a Lightning invoice, and they get an email with your message and a link to claim the sats into a wallet.',
		link: 'https://stackorange.unbeholden.dev',
		code: 'https://github.com/unbeholdendev/stackorange',
	},
	{
		name: 'dotfiles',
		stack: ['Nix', 'NixOS', 'Home Manager', 'niri'],
		description:
			'One Nix flake for NixOS and niri on two ThinkPads, plus Home Manager config for a headless host and dev containers.',
		code: 'https://github.com/unbeholdendev/dotfiles',
	},
	{
		name: 'Unbeholden Wallet',
		stack: ['TypeScript', 'React', 'Vite', 'Tailwind'],
		description:
			'A watch-only Bitcoin wallet in a browser tab. It connects to a node of your choosing and never holds a private key.',
		link: 'https://wallet.unbeholden.dev',
		code: 'https://github.com/unbeholdendev/unbeholden-wallet',
	},
	{
		name: 'Unbeholden Check',
		stack: ['TypeScript', 'Astro', 'Bun'],
		description:
			'Type a domain to see which services it rents from third parties, with the evidence, and the open source software that could replace each one.',
		link: 'https://check.unbeholden.dev',
		code: 'https://github.com/unbeholdendev/sovereignty-scorecard',
	},
	{
		name: 'Unbeholden',
		stack: ['TypeScript', 'Astro', 'Tailwind', 'Bun'],
		description: 'This site: a static Astro frontend with live Git activity feeds and self-hosted call booking.',
		link: 'https://unbeholden.dev',
		code: 'https://github.com/unbeholdendev/unbeholden.dev',
	},
	{
		name: 'Skorpik',
		stack: ['TypeScript', 'React', 'Astro', 'Hono', 'Postgres'],
		description: 'A Slack-based workplace prediction league on real matches, with no betting.',
		link: 'https://skorpik.app',
	},
	{
		name: 'unbeholden-lnurl',
		stack: ['Go', 'LND', 'gRPC'],
		description:
			'A small Lightning Address server in Go. Payments to you@yourdomain are invoiced by your own LND node.',
		code: 'https://github.com/unbeholdendev/unbeholden-lnurl',
	},
	{
		name: 'lnrecc',
		stack: ['Rust', 'Tokio', 'LND'],
		description:
			'Recurring Lightning payments from your LND node, on a cron schedule. Pocket money, a subscription or a regular donation.',
		code: 'https://github.com/unbeholdendev/lnrecc',
	},
	{
		name: 'lofextra',
		stack: ['TypeScript', 'React', 'Astro', 'SQLite'],
		description:
			'The predecessor to Groat: a local-first expense tracker. Data stays on your device in SQLite and syncs encrypted between devices, with a 12-word phrase in place of an account.',
		link: 'https://lofextra.unbeholden.dev',
		code: 'https://github.com/unbeholdendev/lofextra',
	},
];

// Committed, not fetched at build, per ADR-0001. Add one with `bun scripts/og-image.ts <link>`.
const images = import.meta.glob<{ default: ImageMetadata }>('../assets/work/*', { eager: true });

export const screenshot = (link: string) => {
	const { hostname, pathname } = new URL(link);
	const name = hostname + pathname.replace(/\/$/, '').replaceAll('/', '.');
	return Object.entries(images).find(([path]) => path.includes(`/${name}.`))?.[1].default;
};
