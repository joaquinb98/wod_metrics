# WOD Buster Data

Import workout scores from WOD Buster Arena screenshots into WOD Metrics.

## Upload script

Uploads `wodbuster_scores.csv` to your database account.

**⚠️ WARNING:** The script deletes all exercises, sessions, sets, and PR logs for your account before importing.

### Setup

1. Add to your `.env` (or export before running):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   USER_ID=your-supabase-auth-user-uuid
   ```

2. Get your `USER_ID`:
   - Supabase Dashboard → Authentication → Users → copy your user UUID
   - Or run `SELECT id FROM auth.users WHERE email = 'your@email.com';` in the SQL editor

3. Get `SUPABASE_SERVICE_ROLE_KEY`:
   - Supabase Dashboard → Settings → API → `service_role` (secret)

### Run

```bash
npm run upload-wodbuster
```

Or with `npx tsx`:

```bash
npx tsx data/wodbuster/upload_wodbuster.ts
```
