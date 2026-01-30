# VPS Monitor

A full-stack VPS monitoring solution with real-time dashboard.

## Features
- **User System**: Secure registration and login.
- **VPS Management**: Add multiple servers with one-click install scripts.
- **Real-time Monitoring**: CPU, RAM, Disk, Network stats via Socket.io.
- **Expressive UI**: Material Design 3 with Dark Mode.

## Tech Stack
- **Frontend**: React, Vite, MUI v5, Zustand.
- **Backend**: Node.js, Express, Socket.io, Prisma.
- **Database**: Supabase Postgres.

## Development

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Setup Database**
   ```bash
   cd apps/api
   # copy env and fill DATABASE_URL, JWT_SECRET
   cp .env.example .env
   npx prisma generate
   ```

3. **Run Locally**
   - Backend: `cd apps/api && npm run dev`
   - Frontend: `cd apps/web && npm run dev`

## Deployment (Zeabur)

1. In Supabase, get your Postgres connection string from **Project Settings → Database → Connection string**.
2. In Zeabur, create two services from this repository:
   - API service: set `ZBPACK_APP_DIR=apps/api`
   - Web service: set `ZBPACK_APP_DIR=apps/web`
3. Configure Environment Variables for the API service:
   - `DATABASE_URL`: Supabase Postgres connection string
   - `JWT_SECRET`: a secure random string
4. Configure Environment Variables for the Web service:
   - `VITE_API_URL`: API base url with `/api` (e.g., `https://<api-domain>/api`)

## License
MIT
