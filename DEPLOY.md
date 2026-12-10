# Deploying app-tracker

The app deploys as three pieces:

| Piece    | Host          | Folder    | Needs                                  |
| -------- | ------------- | --------- | -------------------------------------- |
| Database | MongoDB Atlas | n/a       | A free M0 cluster                      |
| API      | Render        | `server/` | `MONGODB_URI`, `CLIENT_ORIGIN`         |
| Client   | Vercel        | `client/` | `VITE_API_URL`                         |

Order matters: **Atlas → Render → Vercel → back to Render** (to set the
client's URL for CORS).

## Environment variables at a glance

| Variable        | Set on | Example                                                                      | Purpose                                                                          |
| --------------- | ------ | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `MONGODB_URI`   | Render | `mongodb+srv://tracker:<password>@cluster0.xxxxx.mongodb.net/app-tracker?retryWrites=true&w=majority` | Atlas connection string, including the database name (`/app-tracker`).            |
| `CLIENT_ORIGIN` | Render | `https://app-tracker.vercel.app`                                             | Origin(s) allowed by CORS. Comma-separated for several. No trailing path.         |
| `NODE_ENV`      | Render | `production`                                                                 | Hides internal error details, disables request logging. Set by `render.yaml`.     |
| `PORT`          | Render | _(set automatically by Render)_                                              | The server reads it; don't set it yourself.                                        |
| `VITE_API_URL`  | Vercel | `https://app-tracker-api.onrender.com`                                       | API base URL, **baked in at build time**. No trailing slash needed.               |

---

## 1. MongoDB Atlas

1. Sign in at <https://cloud.mongodb.com> and create a project (e.g. `app-tracker`).
2. **Create a cluster** → choose the free **M0** tier → pick a region close to
   your Render region (e.g. AWS Mumbai / Singapore for India) → Create.
3. **Database Access** → Add New Database User → authentication method
   _Password_ → username e.g. `tracker`, generate a strong password and copy
   it → role _Read and write to any database_ → Add User.
4. **Network Access** → Add IP Address → **Allow access from anywhere**
   (`0.0.0.0/0`). Render's free tier has no fixed outbound IP, so this is
   required; the database user's password is what protects the data.
5. **Database → Connect → Drivers** → copy the `mongodb+srv://…` string.
   Replace `<password>` with the user's password (URL-encode special
   characters) and add the database name before the `?`:

   ```
   mongodb+srv://tracker:<password>@cluster0.xxxxx.mongodb.net/app-tracker?retryWrites=true&w=majority
   ```

   This is your `MONGODB_URI`.

6. _(Optional)_ Load the sample data from your machine:

   ```bash
   cd server
   MONGODB_URI="<the string above>" npm run seed
   ```

## 2. Render (API)

The repo has a `render.yaml` Blueprint, so either option works.

**Option A: Blueprint (recommended)**

1. Push the repo to GitHub.
2. In <https://dashboard.render.com>: **New → Blueprint** → connect the repo.
   Render reads `render.yaml` and proposes the `app-tracker-api` web service
   (root dir `server`, build `npm ci --omit=dev`, start `npm start`, health
   check `/health`).
3. When prompted for the `sync: false` variables, enter:
   - `MONGODB_URI`: the Atlas string from step 1.5
   - `CLIENT_ORIGIN`: leave as `http://localhost:5173` for now; you'll
     update it after Vercel gives you a URL.
4. Apply. Wait for the deploy to go live.

**Option B: Manual web service**

1. **New → Web Service** → connect the repo.
2. Root Directory: `server` · Runtime: Node · Build Command:
   `npm ci --omit=dev` · Start Command: `npm start` · Instance type: Free.
3. Advanced → Health Check Path: `/health`.
4. Environment: add `NODE_ENV=production`, `MONGODB_URI=…`,
   `CLIENT_ORIGIN=http://localhost:5173` (temporary).
5. Create Web Service.

**Verify:**

```bash
curl https://<your-service>.onrender.com/health
# {"status":"ok"}
curl https://<your-service>.onrender.com/api/applications/stats
```

Note the service URL (e.g. `https://app-tracker-api.onrender.com`). On the
free plan the service sleeps after ~15 minutes idle; the first request after
that takes up to about a minute while it wakes.

## 3. Vercel (client)

1. In <https://vercel.com/new>, import the same GitHub repo.
2. **Root Directory:** `client`. The framework preset detects **Vite**; the
   build command (`npm run build`) and output dir (`dist`) come from
   `client/vercel.json`.
3. **Environment Variables:** add `VITE_API_URL` = your Render URL, e.g.
   `https://app-tracker-api.onrender.com`. Apply it to Production (and
   Preview if you want previews to work).
4. Deploy. Note the production URL, e.g. `https://app-tracker.vercel.app`.

`VITE_*` variables are compiled into the bundle, so after changing
`VITE_API_URL` you must **redeploy** for it to take effect.

## 4. Back to Render: allow the client origin

1. Render → your service → **Environment** → set `CLIENT_ORIGIN` to the
   Vercel production URL, e.g. `https://app-tracker.vercel.app` (scheme +
   host only, no path).
   To also allow preview deployments or a custom domain, list them
   comma-separated:
   `https://app-tracker.vercel.app,https://tracker.example.com`.
2. Save. Render redeploys automatically.

## 5. Smoke test

1. Open the Vercel URL. The stats row and list should load (allow up to a
   minute if the Render service was asleep).
2. Add an application with a deadline, change its status, edit it, delete
   it. Each action should show a success toast.
3. If the list shows "Couldn't load applications":
   - DevTools → Network: a **CORS** error means `CLIENT_ORIGIN` doesn't
     exactly match the page's origin (check `https`, no trailing slash, the
     right subdomain).
   - Requests going to `vercel.app/api/...` mean `VITE_API_URL` was not set
     at build time: set it and redeploy.
   - A 500 from the API: check Render → Logs (usually a wrong
     `MONGODB_URI` or the Atlas IP allow-list).
