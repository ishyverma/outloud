# Security

Outloud runs code written by strangers. This explains what protects the host, what doesn't, and what to do before going public.

## What each run gets

One new container, removed when the run ends:

- no network
- a read-only disk, plus 64 MB in memory at `/work`
- an unprivileged user, no capabilities, and no way to gain any
- our own list of allowed system calls, passed explicitly because some Docker installs apply none
- 512 MB of memory, 1 CPU, 64 processes, 24 MB of output and a time limit
- no settings, keys or host folders

The expected answers stay outside. The program only returns what it computed, and the judge compares it. Printing "accepted" does nothing.

The judge has its own database login. It can read queued jobs and write verdicts, but can't read conversations, interviews or progress.

`pnpm test:sandbox` runs real attacks against all of this: stealing settings, reaching the network, gaining rights, fork bombs, filling memory and disk, forging results and including host files.

## On Vercel

Vercel has no Docker, so each answer gets its own virtual machine there, copied from a snapshot and deleted afterwards. It has its own kernel, no network from the moment it starts, and none of our settings. Inside it, `sandbox/vm/start.sh` adds the same limits on memory, processes, files and rights. The same attacks run against it with `SANDBOX=vercel pnpm test:sandbox`.

There the site itself reads the queue and writes verdicts, so there is no separate judge login.

## What isn't covered

- **Kernel bugs.** With Docker, containers share the host's kernel. Use gVisor for anything public.
- **The judge can control Docker**, which is the same as being an administrator on that machine. Untrusted code never runs in the judge itself, but the machine should do nothing else.
- **Guests are cheap to create.** Limits are per guest, so a public site also needs limits by address at its proxy.

## Before you go public

1. Run judges on their own Linux machines with gVisor, and set `SANDBOX_RUNTIME=runsc`.
2. Keep every other secret off those machines.
3. Change both database passwords.
4. Don't use `AI_PROVIDER=claude-code`. It checks that the address is this machine, and a proxy that rewrites the address would defeat that check.
5. Add HTTPS and limits by address at the proxy.
6. Update the sandbox images and host regularly.

## Reporting a problem

Please report security problems privately, using "Report a vulnerability" in the repository's Security tab, and not in a public issue.
