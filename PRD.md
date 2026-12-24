# Outloud: product requirements

**Status:** working prototype, version 0.1. Last updated 22 December 2026.

This document says what Outloud is for, what it must do, and in what order it gets built. Each feature is marked **Built** or **Planned**. [README.md](README.md) covers how to run it and [SECURITY.md](SECURITY.md) covers the sandbox in detail.

## 1. The problem

Coding interviews test two things: whether you can solve a problem, and whether you can explain your thinking while you do it. Most practice covers only the first. You solve in silence, read someone else's solution, and find out in the real interview that you can't think and talk at once.

The tools that would help tend to be split up or paid for. A judge is in one place, explanations in another, company practice behind a subscription, and a mock interview with a person costs money each time. Reading solutions too early also feels like learning when it mostly isn't.

**Outloud is one free place to learn data structures and algorithms by talking them through.** A tutor listens, looks at your code, and asks the next useful question. A judge tells you the truth about your code. A practice interviewer makes you do both under time.

## 2. Who it is for

| Person                                                           | What they need                                            | How we know it works                                        |
| ---------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------- |
| **The student.** Knows a language, freezes on new problems.      | A nudge at the right moment, not a full solution.         | They solve problems with fewer hints over time.             |
| **The candidate.** Has an interview in a few weeks.              | Practice in the style of a company, with honest feedback. | Their report scores rise between interviews.                |
| **The returner.** Solved plenty a year ago and has forgotten it. | To know what has faded, and only practise that.           | They solve reviews without hints.                           |
| **The host.** Runs a club or class.                              | To run the whole thing for free on one machine.           | They get from clone to first solved problem in one sitting. |

It is not for competitive programmers who want thousands of very hard problems, or for companies that want to screen applicants.

## 3. Principles

1. **The tutor asks before it tells.** It gives away the least that gets you moving.
2. **The judge decides what is correct, never the AI.** A language model can be wrong about code. Running it isn't.
3. **Claims need evidence.** A score in a report has to quote what you said or wrote.
4. **Code from strangers is hostile.** The design assumes someone will attack the sandbox on the first day.
5. **Free means free.** No feature is held back for payment. Costs are kept low by design, not recovered from learners.
6. **It works without AI.** If the AI is off or over its limit, the problems, judge, written hints and reviews still work.

## 4. Features

### 4.1 Voice tutor

| Requirement                                                                                 | Status |
| ------------------------------------------------------------------------------------------- | ------ |
| Start a call and just talk. It hears when you finish, and waits when you pause mid-thought. | Built  |
| Speech is turned into text in the browser. **Audio never leaves the device.**               | Built  |
| The reply is spoken sentence by sentence as it is written, so there is no long wait.        | Built  |
| Talking interrupts the tutor at once. A cough does not.                                     | Built  |
| Everything can be typed instead, and the voice can be turned off.                           | Built  |
| The tutor sees your code and last result, and lights up the lines it talks about.           | Built  |
| During a call, the tutor reacts by itself when you run or submit.                           | Built  |
| **Check my code** finds the first real problem and asks about it.                           | Built  |
| **Let me explain it** swaps roles: you teach, and the tutor probes for gaps.                | Built  |
| A natural voice, with the browser's own voice as a fallback.                                | Built  |

### 4.1.1 Pip, and reasons to come back

- **Built.** The tutor is a character called Pip, drawn as one small vector that is sharp at any size. Every part is a spring, so moods flow into each other. People who ask for less motion see the same moods without the movement.
- **Built.** Pip is an original character. Nothing in it is copied from another artist's design.
- **Built.** The model picks a mood for each reply, which changes the face and the pace of the voice. The mouth follows the sound.
- **Built.** Pip can draw: rows of values, moving arrows, tables and stacks, played one step at a time. A drawing that doesn't make sense is left out, not shown broken.
- **Built.** One winding path through all 273 problems: a unit for each pattern, stops of four, a little game on the way and a star at the end. Nothing on it is locked. Points for solving, and a count of days in a row. Reading most of the answer first halves the points.
- **Built.** Streak shields. A missed day uses one by itself, and seven days of practice earns another, up to two. They can't be bought.
- **Built.** After any pattern game, every question again with its answer and the clue in its wording.
- **Built.** Share a sprint score as a link. The friend gets the same questions, and those runs don't count for the leaderboard.
- **Built.** Three questions to try on the front page before anything else, with no account.
- **Built.** A twenty second film of Pip, drawn from the same vector by code in `apps/web/film`.
- **Built.** A short welcome that asks why you are here and what you know, and suggests three things to do. The answers stay in the browser tab.
- **Built.** Seven little games and a daily mix that is the same for everyone. A missed round comes back once at the end. Nothing runs out and nothing is sold.
- **Built.** WebGL scenes for the toys, the chest and the stack tower. The models are made from the same drawings as the flat pieces, so there are no 3D files to keep. Without WebGL, with little memory, or with reduced motion or data saving on, the flat versions stay.
- **Built.** The streak moment: the flame waits cold, leaps, lands on the number and turns it over, timed to its own music. Milestones and reached goals turn the whole screen orange.
- **Built.** A streak page with a month calendar, a goal of your own, and shields. It never threatens: what it says is always the next good thing.
- **Built.** A sound for every action, made with the Web Audio API. Nothing is downloaded.
- **Built.** Three quests a day. Finishing them opens a chest with one of 13 toys, which stand on a shelf and can be spun.
- **Built.** The biggest celebration is kept for streaks of 3, 7, 14, 30 days and so on.
- Little games are marked in the browser, so they count for points and streaks but never for a ranking.
- **Built.** Guess the pattern: five short questions. Two patterns that could both be right are never offered together.
- Points and streaks never lock anything, and nothing nags a learner who takes a day off.

