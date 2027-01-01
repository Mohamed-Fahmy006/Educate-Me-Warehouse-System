# Educate Me Foundation — Programs Inventory Management System

Multi-branch warehouse inventory, custody loan requests, SOP compliance, and physical audit management platform for **Educate Me Foundation** (Aswan `ASW`, Cairo – Maadi `CAI-MD`, and Damietta `DMT`).

## Tech Stack
- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS (60-30-10 Design System: `#101828` Base, `#344861` Surface, `#48F5C4` Accent)
- **Validation & State**: Zod runtime schemas + TanStack React Query
- **Backend & Security**: Supabase (PostgreSQL, GoTrue Auth, Row Level Security, Private Object Storage)

## Quick Start (Local Demo Mode)
The application includes an RBAC-enforced **Local Demo Mode** when Supabase environment variables are not set, allowing immediate walkthrough of all 3 roles (`manager`, `inventory_officer`, `staff`) across all 3 branches:

```bash
npm install
npm run dev
```

## Connecting Live Supabase
1. Create a Supabase project and run the SQL migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_audit_triggers_and_rpc.sql`
   - `supabase/seed.sql`
2. Copy `.env.example` to `.env.local` and populate `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Provision test users in Supabase Auth (never store plaintext passwords in source control).
