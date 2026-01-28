# Appelidoo - AI App Builder

Build React apps with GPT-5.2: **Spec → Build → Eval → Fix → Repeat**

## Stack
- **Next.js 15** - Frontend + API routes
- **Prisma** - Database ORM
- **PostgreSQL** - Database (Railway)
- **Vercel** - Hosting

## Setup

### 1. Database (Railway)
1. Create a PostgreSQL database on [Railway](https://railway.app)
2. Copy the connection string

### 2. Environment Variables
```bash
cp .env.example .env
```

Add your Railway DATABASE_URL to `.env`

### 3. Database Migration
```bash
npx prisma migrate dev --name init
```

### 4. Run Locally
```bash
npm run dev
```

### 5. Deploy to Vercel
```bash
vercel
```

Add `DATABASE_URL` to Vercel environment variables.

## Usage
1. Enter your OpenAI API key (top right)
2. Create a new project
3. Click "Build with GPT-5.2"
4. Watch the magic: Spec → Build → Eval → Fix → Done!

## Flow
1. **SPEC** - GPT-4o-mini creates 5-6 testable requirements
2. **BUILD** - GPT-5.2 generates complete React code
3. **EVAL** - GPT-4o-mini checks code against requirements
4. **FIX** - GPT-5.2 fixes failing requirements
5. **REPEAT** - Until all pass (max 3 iterations)
