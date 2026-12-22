---
title: The best off-site backup I've found
date: 2026-11-24
summary: The NAS doesn't help if the house burns down. The off-site copy goes to S3 Glacier Deep Archive, encrypted before it leaves home, for about $0.60 a month.
topic: Self-hosting
poster:
  src: ./poster.jpg
  alt: An open hard drive in the dark, its platter, spindle and read arm lit in silver with flecks of orange.
---

I've got a TrueNAS box at home where pretty much everything ends up, including our photos and
backups of the apps running on my [cluster](/blog/getting-my-homelab-into-git). I can get my
files back locally if a disk dies or I delete something by mistake. If someone steals the NAS
though, they've taken the backups with them. I'd lose them just the same if the house burnt
down.

I back up our personal folders off-site (one per family member), since that's the stuff I
couldn't replace. Between us we've got about 600 GB there and I'm paying AWS around $0.60 a
month to store it.

## Encrypting the backup

<span id="encrypted-before-it-leaves">I don't want whoever stores the backup to be able to go
through our files.</span> Cloud Sync in TrueNAS encrypts the files locally before uploading
them. It does that whichever provider I use, so I could choose on price.

## Why I chose Deep Archive

<span id="against-other-providers">[Backblaze B2](https://www.backblaze.com/cloud-storage) is a
popular choice for off-site backups.</span> They charge $6.95 per TB a month, which in my case
would be about $4.20. As with most backup services, you pay more for storage but you can get
your data back for free. B2 lets you download up to 3 times what you store for free, so I could
download the whole 600 GB straight away at no extra cost.

<span id="deep-archive">I've configured the Cloud Sync task to upload the files to [Amazon
S3](https://aws.amazon.com/s3/) and set the storage class to Glacier Deep Archive.</span> AWS
only sees encrypted files, as would anyone who got into my bucket.

It's the cheapest storage AWS offers and it's meant for data you're hardly ever going to access.
In Stockholm it's $0.00099 per GB a month so roughly a dollar per TB. You pay for at least 180
days of storage per object even if you delete it earlier.

## What it costs to get everything back

Before I can download anything I have to ask S3 to restore it. This takes up to 12 hours or up
to 48 hours if I opt for the cheaper bulk restore.

The bulk restore itself would only cost me $1.80 for the whole 600 GB. It's getting the data out
of AWS that's expensive. The first 100 GB a month is free and then it's $0.09 per GB so I'd pay
$45 for the remaining 500 GB. That's about $47 in total, or $57 if I opt for the faster restore.

I'm saving about $43 a year on storage, so even one full restore a year would make B2 cheaper. I
don't expect to ever need the off-site copy though. If I've lost everything at home, I'm happy
to pay $47 and wait up to a couple of days before I can start downloading the files.
