# Outloud

Learn data structures and algorithms by talking them through. A tutor listens and asks the next useful question, a judge checks your code, and a practice interviewer puts the two together. It is free and runs on your own machine.

- **Talk or type** to a tutor that can see your code. Speech recognition runs in your browser, so audio never leaves it.
- **Solve 23 original problems** in Python, JavaScript, C++ or Java, with three written hints each.
- **See the smallest test that breaks your code**, and how its running time grows once it passes.
- **Practise interviews** in the style of Amazon, Google, Meta or Microsoft. The report backs its scores with your own words, and a program checks the quotes.
- **Review** what you solved just before you would forget it.

The interviews are simulations. This project has no connection to those companies.

## Run it

You need [Node 24](https://nodejs.org), [pnpm](https://pnpm.io) and [Docker](https://docs.docker.com/get-docker/), with Docker running.

```sh
pnpm install
cp .env.example .env
pnpm run setup     # builds the sandboxes, starts the database
pnpm dev
```

Open <http://127.0.0.1:3100>.

The first time you press Talk, your browser downloads the speech model and keeps it.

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
| `sandbox`           | One container image per language, and the system call list |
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
