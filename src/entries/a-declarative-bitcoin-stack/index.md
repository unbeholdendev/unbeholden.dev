---
title: A declarative Bitcoin stack
date: 2026-11-17
summary: I'd set up Bitcoin Core, LND and Fulcrum by hand two or three times. Now the node is a NixOS VM built from bitcoinix, Unbeholden Wallet is a bitcoinix module, and unbeholden-lnurl is next.
topic: Self-hosting
poster:
  src: ./poster.png
  alt: The bitcoinix logo, a plus sign and the Unbeholden Wallet logo on a warm off-white background.
---

When I wrote about [running my own Bitcoin and Lightning
node](/blog/running-my-own-bitcoin-and-lightning-node), it was a Debian container on Proxmox
called Goddard. I'd installed Bitcoin Core, LND (the Lightning part) and Fulcrum (the index my
wallets query) by hand, written the configs and systemd units, and fixed things as they broke.
It worked, but how it was all put together was written down nowhere except in my head.

It was also the second or third time I'd done it. Every new machine meant the same stack from
scratch, with the same configs and, sadly, the same mistakes. I really didn't want to do it a
fourth time, and since I've been [moving my homelab into
Git](/blog/getting-my-homelab-into-git) anyway, the node was the obvious next thing.

So now it's a NixOS VM, and apart from the data and the secrets, all of it is described in Nix,
nearly all in one file,
[`nixos/goddard.nix`](https://github.com/unbeholdendev/infra/blob/main/nixos/goddard.nix) in my
[`infra`](https://github.com/unbeholdendev/infra) repo. If I have to rebuild it, I get the same
machine back.

## bitcoinix

I didn't have to write most of it, luckily. [bitcoinix](https://github.com/bitcoinix/bitcoinix)
is a set of Nix packages and NixOS modules for Bitcoin nodes, a community fork of
[nix-bitcoin](https://github.com/fort-nix/nix-bitcoin), which was archived this August. You
turn on the services you want, and each one runs as its own user, with its secrets generated on
the host so they don't end up in Git.

This is the part that used to be the manual work (trimmed a little):

```nix
services.bitcoind = {
  enable = true;
  dataDir = "/data/bitcoind";
};

services.lnd = {
  enable = true;
  dataDir = "/data/lnd";
};

services.fulcrum = {
  enable = true;
  dataDir = "/data/fulcrum";
};
```

The rest is a static address, the firewall, and the boot disk and SSH keys (those are in
`vm.nix` next to it, since my other VM uses them too). The firewall lets
[BitBanana](https://bitbanana.app) on my phone reach LND and my laptop reach Fulcrum. Bitcoin
Core's RPC isn't open to anything outside the host anymore. The only thing that needed it was
[BTC RPC Explorer](https://github.com/janoside/btc-rpc-explorer), and I've removed that because
my own wallet can now look up transactions, addresses and blocks through Fulcrum.

## Moving LND without losing the channels

<span id="the-move">Moving a Lightning node is the part you can't get wrong.</span> LND must
never run in two places, and an old copy of its data must never be started, not even briefly to
check something. Either one can broadcast an old channel state, and then the other side of that
channel can take the whole balance.

That's why I didn't copy anything. The container kept the chain, the Fulcrum index and the LND
data on one volume, so I gave that same volume to the new VM as its data disk, in this order:

1. Stop the services in the container.
2. Make sure the container can't start again.
3. Rename the volume and attach it to the VM.
4. Move the directories to where bitcoinix expects them.
5. Install NixOS with [nixos-anywhere](https://github.com/nix-community/nixos-anywhere). It
   wipes every disk that's in your disk layout, so mine only has the boot disk in there and the
   data disk is just mounted.
6. Fix the file owners.

There's one more trap here. If bitcoinix doesn't find a wallet, it creates a fresh one, right
next to your old data. So on Goddard LND only starts if the migrated wallet is already there.

The LND data isn't in Git, so it needs its own backup. Every change to LND's channel backup
gets copied to my TrueNAS, and a timer repeats the copy every hour in case the NAS happened to
be down. The secrets bitcoinix generated stay on the host and aren't in Git either, so I back
those up separately.

## Adding my wallet to bitcoinix

<span id="unbeholden-wallet">I also write apps that run next to the node, and I wanted those in
the same file.</span> [Unbeholden Wallet](/blog/a-bitcoin-wallet-in-a-browser-tab), my wallet
that runs in the browser, was served from a Docker container on another machine, Aden. I
could've written a module just for Goddard, but then nobody else would get anything out of it,
so I opened [a PR](https://github.com/bitcoinix/bitcoinix/pull/230) to add the wallet to
bitcoinix itself. The maintainers merged it and it's been in there since
[v0.1.6](https://github.com/bitcoinix/bitcoinix/releases/tag/v0.1.6), so if you're already on
bitcoinix, this is all you need:

```nix
services.unbeholden-wallet.enable = true;
```

It connects to electrs unless you tell it to use Fulcrum, and it only listens on localhost. To
get to it from another computer, you'd want an SSH tunnel or a reverse proxy with https. It'd
need one of those anyway, because it scans signed transactions with the camera and browsers
only allow that on localhost or https.

Mine now runs on Goddard right next to Fulcrum, behind Traefik at home, and Aden has one
container fewer.

## Next is the Lightning Address

<span
id="unbeholden-lnurl-next">[unbeholden-lnurl](https://github.com/unbeholdendev/unbeholden-lnurl)
is still on Aden.</span> That's the small server that lets you send sats to
`hello@unbeholden.dev`. As far as I can tell, the only way to get an address like that on
bitcoinix with your own node is to run BTCPay Server, which brings Postgres and NBXplorer with
it. That's quite a lot for one endpoint.

I [asked the maintainers](https://github.com/bitcoinix/bitcoinix/issues/256) whether they'd
take a module for it and they said yes. It's not in there yet, but the plan is to follow the
wallet module: off by default, listening on localhost, and with an LND macaroon (its access
token) that only allows what the features you've enabled need. Once that's in, I can move it
over and the whole stack will run on Goddard from that one file.
