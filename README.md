# Appelidoo

Build React apps with GPT-5.2: **Spec → Build → Eval → Fix → Repeat**

## Quick Start (2 commands)

```bash
npm run setup   # Creates SQLite database
npm run dev     # Start at http://localhost:3000
```

That's it. No database setup, no environment variables, no config.

## Deploy to Vercel

```bash
npm run deploy
```

For production, add `DATABASE_URL` to Vercel env vars pointing to Turso/PlanetScale/Neon.

## How it works

1. Enter your OpenAI API key
2. Create a project with a description
3. Click "Build with GPT-5.2"
4. Watch: **SPEC → BUILD → EVAL → FIX → DONE**
