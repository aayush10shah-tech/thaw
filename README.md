# Thaw

**A daily number puzzle where every cube you don't use melts.**

Play: https://aayush10shah-tech.github.io/thaw/

Built for Meltdown Hacks (Dec 10–16, 2026) by Aayush Shah.

## How to play

1. Every day you get a tray of numbered ice cubes and a target.
2. Tap two cubes, then pick **+ − × ÷**. They fuse into one fresh cube.
3. **Every cube you did not touch melts by 1.** A cube that hits 0 becomes a puddle.
4. Make any cube equal the target. **Par** is the fewest moves it can take.

You can also **Wait**: every cube melts by 1. Overshoot, then melt down onto the number.
Order does not matter: − and ÷ always take the bigger number first, and ÷ must come out whole.
Keys: 1–6 pick a cube, `+ - * /` fuse, `W` wait, `U` undo.

## The daily loop

- Everyone gets the same tray on the same day. The puzzle is generated from the date, so there is no server.
- Trays get harder through the week, like a newspaper crossword: Monday is 4 cubes with par 2, the weekend is 5 cubes with par 4.
- Your grade compares your moves with par: Frozen solid (par), Chilled (+1), Slushy (+2 to +3), Puddle (more).
- Streaks, a moves-over-par chart and a countdown to the next tray. A spoiler-free result to copy and share, such as `➕✖️✖️➕`.
- After you finish, the game shows a par line, so you can see a shortest answer.
- A practice tray, which does not count, is there while you wait for tomorrow.

## How it works

- `src/game.ts` holds the rules, a solver and the generator. The solver is a breadth-first search over the multiset of cube values, with melting applied after every move.
- For each date, the generator draws a seeded tray and searches every line up to par moves. It picks a target that needs exactly par moves. On most days it also requires the target to be unreachable in par moves *without* melting, so the melt is part of every answer. In a check of the 140 days from Dec 10, 2026, 135 met this rule.
- Progress, streaks and stats live in your browser's `localStorage`. Nothing is sent anywhere. The page runs under a strict Content-Security-Policy and makes no network requests after it loads.
- Vite + React + TypeScript. The tests (`npm test`) check the rules, that par is the true minimum for three weeks of puzzles, the melt-only rule, and streaks.

## Limits

- The day changes at local midnight, so players in different time zones switch trays at different moments.
- The solver proves par only within the moves it searches. Par is exact, but the shown answer is one shortest line among many.
- The game has no accounts and keeps no history across devices.

## Run it

```
npm install
npm run dev
npm test
```

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The game itself uses no AI. The demo narration is synthesized with Kokoro, a local text-to-speech model.

Reused from Aayush's earlier projects: the GitHub Pages workflow, the TypeScript config and the MIT LICENSE. All game code, rules, puzzles and art were made during the hackathon. Fonts: Atkinson Hyperlegible and Permanent Marker (SIL Open Font License), self-hosted.

## License

MIT
