# Devpost fields for Thaw (Meltdown Hacks)

Title: Thaw
Tagline: A daily number puzzle where every cube you don't use melts by 1. Fuse ice cubes with + − × ÷ to hit the target in par.
Built with: react, typescript, vite, css, vitest, github-pages
Links: https://aayush10shah-tech.github.io/thaw/ , https://github.com/aayush10shah-tech/thaw
Video: (YouTube link)

---

## Try it (about 2 minutes)
1. Open **https://aayush10shah-tech.github.io/thaw/** on a phone or computer. There is no sign-up or install.
2. Read the three rules on the first card, then tap **Start thawing**.
3. Tap two cubes, then pick **+ − × ÷**. They fuse into one fresh cube. Every other cube melts by 1.
4. Make any cube equal the target. Try to do it in **par**, the fewest moves possible.
5. Stuck? Use **Undo**, **Start over**, or **Show answer**. When you finish, copy your spoiler-free result, or press **Practice while you wait** for an extra tray.

Keyboard: 1–6 pick a cube, `+ - * /` fuse, `W` wait, `U` undo.

## Inspiration
Most daily number games are about finding the right sum. I wanted the numbers to change under you. Ice felt right for that: it is solid when you pick it up and wet when you leave it on the counter. In Thaw, a move is like opening the freezer door. Whatever you don't use starts to melt.

## What it does
Every day there is a new tray of numbered ice cubes and a target.
- **Fuse:** tap two cubes and pick + − × ÷. They become one fresh cube.
- **Melt:** every cube you did not touch loses 1. A cube that reaches 0 becomes a puddle.
- **Wait:** skip a fuse and let every cube melt by 1.
- **Win:** make any cube equal the target. Par is the fewest moves it can take.

The melt is the puzzle. You can overshoot and then melt down onto the number. You can let a 14 melt into the 13 you need. And a 1 you leave alone will vanish.

**The daily loop**
- Everyone gets the same tray each day, generated from the date.
- Difficulty rises through the week, like a newspaper crossword. Monday has 4 cubes with par 2. The weekend has 5 cubes with par 4.
- Grades: Frozen solid (par), Chilled (+1), Slushy (+2 to +3), Puddle (more).
- Streaks, a moves-over-par chart and a countdown to the next tray.
- A spoiler-free result to share, such as `Thaw #3 · Sat · 4/4 🧊 ➕✖️✖️➕`.
- After you finish, Thaw shows a par line: one shortest answer.

## How I built it
- **Rules, solver and generator** (`src/game.ts`). The solver is a breadth-first search over the multiset of cube values, with melting applied after every move. For each date, a seeded generator draws a tray and searches every line up to par moves. It then picks a target that needs exactly par moves. It also prefers targets that cannot be reached in par moves without melting, so the melt is part of every answer. In a check of 140 days, par was exact every day and 135 days needed the melt.
- **The tray** is React + TypeScript with plain CSS. While you choose a sign, each untouched cube shows a small "→ next value" tag. Wells fill with meltwater as the game goes on, and a cube about to vanish turns red.
- **No server.** Progress, streaks and stats stay in the browser's localStorage. The page runs under a strict Content-Security-Policy and makes no network requests after it loads. It is hosted on GitHub Pages.
- **Tests** (vitest) check the rules, that par is the true minimum for three weeks of puzzles, the melt-only rule, and streak logic.

## Challenges
Picking good targets. My first version made targets over 100 that only made sense to a computer, and Sunday trays took more than a second to generate. I capped targets at 99, limited the search, and rebalanced the week. Now the slowest day takes under 0.2 seconds in the browser.

## Accomplishments
Every daily puzzle has a proven par. On most days, the shortest answer needs a cube to melt into the right number. That makes melting the core idea, not a decoration.

## What I learned
The search depth needed to prove par grows very quickly with tray size. Also, small interface hints, like showing what each cube will melt to, make a new rule easy to understand.

## What's next
An archive of past trays, a hard mode with no Wait, and colour-blind-safe themes.

## AI statement
This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The game itself uses no AI. The demo narration was synthesized locally with Kokoro text-to-speech. Reused from earlier projects: the GitHub Pages workflow, the TypeScript config and the MIT LICENSE. Fonts: Atkinson Hyperlegible and Permanent Marker (SIL OFL).
