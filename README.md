# Mirevanta AI

**Lost Moments. Found Connections.**

An intelligent AI-powered Lost & Found platform that helps people recover misplaced belongings through smart matching, seamless reporting, and verified claims.

---

## Key Features

- **AI Smart Matching Engine (`src/lib/matching/engine.ts`)**
  - Evaluates item name, category, description, color families, campus location, and date proximity.
  - Supports server-side **OpenAI** (`OPENAI_API_KEY`) or **Gemini** (`GEMINI_API_KEY`) semantic ranking, with a transparent **Rule-Based Attribute Matching** fallback when external AI keys are not configured.
  - Clearly labels the matching method and shows exact reasons on every match card.
- **3-Step Lost Item Reporting & Quick Found Reporting**
  - Guided 3-step lost item flow (Item Information → Location & Date → Image Upload & Submit) with validation, progress indicator, and drag-and-drop image upload.
  - Dedicated Found Item form that protects reporter contact details and automatically notifies matching lost-item owners.
- **Explore Items & Item Details**
  - Live search bar with quick search suggestions, Lost/Found filter, category filter, location filter, date range filter, and sort order.
  - Detailed item view with potential AI matches, Safe Contact Relay, and private Claim Verification modal.
- **Privacy-First Claim Verification**
  - Claimants answer ownership verification questions stored privately so only the item reporter and administrators can review them.
  - Approving a claim automatically marks the item as `recovered` and notifies both parties.
- **User & Admin Dashboards**
  - Responsive sidebar User Dashboard with Overview stats, My Lost Items, My Found Items, AI Suggested Matches, My Claims, Notifications, and Profile Settings.
  - Role-protected Admin Dashboard to inspect reports, review claims, mark items recovered, remove inappropriate reports, and manage user roles.
- **Dual-Mode Storage (Supabase + Automatic Local Dev Mode)**
  - Runs out of the box in **Local Development Mode** (`.mirevanta-data/`) when Supabase credentials are absent, and connects seamlessly to **Supabase PostgreSQL, Auth, and Storage** in production.

---

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide React
- **Backend:** Next.js Route Handlers, Zod validation
- **Database & Auth:** Supabase PostgreSQL (with Row Level Security), Supabase Auth, Supabase Storage (`item-images` bucket) + Local Development Mode fallback
- **AI Matching:** Server-side OpenAI / Gemini API integration with deterministic rule-based attribute matching fallback
- **Deployment:** Vercel

---

## Project Structure

```text
mirevanta-ai/
├── docs/
│   └── DATABASE_SETUP.md        # Step-by-step Supabase setup guide
├── supabase/
│   └── schema.sql               # PostgreSQL tables, triggers, RLS policies & storage bucket
├── src/
│   ├── app/
│   │   ├── api/                 # Auth, items, matches, claims, inquiries, notifications, upload, admin
│   │   ├── admin/               # Admin-only dashboard
│   │   ├── dashboard/           # Responsive user dashboard
│   │   ├── explore/             # Search & filter discovery page
│   │   ├── forgot-password/     # Password recovery
│   │   ├── items/[type]/[id]/   # Item details, matches, safe contact & claim flow
│   │   ├── login/               # Sign in
│   │   ├── report/lost/         # 3-step lost item wizard
│   │   ├── report/found/        # Found item form
│   │   ├── reset-password/      # Password reset
│   │   └── signup/              # Account registration
│   ├── components/              # Reusable UI, layout, item, match & modal components
│   ├── lib/
│   │   ├── auth/                # Session management (Supabase + signed local cookies)
│   │   ├── db/                  # Unified repository + local persistent store
│   │   ├── matching/            # AI + rule-based matching engine
│   │   ├── supabase/            # Browser, server & admin Supabase clients
│   │   ├── utils.ts             # Formatting & domain helpers
│   │   └── validation.ts        # Zod schemas
│   └── types/                   # Shared TypeScript interfaces
├── .env.example                 # Environment variable template
└── package.json
```

---

## Local Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` (optional for Local Dev Mode, required for Supabase):**
   ```bash
   cp .env.example .env.local
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note on Local Development Mode:** If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are left blank, Mirevanta AI automatically persists users, reports, claims, notifications, and uploaded images under `.mirevanta-data/`. The first account created in Local Development Mode (or any account matching `ADMIN_BOOTSTRAP_EMAIL`) receives Administrator privileges so you can test both User and Admin workflows immediately.

---

## Connecting Supabase

Follow [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md):
1. Create a Supabase project and run `supabase/schema.sql` in the **SQL Editor**.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.
3. Configure Auth redirect URLs (`/reset-password`).

---

## Deploying to Vercel

1. Push this repository to GitHub (`mirevanta-ai`).
2. Import the repository in [Vercel](https://vercel.com).
3. Add the environment variables from `.env.example` (including your Supabase keys and optional `OPENAI_API_KEY` or `GEMINI_API_KEY`).
4. Deploy!
