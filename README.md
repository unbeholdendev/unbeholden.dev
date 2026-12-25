# unbeholden.dev

The source of [unbeholden.dev](https://unbeholden.dev), my blog and the list of things I've
built. Astro 7 with Tailwind 4, run on Bun. Most pages are static; the contact
form, the Work page and a few proxy routes run on the server.

This is a mirror of my private repo.

## Run it

```sh
bun install
bun run dev
```

`bun run check` type-checks. `bun run test` runs the tests, one of which makes a
production build and checks that every entry ends up in it.

Entries live in `src/entries/<slug>/index.md` or `index.mdx`, next to their poster image.

## Configuration

Every variable is optional, but the contact form reports a failure unless `NTFY_URL` and
`NTFY_TOPIC` are set, and `UMAMI_WEBSITE_ID` needs `UMAMI_URL`.

| Variable | Read | What it does |
| --- | --- | --- |
| `UMAMI_WEBSITE_ID` | at build | Adds the Umami analytics script |
| `UMAMI_URL` | at runtime | Umami origin, proxied at `/u/script.js` and `/u/api/send` |
| `LNURL_URL` | at runtime | Lightning Address server behind `/.well-known/lnurlp/` |
| `NTFY_URL`, `NTFY_TOPIC`, `NTFY_TOKEN` | at runtime | Sends a push for each contact message |
| `GITHUB_TOKEN` | at runtime | Reads public GitHub activity for `/work`; a token with no scopes is enough |

## Licence

The code is MIT. The prose in `src/entries` is CC BY 4.0, and code snippets in it are CC0. The
poster images aren't covered. See [`LICENSE`](LICENSE) and
[`src/entries/LICENSE`](src/entries/LICENSE).
