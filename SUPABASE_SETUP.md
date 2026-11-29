# Connect Supabase to Citizens Bank

The page uses Supabase Auth for sign-up/login and saves per-user prototype data in `public.citizens_profiles`. The browser integration is in `supabase-config.js` and `supabase-auth.js`.

## 1. Check the project credentials

The workspace already has a Supabase Project URL and publishable key in `supabase-config.js`. If they belong to the project you want to use, leave them as-is. Otherwise, in Supabase open **Project Settings → API** and replace the `url` and `anonKey` values with that project's **Project URL** and **publishable key** (legacy anon key also works).

The publishable/anon key is intended for browser code. Never use a `service_role` or secret key here, and keep your database password private.

## 2. Create the profile table and security policies

In the Supabase dashboard, open **SQL Editor → New query**, paste the entire contents of `supabase-setup.sql`, and run it. It creates `public.citizens_profiles`, enables row-level security, and restricts each signed-in user to their own profile.

## 3. Enable email sign-in and configure redirects

In **Authentication → Providers**, enable **Email**. In **Authentication → URL Configuration**:

- Add `http://localhost:8000/**` to **Redirect URLs** for local testing.
- Add your deployed HTTPS app URL to **Redirect URLs** before deploying.
- Set **Site URL** to your deployed URL when available; while testing locally, it can be `http://localhost:8000`.
- Choose whether email confirmation is required.

## 4. Run the app from a local web server

Do not open `index.html` as a `file://` URL. From PowerShell, in the project folder, run:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser. If Python is unavailable, use another local static web server; the app must run on `http://localhost` or HTTPS.

## 5. Test sign-up and sign-in

Create an account using a test email and a password of at least 6 characters. If email confirmation is enabled, confirm it from the email before signing in. After sign-in, check **Supabase → Table Editor → citizens_profiles** to confirm a profile row was created. Sign out and sign in again to test session restoration.

## Security note

This is a banking-themed prototype, not a production banking system. Use test data only; do not enter real banking credentials, account/card numbers, CVVs, or financial information.
