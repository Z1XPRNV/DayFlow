# ZeninFlow — Production Deployment Guide

This guide provides end-to-end instructions for deploying ZeninFlow with Supabase to production on platforms such as Vercel, Netlify, Cloudflare Pages, or AWS Amplify.

---

## 1. Create and Configure Supabase Project

1. Log in to [Supabase](https://supabase.com) and click **New Project**.
2. Set a Project Name (e.g. `zeninflow-production`) and secure Database Password.
3. Choose the region closest to your primary user base.
4. Once provisioned, navigate to **Project Settings → API**:
   - Copy **Project URL** (`https://<project-id>.supabase.co`).
   - Copy **Project API Key** (`anon` / `public`).

---

## 2. Apply Database Schema & Migrations

1. In your Supabase Dashboard, open **SQL Editor** from the left sidebar.
2. Click **New Query**.
3. Copy the entire contents of [`supabase/migrations/20260815_initial_schema.sql`](./supabase/migrations/20260815_initial_schema.sql).
4. Paste into the SQL editor and click **Run**.
5. Verify in **Table Editor** that the 8 application tables (`profiles`, `tasks`, `habits`, `habit_completions`, `goals`, `goal_milestones`, `planner_blocks`, `focus_sessions`) are created and marked with **RLS Enabled**.

---

## 3. Configure Supabase Authentication

1. Go to **Authentication → URL Configuration**.
2. Set **Site URL** to your production domain (e.g. `https://app.zeninflow.com` or `https://zeninflow.vercel.app`).
3. Under **Redirect URLs**, add:
   - `https://app.zeninflow.com/**`
   - `http://localhost:5173/**` (for local development)
4. (Optional) In **Authentication → Providers → Email**:
   - Configure your custom SMTP server (Resend, SendGrid, Postmark) for production email delivery.

---

## 4. Deploy Frontend Application

### Deploying on Vercel (Recommended):
1. Import your ZeninFlow GitHub repository into Vercel.
2. Framework Preset: **Vite**.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Configure Environment Variables in Project Settings:
   ```env
   VITE_SUPABASE_URL=https://<your-project-id>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
   ```
6. Click **Deploy**.

### SPA Direct Routing (Redirects Configuration):
For hosting providers that require SPA rewrite rules (e.g., Netlify or Vercel), ensure all route requests redirect to `index.html`.
- Vercel handles this automatically with Vite preset.
- For Netlify, a `_redirects` file with `/* /index.html 200` can be placed in `/public`.

---

## 5. Post-Deployment Verification Checklist

1. **Sign Up**: Create an account on the production URL.
2. **Onboarding**: Verify the setup wizard appears and creates only the selected habits.
3. **Data Creation**: Create a task, log a habit, create a goal milestone, and run a 25-minute focus session.
4. **Data Isolation Test**:
   - Open an incognito browser window.
   - Register a second test account (`user_b@example.com`).
   - Verify Account B starts completely empty with zero data from Account A.
5. **Theme & Settings**: Verify theme persists on refresh and JSON export works properly.
