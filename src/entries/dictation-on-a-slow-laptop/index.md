---
title: Dictation on a laptop too slow to transcribe
date: 2026-10-10
summary: I ran speech-to-text locally with Handy, but the laptop couldn't keep up. Now a short shell script records the clip and sends it to Whisper on Groq.
topic: Linux
poster:
  src: ./poster.jpg
  alt: A vintage silver microphone on a stand, in front of a blurred crowd under blue and amber stage lights.
---

Most of what I dictate is instructions to my agents. For a while I ran the
speech-to-text model on the laptop itself.

## Handy, locally

I used [Handy](https://github.com/cjpais/Handy), which records what you say, transcribes
it and types it at the cursor. The model runs locally so nothing leaves the machine.

I'm still on the ThinkPad T460s from
[an earlier entry](/blog/an-agent-that-configures-my-machine). It's a stopgap with 8GB of
memory and an old CPU, fine as a thin client but too slow for speech-to-text.

It took a few fixes to get Handy working under niri. Even with a small model like
Canary 180M, Handy could take 20-30 seconds to transcribe a longer clip.

## Groq instead

So I replaced Handy with a short shell script. I press `Mod+D` to start recording with
`ffmpeg` and press it again to stop. The script sends the clip off for transcription and
types whatever comes back with `wtype`.

I tried Gemini first. It took 3-4 seconds and on the free tier mostly came back with "service
overloaded".

I'm now using `whisper-large-v3-turbo` on [Groq](https://groq.com). It's a dedicated
speech-to-text model and it's almost instant. I stop talking, press the key
and the text is there. Groq allows about 2,000 requests a day on the free tier.

Whisper does a good enough job of the punctuation that for now I'm trying it without
passing the text through an LLM to tidy it up.

This is the Home Manager module I use to install the script. The prompt is just a list of
words Whisper would otherwise get wrong. I keep the API key in a file outside the repo.

```nix
{ pkgs, ... }:
let
  prompt = "niri, noctalia, nixpkgs, NixOS, home-manager, disko, forgejo, yazi, foot, zsh.";

  dictate = pkgs.writeShellApplication {
    name = "dictate";
    runtimeInputs = with pkgs; [
      coreutils
      curl
      ffmpeg
      libnotify
      wl-clipboard
      wtype
    ];
    text = ''
      clip="$XDG_RUNTIME_DIR/dictate.wav"
      pidfile="$XDG_RUNTIME_DIR/dictate.pid"
      log="$XDG_RUNTIME_DIR/dictate.log"

      pid=$(cat "$pidfile" 2>/dev/null || true)
      rm -f "$pidfile"
      if [ -n "$pid" ] && kill -INT "$pid" 2>/dev/null; then
        while kill -0 "$pid" 2>/dev/null; do sleep 0.05; done
      else
        notify-send -t 1000 "Dictating" || true
        ffmpeg -nostdin -loglevel error -y \
          -f pulse -i default -ac 1 -ar 16000 "$clip" &
        echo $! > "$pidfile"
        exit 0
      fi

      text=$(curl -sS --fail-with-body \
        https://api.groq.com/openai/v1/audio/transcriptions \
        -H "Authorization: Bearer $(cat "$HOME/.groq-token")" \
        -F model=whisper-large-v3-turbo \
        -F response_format=text \
        -F language=en \
        -F prompt=${pkgs.lib.escapeShellArg prompt} \
        -F file=@"$clip" | tee "$log") || text=

      rm -f "$clip"

      if [ -z "$text" ]; then
        notify-send -u critical "Dictation failed" "$log" || true
        exit 1
      fi

      printf '%s' "$text" | wl-copy
      printf '%s' "$text" | wtype -
      notify-send -t 2000 "Dictated" "$text" || true
    '';
  };
in
{
  home.packages = [ dictate ];
}
```

I've bound it in niri with `Mod+D repeat=false { spawn "dictate"; }`. The script copies
the text to the clipboard as well, in case I've left the cursor somewhere `wtype` can't
type into.

## What it costs

I need a network connection to dictate now, and every time I do, I send a recording of
my voice to Groq. I'm fine with both for now since what I dictate isn't sensitive and
I'm only using this laptop as a stopgap. Once I'm on a machine with more memory and a
faster CPU I'll go back to transcribing locally.