### 4.2 Hints and explanations

- **Built.** Three written hints per problem, each bigger than the last. They are written by hand, so they are always correct and cost nothing.
- **Built.** The tutor knows the intended approach and is told not to reveal it. Opening hints makes the problem come back sooner for review.
- **Planned.** A step-by-step drawing of your own code running on the failing input.

### 4.3 Problems and company sets

- **Built.** 273 original problems across 17 patterns, in Python, JavaScript, C++ and Java.
- **Built.** Every problem names the well-known LeetCode question that trains the same idea, with company tags and the free Blind 75 and NeetCode 150 lists. All of them can be filtered.
- **Planned.** A way for anyone to propose one through a pull request.
- **Planned.** Learners can report the topics they were asked about, shown with a count and a date.

The company tags show where candidates often report the classic question. They are **put together by hand from general knowledge**, and the app says so. We don't copy anyone's paid list, and we don't copy text or tests from other sites.

A problem can't be added unless its fast solution and a separate brute-force solution agree on random inputs. This runs on every change.

### 4.4 The judge

| Requirement                                                                             | Status  |
| --------------------------------------------------------------------------------------- | ------- |
| Run on the examples, or submit against every test.                                      | Built   |
| On failure, show the **smallest failing test** with input, expected and actual.         | Built   |
| Say plainly whether code was wrong, crashed, slow, out of memory or didn't compile.     | Built   |
| Accept any valid answer when several exist.                                             | Built   |
| Reject a slow approach with a large stress test.                                        | Built   |
| After you pass, **measure how running time grows** and say if a faster approach exists. | Built   |
| Never mark code wrong because the judge itself failed.                                  | Built   |
| Go, Rust, TypeScript and C#.                                                            | Planned |

### 4.5 Practice interviews

- **Built.** Four formats that differ in time, number of problems, whether code can be run, and what the interviewer cares about.
- **Built.** The interviewer talks, listens, follows up and stays in role. The pattern is hidden, because it gives away the approach.
- **Built.** A report with five areas, each scored from 1 to 4, plus what to practise next.
- **Built.** Solve counts and times in the report come from the judge, not the AI.
- **Built.** **Every quote is checked by a program against what you said and wrote.** A score above the minimum whose quotes don't check out is removed.
- **Planned.** System design and behavioural rounds. Comparing two of your reports.

The interviews are simulations. We have no connection to these companies and the app says so.

### 4.6 Progress

- **Built.** Solved problems come back just before you would forget them, using FSRS, an open scheduling method. Hints and failed tries bring them back sooner.
- **Built.** Progress by pattern, and past interview reports.
- **Built.** Download everything or delete everything, without asking anyone.
- **Built.** Sign in with Google, so progress follows you between devices. Everyone starts as a guest; signing in later keeps everything done as a guest, and merges it if the account already had progress.

### 4.6.1 Play: duels, ratings and daily games

- **Built.** Pattern duel: two players, sixty seconds, the same questions. Each names the pattern behind a problem; the server marks every answer, so a score can't be faked from the browser. A wrong answer locks the next one for a second.
- **Built.** Code duel: one problem, two players, the real judge. The first accepted submission wins, by the time it was sent, not the time it was judged.
- **Built.** Matchmaking by rating, widening the range the longer someone waits. After 15 seconds with nobody free, the game is against Pip bot, a computer player near your rating that is always named as a bot. Its moves are decided when the game starts, so no server has to run it.
- **Built.** Challenge a friend with a link that works once, for an hour.
- **Built.** An Elo rating for each kind of duel, and six leagues from Bronze to Master.
- **Built.** A daily problem, the same for everyone, timed from when you start; a 60 second pattern sprint; leaderboards for ratings, today's sprints and today's daily.
- **Built.** Fifteen badges, worked out from what you did rather than stored, so they can't drift.
- **Planned.** Tournaments, friends lists and seasons.

