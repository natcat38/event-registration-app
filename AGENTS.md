# AGENTS.md

- No root `package.json`: run npm commands inside `backend/` or `frontend/`.
- Keep `backend/config/database.cjs` and `backend/src/config.ts` in step.
- Validate with zod at the route boundary only. Writes that can race run in one `FOR UPDATE` transaction (docs/adr/0004).
- Status codes: 421 schema, 400 stored or external data, 500 unexpected (docs/adr/0002).
- Store UTC, decide in Singapore time (docs/adr/0003).
- Never log an email address.
- Comments are one line and point at an ADR when the reason is not obvious.
- One logical change per commit.
