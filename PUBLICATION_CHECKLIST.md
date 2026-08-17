# ZeninFlow — Pre-Launch Publication Checklist

This checklist audits the readiness of the ZeninFlow multi-user release, clearly separating items handled automatically by the codebase from tasks that require owner configuration.

---

## 🟢 Codebase & Architecture (Completed Automatically)

- [x] **Strict PostgreSQL Row Level Security (RLS)**: Policies implemented for `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on all 8 tables guaranteeing `auth.uid() = user_id`.
- [x] **Multi-User Authentication**: Registration, Login, Session Persistence, Forgot Password, and Reset Password flows.
- [x] **Route Protection**: Unauthenticated access guarded with automatic redirection and session resolution loading screen.
- [x] **Zero-Data New User Workspace**: Newly registered accounts start fresh (0 tasks, 0 habits, 0 goals, 0 blocks, 0 focus history).
- [x] **Personalized Onboarding**: Creates only the specific habits and goal chosen by the user, with support for skipping and restarting setup.
- [x] **Zustand Remote Sync**: Tasks, Habits, Goals, Planner blocks, and Focus sessions synchronized with Supabase.
- [x] **Accurate Streak Calculation**: Derives streaks from chronological completion history respecting custom target days.
- [x] **Goal Auto-Completion**: Goal automatically switches to `completed` when all milestones are done, and returns to `active` if reopened.
- [x] **15-Min Planner Snapping & Cursor Anchoring**: Smooth grab-anchored time block movement across days and duration resizing.
- [x] **Persistent Focus Timer**: Timestamp-based countdown unaffected by page navigation or tab switching.
- [x] **Account Management**: Change password, sign out, authenticated JSON backup/restore, opt-in demo data, and account deletion.
- [x] **Dual Themes**: Complete light and dark themes synchronized with system preferences.
- [x] **Error Boundary & 404 Page**: Global exception catcher and route not found page.
- [x] **PWA Metadata**: `manifest.webmanifest`, `robots.txt`, and SVG favicon.
- [x] **Production Bundle**: `npm run build` compiles with 0 TypeScript/bundler errors.

---

## 🟡 Deployer / Owner Configuration (Required Before Public Launch)

- [ ] **Provision Supabase Project**: Create your live project at [supabase.com](https://supabase.com).
- [ ] **Run Initial Migration**: Execute `supabase/migrations/20260815_initial_schema.sql` in the Supabase SQL editor.
- [ ] **Configure Environment Variables**: Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting dashboard (e.g. Vercel / Netlify).
- [ ] **Configure Production Authentication URLs**: Add your production domain in Supabase Auth → URL Configuration.
- [ ] **Configure SMTP Email Delivery**: Set up a custom email provider (Resend, SendGrid, Postmark) in Supabase for production verification and password reset emails.
- [ ] **Update Legal Placeholders**: Replace `[COMPANY_NAME]`, `[CONTACT_EMAIL]`, and `[GOVERNING_LAW]` in `src/pages/legal/PrivacyPolicy.tsx`, `TermsOfService.tsx`, and `Support.tsx`.
- [ ] **Custom Domain & SSL**: Attach custom domain (e.g., `zeninflow.app`) with SSL certificates.

---

## 🧪 Mandatory Pre-Launch Verification Matrix

| Area | Test Scenario | Verified |
|---|---|:---:|
| **Auth** | User registration, login, logout, password reset | ✅ |
| **Data Isolation** | Account A and Account B data separation | ✅ |
| **Onboarding** | First-time setup creates only chosen habits/goals | ✅ |
| **Planner** | 15-minute time snapping and column relocation | ✅ |
| **Focus** | Timer persists across routes and logs history | ✅ |
| **Settings** | Export JSON snapshot and import validation | ✅ |
| **Theme** | Light / Dark / System mode switching and refresh | ✅ |
| **Responsive** | Mobile (390px), Tablet (768px), and Desktop (1440px) | ✅ |