### 4.7 What is unusual here

These are the parts that are often missing or paid for elsewhere:

1. Speaking with a tutor that can see your code, with the audio kept on your device.
2. Interview reports whose quotes are verified.
3. The smallest failing test, for free, on every problem.
4. A measured growth check, instead of asking you to trust a label.
5. A mode where you teach and get questioned.
6. Spaced review that counts the help you needed.
7. The whole platform on your own machine with one set of commands.

## 5. How it is built

```
Browser                         Web app (Next.js)              Postgres
  editor, voice, speech  ──────▶  pages and API  ───────────▶  progress
  recognition on device          tutor, reports                 and job queue
                                      │                             ▲
                                      ▼                             │ claims jobs,
                                 AI provider                        │ writes verdicts
                                 (swappable)                        │
                                                              Judge workers
                                                                    │
                                                                    ▼
                                                        one new container per run
```

| Part           | Choice                                                                   | Why                                                                                         |
| -------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Web and API    | Next.js, React, TypeScript, Tailwind                                     | One language throughout, and pages are rendered on the server.                              |
| Database       | Postgres with Drizzle                                                    | Free, well understood, and it does the queue too.                                           |
| Queue          | Postgres `FOR UPDATE SKIP LOCKED`                                        | One less service to run. A submission and its job are the same row, so they can't disagree. |
| Sandbox        | Docker with a strict profile, gVisor in production                       | See section 6.                                                                              |
| Editor         | CodeMirror                                                               | Small, and works on phones.                                                                 |
| Speech to text | Moonshine (MIT) and Silero voice detection (MIT) through transformers.js | Private, fast enough for live captions, and no server cost for each learner.                |
| Speech         | Supertonic (code MIT, model OpenRAIL-M) on the server                    | Natural, and usually ready in under half a second on a laptop processor.                    |
| Review         | ts-fsrs                                                                  | A published method with an open implementation.                                             |
| Checks         | Biome, Vitest, Playwright, GitHub Actions                                | Fast, and free for public projects.                                                         |

**Licence.** MIT, so anyone can use, change and host it.

**Code rules.** Input is validated at the edge. The web app and judge only meet through the database. Problems are data, so adding one needs no change to the judge. Browser code can't import the answers, and a check on the finished build confirms none leaked.

### How it scales

The web app keeps nothing in memory that matters, so more copies can run behind a load balancer. Judging is the expensive part, and it scales by starting more workers on more machines. They need no coordination.

| Stage     | Learners active at once | Setup                                                             |
| --------- | ----------------------- | ----------------------------------------------------------------- |
| Now       | A class                 | One machine runs everything.                                      |
| Next      | Hundreds                | Web app on one host, 2 to 3 judge machines, managed Postgres.     |
| Later     | Thousands               | Judges added by queue length, a connection pooler, read replicas. |
| If needed | Beyond that             | Warm containers or microVMs, and a dedicated queue.               |

_These are estimates. No load test has been run._ On the development laptop, a correct Python submission takes about 0.75 seconds to judge, so one slot handles roughly 75 a minute. At one submission per learner every two minutes, that is about 150 learners a slot. Java and C++ take longer because they compile, so plan for about half.

**Live games.** Every web server holds one Postgres connection that listens on a single channel and passes messages to the browsers it serves, as server-sent events. A message published on any server reaches all of them, so web servers can still be added freely. Matchmaking uses a queue table with `skip locked`, and finishing a duel locks its row, so two servers never settle one game twice. A duel nobody comes back to is settled by later requests. Past tens of thousands of players at once, the channel would move to Redis or NATS; the code keeps it behind `publish` and `stream` in one file.

**When it is full.** Each learner can have 3 jobs waiting and make 20 a minute. At 300 waiting jobs overall, new ones are refused with a clear message. A job whose worker dies is picked up again after two minutes and given up after three attempts.

## 6. Security

Running strangers' code is the biggest risk in the product. What an attacker might try, and what stops it:

| Attack                                | Defence                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| Read our passwords and keys           | The container gets no settings, and neither does the tool that starts it.             |
| Send data out or attack our network   | The container has no network.                                                         |
| Change files or stay behind           | Read-only disk, one small in-memory folder, destroyed after each run.                 |
| Gain more rights                      | An ordinary user, every privilege dropped, and a strict list of allowed system calls. |
| Exhaust the machine                   | Limits on memory, CPU, processes, files, output and time.                             |
| Fake a pass or read the answers       | Expected answers never enter the container. Our side does the comparing.              |
| Attack the database from the judge    | The judge's login can only read jobs and write verdicts.                              |
| Trick the tutor through code comments | The AI has no tools and can only write text. The judge ignores it.                    |

