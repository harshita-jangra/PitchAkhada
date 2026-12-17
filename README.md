# PitchAkhada

**Pitch your small business to three AI investors in Hinglish. Get a number wrong, and the Jhol Meter catches you.**

> Live demo: https://pitchakhada.vercel.app · Video: `ADD YOUR YOUTUBE LINK`

## Product overview
PitchAkhada is a pitch game for everyday Indian businesses: a chai stall, a momos stall, a tiffin service, a coaching class, a boutique, or your own idea. Three fictional investors cross-question you on what you actually said (4 or 7 questions, depending on the level), then you haggle over the deal. Playable in Hinglish or English.

## Problem statement
People who run small businesses rarely get to practise explaining their numbers. Most pitch simulators are built around startup founders and English startup vocabulary. A common mistake in a pitch is a simple one: price × quantity does not match the income claimed. PitchAkhada gives a safe, funny place to find that mistake first.

**Who it is for:** students in entrepreneurship classes, first-time sellers, home businesses.
**Possible business model:** free for individuals; paid classroom version for colleges and incubation cells.

## Startup inspiration and funding reference
[Mindmax](https://tech.eu/2026/11/05/memory-magicians-raise-33m-for-mindmax-to-put-human-learning-first-in-the-ai-age/), a conversational AI tutor, announced a £2.5M pre-seed on 5 November 2026. It teaches through live conversation. PitchAkhada applies "learn by talking to an AI" to a different problem, with its own game, rules and code.

## Open-source reference
[MockTankAI](https://github.com/yb175/MockTankAI) is a related pitch simulator with several investor personas. It was studied as a reference only. **No code was copied from it.** Its README states the MIT License.

Libraries used: Next.js, React, supabase-js (MIT); Baloo 2 and Mukta fonts (SIL OFL 1.1).

## What is different here
| | |
|---|---|
| **Jhol Meter** | Every number you say goes into a ledger. Code, not AI, checks the sums and catches you if you change your story. |
| **Hinglish numbers** | Understands "dedh lakh", "30 hazaar", "₹1,00,000" and Hindi script. |
| **Honest AI** | If the AI's line contains a number that is not in the ledger, the line is thrown away. |
| **Listens to you** | The next question grows out of your last answer, and the screen quotes the words that triggered it. |
| **Market check** | Compares your price and sales with a rough usual range for that business, and asks you to explain if you are far above it. Sources are shown on the result screen. |
| **Real haggling** | Offers come from a formula. The AI cannot be talked into giving money. |

## Features
Six businesses, three levels, 60-second timer, voice input, spoken questions, sound effects (generated in the browser, with a mute button), editable ledger, Hinglish and English, ready-made pitches, tap-to-answer buttons, questions that follow from your own answers, trust score per investor, negotiation, score card, improved pitch, friend challenge link, leaderboard.

![Home](docs/home.png)
![Question](docs/sawaal.png)
![Score](docs/result.png)

## What changed after the first user feedback
The first players said they could not understand what to do. So the home screen now explains the game in three steps, the pitch comes pre-written, every question has ready answers to tap, the easy level has 4 questions, and the whole game is available in English.

A later suggestion was that the investors should know what such businesses really earn. `lib/market.ts` now holds estimated ranges for five businesses, taken from news reports and business guides. They are estimates, not official statistics, so the game only speaks up when a number is more than 1.5 times outside the range.

## Technology stack
Next.js (App Router), React, TypeScript, Supabase (PostgreSQL), Google Gemini API (any OpenAI-compatible API works), Sarvam AI text to speech (optional, for the Hindi voice), Web Speech API, Vitest.

## AI implementation details
Prompts and checks are in `lib/brain.ts`. The API call is in `lib/ai.ts` and runs on the server only.

1. **Read:** turns the pitch into ledger fields as JSON, and writes an opening question. It is told never to fix a wrong sum.
2. **Judge:** scores an answer on relevance, detail and logic, reacts in character, and writes the next cross-question from that answer and the history.
3. **Coach:** rewrites the pitch using only the confirmed numbers.

**Which question comes next?** Sums that do not add up are raised by code. In between, the AI follows up on the last answer. An AI question is used only if the investor exists, it is not a repeat, and it contains no invented number. The quoted words are shown only if the player really said them. Without AI, `lib/followups.ts` picks a follow-up from the topic found in the answer.

Player text is passed as data, not instructions. Scores are clamped. If one Gemini model is overloaded or slow, the server tries the next one, for at most 24 seconds in total. If the AI is missing or fails, the game continues with its own rules and shows "Demo mode".

## Installation
```bash
npm install
cp .env.example .env.local   # fill in the keys; the game also runs without them
npm run dev                  # http://localhost:3000
npm test
```
For the shared leaderboard, run `supabase/schema.sql` in the Supabase SQL editor.

**Deploy:** push to GitHub, import the repo in Vercel, add the variables from `.env.example`, deploy.

## Known limits
- Scores are calculated in the browser, so a determined player could fake a leaderboard entry.
- Voice input depends on the browser and works best in Chrome. Chrome may send audio to its own speech service.
- The rate limit is kept in memory per server instance.
- The valuation rules are game rules, not financial advice.

## Future scope
Server-side game sessions, more Indian languages, live two-player battles, a teacher dashboard, and a study of whether players' sums improve by their third game.

## License
MIT
