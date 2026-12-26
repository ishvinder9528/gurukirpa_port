# GuruKirpa Collection

Read these before touching code, instead of re-reading the whole codebase:

1. `docs/PROGRESS.md`: current status, what is done, what is next
2. `docs/PROJECT_INFO.md`: shop facts, stack, file map, known problems
3. `docs/PLAN.md`: the ecommerce plan, decisions and phases

Open a source file only when you are about to change it or the docs don't answer the question.

## Rules

- At the end of every run that changes something, update `docs/PROGRESS.md`. If files, routes, tables or env vars changed, update `docs/PROJECT_INFO.md` too.
- Don't start a phase in `docs/PLAN.md` until the owner has approved it.
- Everything must run on free plans. Ask before adding anything that needs payment or a card.
- Never invent prices, stock, reviews, addresses or policies. Ask the owner.
- Secrets live in `.env` or the Netlify dashboard only. Never put them in `src/`, these docs or git.
- Each push to `main` probably triggers a production deploy, which uses Netlify credits. Group changes and push only when asked.