Automated tests run real attacks for the sandbox rows on every change.

**The limit of this design.** Containers share the host's kernel, so a kernel bug could let code out. That is a real risk: in 2024 Judge0, a widely used open-source judge, had sandbox escapes ([CVE-2024-28185](https://nvd.nist.gov/vuln/detail/CVE-2024-28185), [CVE-2024-28189](https://nvd.nist.gov/vuln/detail/CVE-2024-28189)). **A public site must therefore use gVisor**, which puts a second kernel in between, on judge machines that hold nothing else.

**Privacy.** Audio stays in the browser. Text and code go to whichever AI provider the host picks. There are no trackers.

## 7. The AI, and what it costs

The AI sits behind one small interface with three settings:

| Setting       | Use it for                                                                          | Cost                                                     |
| ------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `claude-code` | You, on your own machine, with your own Claude plan.                                | Part of your plan.                                       |
| `openai`      | A public site, or a local model through Ollama. Works with any OpenAI-style server. | Free with a local model. Otherwise the provider's price. |
| `off`         | Hosting with no AI.                                                                 | Nothing.                                                 |

**A personal Claude plan can't serve other people.** [Anthropic's terms](https://code.claude.com/docs/en/legal-and-compliance) don't permit routing other users' requests through Free, Pro or Max credentials. So `claude-code` only answers requests addressed to the machine it runs on. This holds for a free project as much as a paid one.

For a public site, the plan is:

1. A small open model on our own server for hints and code checks.
2. **Bring your own key** for learners who want a stronger model, kept in their browser.
3. A daily allowance each, with written hints when it runs out.

Free AI tiers are fine for a demo. Their limits are too low and change too often to depend on.

## 8. Quality bar

| Area                                           | Target                                  | Today                                                   |
| ---------------------------------------------- | --------------------------------------- | ------------------------------------------------------- |
| Verdict on a correct Python submission         | Under 2 seconds                         | About 0.75 seconds of judging, on a laptop              |
| From the end of speech to the first words back | Under 3 seconds                         | About 3.5 seconds in an automated test on a busy laptop |
| Wrong verdicts                                 | None                                    | None known. Every problem is checked by two solutions.  |
| Accessibility                                  | WCAG 2.2 AA                             | Built with it in mind, not audited                      |
| Phones                                         | Every page works at 375 pixels wide     | Width is tested. Real devices are not.                  |
| Browsers                                       | Latest Chrome, Edge, Firefox and Safari | Only Chromium is tested                                 |

## 9. How we will know it works

**Main measure:** the share of reviews solved without a hint, a week or more after the first solve. It shows learning, not time spent.

Also watched: learners who solve a second problem within a week, hints per solve over time, interviews finished once started, and verdicts reported as wrong.

**We won't chase** streaks, minutes on site or messages sent. All three can rise while people learn nothing.

## 10. Roadmap

| Stage                   | What it includes                                              | Finished when                                                                        |
| ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **0.1 Prototype** (now) | Everything marked Built                                       | All tests pass, and a full solve and interview work in a browser.                    |
| **0.2 Ready to share**  | Accounts, bring your own key, gVisor host, load test, backups | Ten people outside the project use it for a week with no data loss or wrong verdict. |
| **0.3 Better teaching** | Step-by-step drawings, study plans, reports side by side      | Reviews solved without hints improve on 0.2.                                         |
| **1.0 Open platform**   | Community problems, class mode, more languages                | A class outside the project runs it without our help.                                |

## 11. Risks

| Risk                                           | What we do                                                                                                       |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Someone escapes the sandbox                    | gVisor, separate judge machines with no secrets, quick updates, and a way to report it.                          |
| The tutor says something wrong                 | It is given the correct approach, the judge has the final word, and reports need quotes.                         |
| AI cost grows with popularity                  | Allowances, small models first, bring your own key, and everything else works without AI.                        |
| A problem has a mistake in it                  | Two separate solutions must agree on hundreds of random inputs. A button to report a wrong verdict comes in 0.2. |
| Company names mislead people                   | Clear labels, no logos, no claim of real questions.                                                              |
| Learners lean on the tutor                     | It asks first, and help brings the problem back sooner.                                                          |
| Speech recognition struggles with some accents | Typing always works. Test with varied speakers before 0.2, and offer a larger model.                             |

## 12. Open questions

1. Is the smaller open model good enough as a tutor? This needs a fixed set of conversations to score each model against.
2. Should finished interviews be shareable by link, and with what hidden by default?
