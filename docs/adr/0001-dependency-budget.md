# Zero third-party requests at page load

A site arguing that you should be able to leave what you depend on cannot hand its readers
to Google before the first paragraph renders, so pages make no third-party network requests
on load: typefaces are self-hosted as subsetted woff2 rather than linked from Google Fonts,
and a video is represented by its self-hosted poster, which links to it on YouTube. Analytics is self-hosted, cookieless, and served from this origin: the tracker and
its collect endpoint are proxied under `/u/`, so the browser never learns that Umami runs
anywhere else. A subdomain would have satisfied the letter of this and not the spirit,
since `stats.unbeholden.dev` is still a second origin and a second DNS lookup.

The point is that the claim is checkable: a reader can open devtools and confirm the network
tab holds nothing but our own origin.

## Considered options

A raw `youtube.com/embed` iframe was rejected because it pulls 600KB–1.3MB of player
JavaScript and sets identifiers whether or not the reader ever presses play, which on a
UK/EU-facing site turns into a consent obligation and a cookie banner.
`youtube-nocookie.com` was rejected as a solution on its own: it defers some storage but
still makes the request and still discloses IP and referrer.

Self-hosting video was rejected: encoding and bandwidth cost real money and it forfeits the
only thing YouTube is good for, which is being where an audience already is.

## Consequences

Poster images are downloaded and committed rather than hotlinked from `i.ytimg.com`, and a
video's duration is typed into frontmatter by hand, so the build has no dependency on a
Google API. Anything that would add a runtime dependency (an embedded comment system, share
buttons, a hosted analytics script, a webfont CDN) is out of scope by default and needs this
ADR revisited rather than a pull request.

The proxy is the one thing on the site that must run rather than be served, so the build now
emits a Node server and every page is prerendered into it. (No longer: see ADR-0004.) Two variables configure it, and
they are read at different times. `UMAMI_WEBSITE_ID` is public and rendered into the page, so
the builder holds it and it is frozen into every prerendered file. `UMAMI_URL`, the origin to
forward to, written without a trailing slash, is read from `process.env` by the proxy while it
runs, and deliberately not through `import.meta.env`, which Vite would compile to a literal in
the bundle and carry into the image. Leave the ID unset and no script tag is emitted; leave the
URL unset and the tag is emitted and `/u/` answers 404, which the network tab shows.

This moves the deployment target. `dist/` is no longer a web root: the static files are in
`dist/client/` and the site is started with `bun run dist/server/entry.mjs`.

The reader's address is what lets Umami hash a session per reader and place a visit on a map,
instead of reading the whole site as one visitor in the country of the box. A browser posting
straight to Umami gets this for free, because the reverse proxy in front of Umami writes
`X-Forwarded-For` from the connecting address. Ours is a server posting on the reader's behalf,
so that same proxy writes our own address and every reader lands wherever the site is hosted.
Umami reads `X-Real-IP` before `X-Forwarded-For`, a reverse proxy rewrites both, and no header
survives at all: Umami takes the country from a provider header such as `cf-ipcountry` before it
consults its own database, and the proxy in front of Umami writes that header from whoever opened
the connection too. So the address is written into the collect payload as `payload.ip`, which
Umami reads ahead of every header and which also turns the provider country headers off, leaving
the database to place the visit. The value is the last entry of the inbound `X-Forwarded-For`,
the address Traefik saw connect, and it overwrites any `ip` a reader put in the payload. Any
earlier entry may be whatever the client sent. Put another proxy in front of Traefik and the last
entry becomes that proxy.

The request carries three headers onward and no more. Everything Umami records comes from the
payload except the device, which it reads from `User-Agent`; `Content-Type` and `X-Umami-Cache`
are the other two. Forwarding a header is what would let a reader set one, and stripping the
awkward ones was never the alternative it looked like, since `fetch` writes its own `Host`,
`Connection`, `Content-Length` and `Accept-Encoding` whatever is deleted first.

Three things would undo the disguise, and none of them is visible from this repo. Setting
`COLLECT_API_HOST` on the Umami build bakes an absolute origin into the tracker, which then
posts straight past the proxy. So does a `data-host-url` attribute on the script tag. And the
proxy forwards exactly two paths, because a catch-all would publish Umami's login route on
this domain.
