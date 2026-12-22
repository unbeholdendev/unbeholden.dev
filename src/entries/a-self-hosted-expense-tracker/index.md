---
title: Groat, a self-hosted expense tracker
date: 2026-11-20
summary: I've released Groat, an expense tracker you run yourself. You add an expense in one line, and an optional AI can answer questions about your spending.
topic: Self-hosting
poster:
  src: ./poster.jpg
  alt: Groat's landing page. "Add an expense in one line." sits beside a card showing £1,284.60 spent this month and "ramen 24.50 #friends" typed into the add bar.
---

I've just released [Groat](https://groat.unbeholden.dev), an expense tracker you run on your own server. It's actually the second one I've built and the first one was a lot more private.

<span id="where-it-came-from">That was [Lofextra](https://lofextra.unbeholden.dev).</span> I
started it in March 2024 because I wanted to track what we spend as a family without handing it
all over to some company. I'd tried Actual and Firefly III, but both felt like more than I
needed.

So I built my own and went local-first with it. Everything was on your device in SQLite running in the browser, and the server only passed encrypted changes between devices, it couldn't read any of them. There wasn't even an account, just a 12-word phrase (as with a Bitcoin wallet) that you'd type on another device to get your data across.

## Writing my own sync

I didn't use any local-first library, so I had to write the sync myself, which is a lot of work. At least it's now a library of its own, [lofik](https://github.com/pycanis/lofik).

It also made the simple stuff hard. Take a recurring expense. Normally the server just adds it
on the right day, but mine couldn't read anything, so the app had to do it on your device.
Whenever you opened it, it had to wait for the changes from your other devices first and then
go month by month to see what was missing. And if the expense was in another currency, it also
had to get the exchange rate for that day. I did get it all working in the end, it just took
far more effort than it should for an expense tracker.

## Starting again

In October I started again and moved the ledger to the server. It fetches the rates and creates
the recurring expenses, and you can also send it an expense from an iOS Shortcut.

The downside is that the server can now read all of it, so the end-to-end encryption I'd built
is gone. At least it's still your own hardware, but it's a real step back in privacy.

<span id="what-it-does">Adding an expense takes one line.</span> You type `ramen 24.50
#friends` and the category gets filled in based on what you wrote before.

<span id="a-little-ai">There's also some optional AI, which is useful here because it can see
your spending.</span> You can ask it how much you've spent on eating out this year, or take a
photo of a receipt and check the expense before it's saved. It does mean your spending data
goes to whichever provider you pick, so pick one you'd trust with it or run a model yourself.
Or leave it off, everything else works without it.

## Running it

It's one Docker container:

```sh
docker run -d --name groat --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v groat-data:/data \
  ghcr.io/unbeholdendev/groat:latest
```

Open `http://localhost:3000` and create your account before anyone else can get to it, because
the first account becomes the admin. If you want it on your phone, you'll need to put HTTPS in
front of it, otherwise the microphone (for dictating expenses) and offline mode won't work.

Backups and the AI settings are covered in the
[README](https://github.com/unbeholdendev/groat#run). It's free and open source, and the code
is [on GitHub](https://github.com/unbeholdendev/groat).
