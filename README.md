# DevLog

DevLog is a task tracker for engineering teams with in-product AI agents for task decomposition and daily prioritization. It is a pnpm workspace with a Next.js web app, an Express API and a shared contract package.

## Setup

Requirements: Node 24 or later and pnpm 11 (`npm i -g pnpm@11`). The project is a pnpm workspaces monorepo, so `npm install` hands the install over to pnpm.

1. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

2. Open `.env` and fill `OPENAI_API_KEY`. This key is required: the API will not start without it.

3. Install dependencies:

   ```bash
   npm install
   ```

4. Check that every package type-checks:

   ```bash
   npm run typecheck
   ```

5. Optional: `npm run db:seed` fills an empty database with demo data (it does nothing if the database already has data).
