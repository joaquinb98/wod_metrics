# Authentication Guide

This app uses **Google OAuth 2.0** via Supabase Auth. There are no passwords; users sign in with their Google account. New users require admin approval before accessing the app.

---

## 1. OAuth 2.0 Flow

```
User clicks "Sign in with Google"
        │
        ▼
App redirects to Supabase Auth → Google OAuth consent screen
        │
        ▼
User approves → Google redirects to Supabase callback
        │
        ▼
Supabase exchanges code for session → redirects to app /auth/callback
        │
        ▼
App creates app_users row (if new) → seeds default exercises → redirects to dashboard
        │
        ▼
Middleware checks app_users.status → approved: access app | pending: /pending-approval
```

**Key points:**

- Supabase handles the OAuth flow, token exchange, and session cookies.
- The app never sees or stores Google credentials.
- App-level metadata (status, role) lives in `app_users`, separate from Supabase `auth.users`.

---

## 2. Google Cloud Console Setup

### 2.1 Create OAuth credentials

1. Open [Google Cloud Console](https://console.cloud.google.com/)
2. Create or select a project
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. If prompted, configure the **OAuth consent screen** first (see 2.2)
6. Choose **Web application**
7. Add **Authorized redirect URI**:
   ```
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
   Replace `<your-project-ref>` with your Supabase project reference (shown in the project URL in the dashboard).
8. Copy the **Client ID** and **Client Secret**

### 2.2 OAuth consent screen (branding)

1. Go to **APIs & Services** → **OAuth consent screen**
2. Choose **External** (or **Internal** for org-only)
3. Fill in:
   - **App name**: e.g. `WOD Metrics`
   - **User support email**: your support email
   - **App logo**: optional (120×120px)
   - **Application homepage**: your app URL (required for production)
   - **Privacy Policy** / **Terms of Service**: URLs (required for production)
4. Add **Authorized domains**: `<your-project-ref>.supabase.co` (your Supabase project domain)
5. Add your app domain when you deploy (e.g. `yourdomain.com`)
6. Save

**Note:** For production with external users, Google may require app verification before your custom name/logo appear on the consent screen.

---

## 3. Supabase Integration

### 3.1 Enable Google provider

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project
2. Go to **Authentication** → **Providers** → **Google**
3. Enable the provider
4. Paste **Client ID** and **Client Secret** from Google Cloud
5. Save

### 3.2 Configure redirect URLs

In **Authentication** → **URL Configuration**:

- **Site URL**: your app URL (e.g. `https://yourdomain.com` or `http://localhost:3000`)
- **Redirect URLs**: add any domains where the app runs (e.g. `http://localhost:3000/**`)

### 3.3 Required migrations

Run migrations in order. Auth-related ones:

- `0009_app_users.sql` – `app_users` table (status, role, provider)
- `0010_fix_app_users_rls_recursion.sql` – RLS fix for admin policies

See the main README for the full migration list.

---

## 4. Approved Users Workflow

### 4.1 User statuses

| Status    | Access                                      |
| --------- | ------------------------------------------- |
| `pending` | Redirected to `/pending-approval` only      |
| `approved`| Full access (dashboard, exercises, sessions)|
| `rejected`| Same as pending (blocked)                   |

### 4.2 New user flow

1. User signs in with Google (first time)
2. Auth callback creates `app_users` row with `status=pending`, `role=user`
3. Default exercises are seeded from `data/default-exercises.csv`
4. User is redirected to `/pending-approval` (or `/dashboard` if first admin)
5. Pending users see "Waiting for admin approval" and cannot create exercises or log sessions

### 4.3 Admin approval flow

1. Admin signs in and goes to **/admin/users**
2. Pending users are listed
3. Admin clicks **Approve** or **Reject**
4. Status is updated in `app_users`
5. Approved users can access the app on next visit

### 4.4 First admin bootstrap

**Option A – Environment variable**

Set `ADMIN_EMAIL` in `.env.local`:

```env
ADMIN_EMAIL=your-email@example.com
```

The first user to sign in with this email gets `role=admin` and `status=approved` automatically.

**Option B – Manual promotion**

```sql
UPDATE app_users
SET role = 'admin', status = 'approved'
WHERE email = 'admin@example.com';
```

---

## 5. Environment Variables

| Variable                   | Required | Description                                      |
| ------------------------- | -------- | ------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`| Yes      | Supabase project URL                             |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key                                |
| `NEXT_PUBLIC_APP_URL`     | Yes      | App URL for auth redirects (e.g. `http://localhost:3000`) |
| `ADMIN_EMAIL`             | No       | Email to auto-approve as first admin             |

---

## 6. App Routes

| Route               | Access                          |
| ------------------- | ------------------------------- |
| `/login`            | Public                          |
| `/pending-approval` | Authenticated, status pending   |
| `/auth/callback`    | OAuth redirect handler          |
| `/dashboard`, `/exercises`, `/sessions`, etc. | Authenticated, status approved |
| `/admin/users`      | Authenticated, role admin       |
