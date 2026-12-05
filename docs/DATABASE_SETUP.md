# Mirevanta AI — Database & Supabase Setup Guide

Mirevanta AI uses **Supabase PostgreSQL**, **Supabase Auth**, and **Supabase Storage** in production, and includes an automatic **Local Development Mode** (`.mirevanta-data/`) so every workflow runs end-to-end before you even connect Supabase.

## 1. Create a Supabase Project

1. Sign in to [https://supabase.com](https://supabase.com) and create a new project.
2. Wait for the database to finish provisioning.

## 2. Run the SQL Schema

1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy the entire contents of `supabase/schema.sql`.
3. Paste into a new query and click **Run**.

This creates:
- Tables: `profiles`, `lost_items`, `found_items`, `claims`, `notifications`, `safe_inquiries`
- Triggers: automatic `updated_at` timestamps & automatic `profiles` creation on signup
- Row Level Security (RLS) policies protecting private verification answers and user profiles
- Storage bucket `item-images` (5 MB limit, JPEG/PNG/WebP/GIF)

## 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase keys from **Project Settings → API**:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, or `GEMINI_API_KEY` with a `NEXT_PUBLIC_` prefix.

## 4. Configure Auth Redirect URLs

In **Authentication → URL Configuration**:
- Set **Site URL** to `http://localhost:3000` (or your Vercel URL in production)
- Add Redirect URLs:
  - `http://localhost:3000/reset-password`
  - `https://your-vercel-domain.vercel.app/reset-password`

## 5. Promote Your First Admin

Either:
- Set `ADMIN_BOOTSTRAP_EMAIL=admin@yourcollege.edu` in `.env.local` before signing up, **or**
- Run this SQL in Supabase SQL Editor after creating your account:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@college.edu';
```
