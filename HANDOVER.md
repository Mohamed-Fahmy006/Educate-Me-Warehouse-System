# Educate Me Foundation — Programs Inventory Management System: Handover Document

**Repository:** `https://github.com/Mohamed-Fahmy006/Educate-Me-Warehouse-System.git`  
**Branch:** `main`  
**Client:** Educate Me Foundation (Building 4, Street 275, Maadi 11742, Cairo, Egypt)  
**Lead Developer:** Mohamed Fahmy  

---

## 1. System Overview & Architecture

The **Programs Inventory Management System** replaces manual spreadsheet/paper tracking with an auditable, role-governed web platform for managing consumable supplies and durable assets across three interconnected regional warehouses:

| Branch Name | Code | City |
| :--- | :--- | :--- |
| **Aswan Warehouse** *(Initial Launch)* | `ASW` | Aswan |
| **Cairo – Maadi Warehouse** | `CAI-MD` | Cairo |
| **Damietta Warehouse** | `DMT` | Damietta |

### Technology Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Design System (60-30-10):** `#101828` Base, `#344861` Surface, `#48F5C4` Accent, `44×44px` touch targets, `prefers-reduced-motion` support, and official Educate Me Foundation branding (`public/educate-me-logo.jpg` + `src/components/BrandMark.tsx`)
- **Validation & State:** Zod (`src/lib/validation/schemas.ts`) + TanStack React Query (`@tanstack/react-query`)
- **Localization:** Full **English (EN / LTR)** and **Arabic (AR / RTL)** toggle across all pages (`src/lib/i18n.ts`)
- **Backend & Security:** Supabase (PostgreSQL, GoTrue Auth, Row Level Security, Private S3-compatible Storage)

---

## 2. Role-Based Access Control (RBAC) & Onboarding

The system enforces a strict **3-tier RBAC model**:

1. **Programs Manager (`manager`)**
   - Cross-branch read-only oversight across `ASW`, `CAI-MD`, and `DMT` via the interactive **Branch Filter**.
   - Reviews and signs off on monthly/quarterly inventory audits (`/audits`).
   - Registers employees, assigns roles (`manager`, `inventory_officer`, `staff`) and branches, and enables/disables accounts (`/team`).
   - Exports operational reports (**Export CSV** and **PDF Brief**).
2. **Warehouse Officer (`inventory_officer`)**
   - Strictly scoped to their assigned `warehouse_id`.
   - Full catalog management (create, edit, quarantine, archive items, upload photos up to 5 MB JPEG/PNG/WebP).
   - Reviews, approves (atomic stock decrement), or rejects loan requests, and conducts physical intake return inspections (`Green` / `Yellow` / `Red` condition tagging).
   - Conducts monthly/quarterly physical inventory audits with automatic escalation (`>2%` consumable variance or any missing durable asset).
3. **Staff Member (`staff`)**
   - Strictly scoped to their assigned `warehouse_id`.
   - Browses available catalog items and safety/handling rules (`/catalog`, `/guidelines`).
   - Submits loan requests with contextual handling warnings (`fragile`, `heavy`, `temperature_sensitive`) and mandatory SOP acknowledgment (`/loans`).

### Employee Registration & Password Setup Flow
- **Manager registers employee:** In **Staff & Roles** (`/team`), the Manager enters the employee's full name, institutional email (`@educateme.org` or `@educateme.com`), assigned role, and assigned branch.
- **Employee sets own password:** On the Sign In screen (`/`), the employee clicks **"First-time employee? Set your password"**, enters their Manager-registered email, confirms their assigned role/branch, and sets their own password.
- **Zero Credential Exposure:** Plaintext passwords are never stored in application tables, logs, or version control. Baseline staging accounts are configured in `src/lib/auth-store.ts` using SHA-256 digests and must be provisioned in Supabase Auth and rotated prior to production go-live.

---

## 3. Application Routes & Modules

| Route | Module | Access |
| :--- | :--- | :--- |
| `/` | Sign In / Password Setup & Executive Overview Dashboard | All Roles |
| `/catalog` | Inventory Catalog (Search, Category Filter, Detail Modal, Add/Quarantine/Archive) | All Roles (Write: Officer) |
| `/loans` | Item Requests & Returns (Request Form, Handling Warnings, Approve/Reject, Return Inspection) | All Roles (Approve/Return: Officer) |
| `/audits` | Stock Audits (Physical Count Sheets, Variance Escalation, Manager Sign-off) | Manager, Officer |
| `/guidelines` | Safety & Handling Rules / SOPs (Global & Branch-specific Policy Cards) | All Roles (Publish: Manager/Officer) |
| `/audit-logs` | Activity History (Immutable Compliance Ledger) | Manager, Officer |
| `/team` | Staff & Roles (Employee Registration, Role & Branch Assignment) | Manager Only |

---

## 4. Database Setup (Supabase)

Run the SQL scripts in `supabase/` in order inside the Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql` — Enumerations, 9 tables, foreign keys, check constraints, and `updated_at` triggers.
2. `supabase/migrations/002_rls_policies.sql` — Row Level Security policies on all tables and the private `item-photos` Storage bucket (5 MB max, JPEG/PNG/WebP).
3. `supabase/migrations/003_audit_triggers_and_rpc.sql` — Immutable `audit_logs` triggers and atomic `approve_loan_request` RPC.
4. `supabase/seed.sql` — Seeds the 3 regional warehouses (`ASW`, `CAI-MD`, `DMT`).

### Environment Variables
Copy `.env.example` to `.env.local` (never commit `.env.local` to Git):
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

---

## 5. Local Development & Verification

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run ESLint and production build verification
npm run lint && npm run build
```

All 7 application routes (`/`, `/catalog`, `/loans`, `/audits`, `/guidelines`, `/audit-logs`, `/team`) compile cleanly with zero ESLint or TypeScript errors.

---

## 6. UI/UX Polish & Operational Enhancements

- **Theme, Elevation & Branch Context:** Unified `60-30-10` surface elevation (`#101828` base, `bg-[#344861]/70` cards, `bg-[#344861]/40` inset wells, `border-white/[0.06]`), `#F1F5F9` / `#CBD5E1` / `#94A3B8` typography hierarchy, semantic amber/coral-red statuses, and a persistent color-coded **Global Branch Pill** (`ASW`, `CAI-MD`, `DMT`, `ALL`) in the top bar and cards (`src/components/BranchPill.tsx`).
- **Icon-Led Action Controls & Motion:** `44×44px` icon action buttons (`.icon-action`) with `aria-label`, tooltip `title`, subtle 160ms hover/press micro-interactions, `.rtl-flip` directional icons in Arabic RTL mode, and `prefers-reduced-motion` support (`src/app/globals.css`).
- **Icon-Led Big-Number Grids:** Implemented on both the **Executive Overview Dashboard (`/`)** KPI strip and the **Sign-In (`/`)** *Our Reach & Impact* showcase alongside `src/components/BrandMark.tsx`, using thin outline Lucide icons (`strokeWidth={1.5}`), `tabular-nums`, comma formatting, and full EN/AR localization.
- **Human-Readable Audit Logs (`/audit-logs`):** Metadata payloads render as clean localized EN/AR summary chips with an expandable **Raw JSON** toggle button per row.
- **Catalog, Loans & Audits Enhancements:** Slim availability progress bars and compact condition/property chips on `/catalog`; a 4-step visual status stepper and tactile Green/Yellow/Red inspection radio cards on `/loans`; live `>2%` consumable and missing durable asset variance highlighting on `/audits`; and actionable empty states across all filtered views.

