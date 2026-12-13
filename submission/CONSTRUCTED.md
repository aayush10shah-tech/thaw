Title: Thaw
Tagline: A daily arithmetic puzzle: fuse numbered ice cubes with + − × ÷ to hit a target while every cube you don't use melts by 1, so you plan ahead instead of guessing.
Built with: react, typescript, vite, css, vitest, github-pages
Links: https://aayush10shah-tech.github.io/thaw/ , https://github.com/aayush10shah-tech/thaw
Video: https://youtu.be/tEkrwNQvVbI
---
**Suggested tracks:** App/Software Development · Explain and Explore · Support and Empower

## The educational problem

Most arithmetic practice is about producing the right answer fast: worksheets, timed flashcards, speed drills. That builds recall, but it trains very little of what makes someone good with numbers. Good number sense means estimating, using inverse operations (overshoot, then come back down) and planning several steps ahead. Speed drills also punish the students who are already anxious about math.

Target-number puzzles ("use these numbers to make 24") do exercise number sense. But the numbers sit still, so many students fall back on trying combinations until one works.

## Inspiration

I wanted a puzzle where the numbers change under you, so trial and error stops working and planning starts paying off. Ice felt right: it is solid when you pick it up and starts melting the moment you leave it on the counter.

## The solution

Thaw is a free daily puzzle. Everyone gets the same tray of numbered ice cubes and a target.

- **Fuse:** tap two cubes and pick + − × ÷. They become one fresh cube.
- **Melt:** every cube you did not touch loses 1. A cube that reaches 0 becomes a puddle.
- **Wait:** skip a move and let every cube melt by 1.
- **Win:** make any cube equal the target. Par is the fewest moves possible.

The melt rule is what makes it a reasoning task. You can overshoot and then melt down onto the number, or let a 14 melt into the 13 you need. A 1 you ignore will vanish. You have to hold several future states in your head, which is the planning that speed drills skip.

Learning-friendly design choices:

- **No timer.** You are graded on moves, not seconds (Frozen solid at par, Chilled at +1, Slushy at +2 or +3).
- **The next state is visible.** While you choose a sign, each untouched cube shows a "→ next value" tag. You can see the consequence of a move before you make it.
- **Unlimited Undo, Start over and Show answer,** so being stuck never ends the session. After you finish, it shows one shortest solution, so you can compare your reasoning with an optimal line.
- **Gentle difficulty.** It starts easy and builds through the week, like a newspaper crossword: Monday has 4 cubes and par 2, and the weekend has 5 cubes and par 4.
- **No account and no data collection.** Streaks and a moves-over-par chart stay on the device.

## How I made it

- **Rules, solver and generator.** A breadth-first search over the cube values, with melting applied after every move. For each date, a seeded generator draws a tray and searches every line up to par. It picks a target that needs exactly par moves, and prefers targets that cannot be reached in par moves *without* melting.
- **Front end.** React and TypeScript with plain CSS, in Atkinson Hyperlegible (a font designed for readability). There is no server: it is hosted on GitHub Pages under a strict Content-Security-Policy.

## Evaluation

What I have measured:

- **8 automated tests pass.** They cover the rules, that par is the true minimum for three weeks of puzzles, the melt-only rule and the streak logic.
- **Puzzle quality.** In a check of the 140 daily trays from Dec 10, 2026, par was exact every day. On 135 of the 140 days, the shortest answer *required* melting, so the planning rule is part of nearly every solution.
- **Speed.** My first version made targets over 100 and took more than a second to generate Sunday trays. After capping targets at 99 and limiting the search, the slowest day generates in under 0.2 seconds in the browser.

What I have **not** measured: learning. Thaw has not been tested with students, and I make no claim that it improves math scores.

**Planned learning evaluation.** With a middle-school math teacher, run two weeks of daily Thaw as a 5-minute warm-up in one class and the usual warm-up in another. Before and after, give both classes a short check: mental arithmetic, plus multi-step "reach this number" problems scored on correctness and number of steps, and a one-question math-anxiety rating. Thaw's own moves-over-par chart gives a second, in-app measure of whether planning improves, with no accounts needed.

## Challenges

- **Good targets.** Early targets only made sense to a computer. Capping them and rebalancing the week made the puzzles human-sized.
- **Teaching a new rule fast.** The "→ next value" tags did more than any amount of instructions text.

## Future plans

- A classroom mode: one tray per class period, with a no-names projector view of how many moves the class used.
- A hard mode with no Wait, an archive of past trays, and colour-blind-safe themes.
- The two-week warm-up study described above.

## Links

- Live: https://aayush10shah-tech.github.io/thaw/
- Code: https://github.com/aayush10shah-tech/thaw
- Video: https://youtu.be/tEkrwNQvVbI

**Also entered in Meltdown Hacks (Devpost, December 2026).** ConstructEd welcomes projects made before the submission period. Thaw was built in December 2026.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The game itself uses no AI. The demo narration was synthesized locally with Kokoro text-to-speech.
