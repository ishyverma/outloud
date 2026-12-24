# Outloud

Learn data structures and algorithms by talking them through. A tutor listens and asks the next useful question, a judge checks your code, and a practice interviewer puts the two together. It is free and runs on your own machine.

- **Talk** to Pip, a tutor that sees your code, answers out loud and lets you interrupt. Speech recognition runs in your browser, so audio never leaves it. You can type instead.
- **Solve 273 original problems** in Python, JavaScript, C++ or Java, with three written hints each. Filter them by company, pattern, Blind 75 or NeetCode 150.
- **Watch Pip draw** an idea step by step when words are not enough. Pip has moods, and you can see and hear them.
- **Keep going** on one winding path through 17 patterns, points, a daily streak with shields for the days you miss, and a quick game of guessing the pattern.
- **See the smallest test that breaks your code**, and how its running time grows once it passes.
- **Duel** other people live: name the pattern faster, or solve the same problem first. Ratings, six leagues, leaderboards, a daily problem, a 60 second sprint and badges. If nobody is free you play a computer, which always says so. Every game ends with the answers.
- **Play little games** that train one idea each: find the bug, put a program in order, find a hidden number in four flips, push and pop a tower, walk a tree, race for the right Big O. A daily mix, three quests and a chest with a toy in it.
- **Real 3D where it counts**: toys you can throw around, a chest and a tower, in WebGL. It loads only when it is about to be seen, stops drawing when nothing moves, and gives way to a flat version on weak devices or when you ask for less motion.
- **Keep a streak** that is worth keeping: a flame that catches fire in front of you, a month at a glance, a goal you pick yourself, and shields for the days you miss.
- **Hear it**: every sound is played by a small set of instruments written in code, in one key, and one button turns them all off.
- **Practise interviews** in the style of Amazon, Google, Meta or Microsoft. The report backs its scores with your own words, and a program checks the quotes.
- **Review** what you solved just before you would forget it.

The interviews are simulations. Company tags are put together by hand from general knowledge and are not official. This project has no connection to those companies.

## Run it

You need [Node 24](https://nodejs.org), [pnpm](https://pnpm.io) and [Docker](https://docs.docker.com/get-docker/), with Docker running.

```sh
pnpm install
cp .env.example .env
pnpm run setup     # builds the sandboxes, starts the database
pnpm dev
```

Open <http://127.0.0.1:3100>.

The first time you start talking, your browser downloads the speech model (about 65 MB) and keeps it. The server also downloads the tutor's voice once (about 260 MB). Until that is ready, you hear your browser's own voice.

## Sign in with Google

Without this everyone plays as a guest, and progress stays in one browser. To turn it on:

1. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), create an OAuth client of type "Web application".
2. Add `http://127.0.0.1:3100/api/auth/callback/google` as an authorised redirect URI (your real address in production).
3. Put the client's ID and secret in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and restart.

## Put it online

The public site runs on Vercel, and every push to `main` goes live. To run your own on the free plan:

1. Import the repository in Vercel and set the root directory to `apps/web`.
2. Add a Neon Postgres database from the project's Storage tab.
3. Run `vercel link`, `vercel env pull`, then `node --env-file=.env.local apps/judge/src/snapshot.ts`. It prepares the machine that runs people's code and prints its ID.
4. Set `SANDBOX_SNAPSHOT` to that ID, `BETTER_AUTH_URL` to your address, `BETTER_AUTH_SECRET` to a long random string, and `VOICE=off`.
5. Set `AI_PROVIDER` as below. `claude-code` can't be used here.

The free plan starts about 5,000 code runs a month. The little games don't use any.

## Choose who answers

Set `AI_PROVIDER` in `.env`:

| Value         | What it uses                                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude-code` | Your own Claude plan, through [Claude Code](https://code.claude.com/docs). Run `claude` once to sign in. **For you, on this machine only.** Anthropic's terms don't allow serving other people from it. |
| `openai`      | Any OpenAI-style server. For a free local model, install [Ollama](https://ollama.com) and use the commented lines in `.env.example`.                                                                    |
| `off`         | No AI. Problems, judge, written hints and reviews still work.                                                                                                                                           |

## Find your way around

| Folder              | What is in it                                              |
| ------------------- | ---------------------------------------------------------- |
| `apps/web`          | The site and its API                                       |
| `apps/judge`        | The worker that takes submissions and gives verdicts       |
| `apps/web/film`     | Pip's film, drawn frame by frame from code                 |
| `sandbox`           | What runs people's code, for Docker and for Vercel         |
| `packages/problems` | Problems, tests, hints and company formats                 |
| `packages/db`       | Database tables and migrations                             |

To judge more at once, raise `JUDGE_CONCURRENCY`, or start `pnpm --filter @outloud/judge dev` on more machines that share the database.

## Check your changes

```sh
pnpm lint && pnpm typecheck && pnpm test
pnpm test:sandbox                      # attacks the sandbox, takes about a minute
pnpm exec playwright install chromium  # once
pnpm test:e2e                          # solves a problem in a real browser
pnpm build && pnpm check:bundle        # confirms no answers reach the browser
```

## Read more

- [PRD.md](PRD.md): what this is for, and what comes next
- [SECURITY.md](SECURITY.md): how the sandbox works, and what to do before going public

## Licence

[MIT](LICENSE)
