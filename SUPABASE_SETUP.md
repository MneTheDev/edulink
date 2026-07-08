# EduLink Eswatini — Full Stack Setup Guide

## Project Structure

```
edulink-eswatini/
├── supabase/                          ← Supabase backend
│   ├── config.toml                    ← Project config
│   ├── seed.sql                       ← Sample schools & capacities
│   ├── migrations/
│   │   └── 000_init.sql              ← Full schema + RLS + triggers
│   └── functions/
│       ├── _shared/
│       │   ├── auth.ts               ← Shared auth helper (requireAuth, jsonOk, etc.)
│       │   └── cors.ts               ← CORS headers
│       ├── auth-onboarding/          ← POST: create profile + student/parent row
│       ├── applications-submit/      ← POST: submit application with ranked schools
│       ├── applications-review-status/ ← POST: school/gov admin status transitions
│       ├── interviews-schedule/      ← POST: schedule or reschedule interview
│       ├── documents-register/       ← POST: register uploaded file in documents table
│       ├── notifications-send/       ← POST: send notification (admin only)
│       └── audit-log/                ← POST: write custom audit log entry
├── src/
│   ├── lib/
│   │   └── supabase.ts               ← Supabase client singleton
│   ├── types/
│   │   ├── database.types.ts         ← Full TypeScript DB types
│   │   └── edge.types.ts             ← Edge function payload types
│   ├── services/
│   │   ├── edge.ts                   ← Generic invokeEdgeFn wrapper
│   │   ├── auth.ts                   ← signUp, signIn, signOut, getProfile
│   │   ├── applications.ts           ← submit, review, load applications
│   │   ├── documents.ts              ← upload to storage + register
│   │   ├── interviews.ts             ← schedule, load interviews
│   │   ├── notifications.ts          ← send, load, mark read
│   │   └── schools.ts                ← load schools + regions
│   ├── hooks/
│   │   ├── useSession.ts             ← Real Supabase auth state + role
│   │   └── useNotifications.ts       ← Realtime notifications with unread count
│   └── routes/                       ← Existing TanStack Router pages
└── .env.example                      ← Copy to .env.local
```

---

## 1. Supabase Project Setup

### 1a. Create a project
Go to [supabase.com](https://supabase.com) → New Project → choose a region close to Eswatini (choose **South Africa** / `af-south-1` if available, otherwise `eu-west-2`).

### 1b. Install Supabase CLI
```bash
npm install -g supabase
# or
brew install supabase/tap/supabase
```

### 1c. Link your project
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

---

## 2. Apply the Database Migration

```bash
# Apply schema, RLS policies, triggers, and seed regions + academic year
supabase db reset

# Or push to remote only
supabase db push
```

This runs `supabase/migrations/000_init.sql` which creates:
- All tables (profiles, students, parents, schools, applications, etc.)
- All ENUM types
- Row Level Security policies
- `updated_at` triggers
- Seat count trigger
- Reference data (4 regions + 2025 academic year)

---

## 3. Deploy Edge Functions

### Set secrets first (required by all functions)
```bash
supabase secrets set SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```
> **Never** put the service role key in the frontend or `.env` files.

### Deploy all functions
```bash
supabase functions deploy
```

### Deploy a single function
```bash
supabase functions deploy auth-onboarding
supabase functions deploy applications-submit
supabase functions deploy applications-review-status
supabase functions deploy interviews-schedule
supabase functions deploy documents-register
supabase functions deploy notifications-send
supabase functions deploy audit-log
```

---

## 4. Frontend Setup

```bash
# Copy env file
cp .env.example .env.local

# Fill in your values from Supabase → Settings → API
# VITE_SUPABASE_URL=https://xyz.supabase.co
# VITE_SUPABASE_ANON_KEY=eyJhb...

# Install dependencies (adds @supabase/supabase-js)
npm install
# or
bun install

# Start dev server
npm run dev
```

---

## 5. How Frontend Connects to Backend

| Layer | What it does |
|---|---|
| `src/lib/supabase.ts` | Singleton Supabase client with typed `Database` generic |
| `src/services/auth.ts` | `signUp` → calls `auth.signUp` then `auth-onboarding` edge fn |
| `src/services/applications.ts` | `submitApplication` → calls `applications-submit` edge fn; `loadMyApplication` → direct DB query with RLS |
| `src/services/documents.ts` | `uploadDocument` → uploads to Storage then calls `documents-register` edge fn |
| `src/services/interviews.ts` | `scheduleInterview` → calls `interviews-schedule` edge fn |
| `src/services/notifications.ts` | `sendNotification` → edge fn; `loadMyNotifications` → direct DB with RLS |
| `src/hooks/useSession.ts` | Listens to `supabase.auth.onAuthStateChange`, fetches role from profiles |
| `src/hooks/useNotifications.ts` | Loads notifications + subscribes to realtime INSERT events |

### Authentication flow
1. User calls `signIn(email, password)` from `services/auth.ts`
2. Supabase returns a JWT access token stored in localStorage
3. Every Edge Function call includes `Authorization: Bearer <token>`
4. Edge Functions call `admin.auth.getUser(token)` to verify and get `userId`
5. Direct DB queries use the anon key — RLS policies filter rows by `auth.uid()`

---

## 6. Wiring to Existing Frontend

Replace the mock `useAuth` calls gradually:

```typescript
// OLD (mock) — src/lib/auth.tsx
const { user, login, logout } = useAuth();

// NEW (real) — src/hooks/useSession.ts
const { session, user, role, userId, loading } = useSession();
```

Replace `saveApplication` / `loadApplication` localStorage calls:

```typescript
// OLD
saveApplication(app);
const draft = loadApplication();

// NEW
await saveStudentDetails({ first_name, last_name, ... });
const myApp = await loadMyApplication();
```

---

## 7. Regenerate Types After Schema Changes

```bash
npm run supabase:types
# equivalent to:
supabase gen types typescript --linked > src/types/database.types.ts
```

---

## 8. Local Development with Supabase

```bash
# Start local Supabase stack (Docker required)
supabase start

# Runs on:
# API:     http://127.0.0.1:54321
# Studio:  http://127.0.0.1:54323
# DB:      postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

Update `.env.local` for local dev:
```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<from supabase status output>
```
