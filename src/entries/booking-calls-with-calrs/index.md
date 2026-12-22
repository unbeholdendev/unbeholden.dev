---
title: Booking calls with calrs
date: 2026-11-06
summary: The booking page runs on calrs, a self-hosted scheduler that reads a CalDAV calendar. One Rust binary and a SQLite file.
topic: Self-hosting
poster:
  src: ./poster.jpg
  alt: A printed year calendar close up, with May in the middle and Sundays in red, half in shadow.
---

If you'd like to have a chat with me, you can pick a free half hour at
[cal.unbeholden.dev/u/jakub/lets-chat](https://cal.unbeholden.dev/u/jakub/lets-chat). Once you
book the video call it turns up in my calendar.

<span id="why-not-a-hosted-one">The first thing I considered was using a hosted service like
Cal.com.</span> It would've been quicker to set up but it would also go against quite a bit of
what I write about on this site.

Once I've given someone a booking link I expect it to keep working, so I wanted it on my own
domain. With a hosted service I'd also be giving someone else access to my calendar and a record
of who booked what.

On another project we had to change our privacy policy because the hosted scheduler was sending
the details of everyone who booked to a third party. None of us had intended to do that.

So I'm self-hosting [calrs](https://cal.rs). The link stays on unbeholden.dev and the bookings
stay on my server.

## Why I need access to more than one calendar

We each have our own calendar in Radicale, which runs on [Aden at
home](/blog/getting-my-homelab-into-git). The problem with only checking mine is that if someone
else in the family is busy it usually means I'm busy as well. I might be taking one of the kids
to the doctor or looking after the kids while my wife's out.

calrs checks all of our calendars over the tailnet. You tell it what hours you're available for
calls and it leaves out the times you're busy in any of the calendars you've connected
(including every occurrence of a recurring meeting). Once a booking is confirmed, calrs adds it
to my calendar.

It works with CalDAV so you can use it with Nextcloud, Fastmail and iCloud as well. Google
Calendar also supports CalDAV but Google requires OAuth for it so you can't use it with calrs.

## Running calrs

<span id="what-calrs-is">calrs is an open-source scheduler written in Rust and licensed under
the AGPL.</span> It's a single binary that serves HTTP and keeps its data in a single SQLite
file. There's no need to run Node.js or Postgres.

<span id="running-it">There's a Docker image as well.</span> Mine runs as a Dokploy app on Giran
(the VPS serving this website). The container needs a persistent volume at `/var/lib/calrs` for
the SQLite file. Set `CALRS_BASE_URL` to the public URL so the links calrs sends out point to
the right place. Confirmations and reminders go out by email through
[Stalwart](/blog/self-hosting-email-with-stalwart).

Once it's running, you sign in, connect your calendar, set your hours and create an event type.
I've called mine "Let's chat".

The link above takes you to a month view where you can pick your time zone, switch between
12-hour and 24-hour formats and see what times I've got free on a given day. For now the call
itself takes place in my Whereby room but I'm planning to replace that.
