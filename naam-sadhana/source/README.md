# Naam Sadhana

Daily devotional practice: any naam or mantra, digital mala, daily sankalp, history and streaks. Guest practice works without an external service; email one-time-code sign-in and cross-device history require a configured Supabase project. No personal information is shared with other users.

## Host on GitHub Pages
1. Create a GitHub repository named `naam-sadhana` on your account. A public repository allows GitHub Pages on the free plan.
2. Commit these files (including `.github/workflows/pages.yml`) on the main branch.
3. Open repository **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. The included workflow builds and publishes to the GitHub Pages address under your account. No purchased domain is needed.
5. Use the Actions tab to confirm deployment.

## Enable real email OTP and cloud sync
1. Create a Supabase project; select the free plan if suitable for your traffic.
2. Run `supabase/schema.sql` in the project's SQL Editor. It enables per-user row-level security and idempotent event sync. Run `supabase/profile.sql` once as well to enable private, cloud-synced display names and profile photos.
3. In `public/config.js`, enter the Supabase project URL and **publishable/anon key** (these are public values, not secret credentials).
4. In Supabase Auth, enable email passwordless sign-in and configure a custom email sender (SMTP or Send Email hook). Supabase's built-in sender is only for restricted test use. Confirm the sender account and free quotas with your provider. Set the magic link email template to contain `{{ .Token }}` so visitors receive a numeric OTP, not just a link.
5. Configure Site URL and allowed redirects to your GitHub Pages URL.
6. Commit and redeploy. Before public use, test sending and verifying a code with two unrelated email addresses and check that each account sees only its own history; test logout and returning the next day.
7. Do NOT put a service-role key, database password, SMTP credential, access token, or other secret into GitHub or the app.

## Local development
```sh
npm install
npm run dev
```
```sh
npm run build
npm run preview
```
