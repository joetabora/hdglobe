# Harley Globe

Harley Globe is a live 3D Earth for events. The main page shows a slowly rotating night globe on a starfield. Visitors scan **one static QR code**, open the form, and submit a name plus city and state or country. Each check-in is saved in Supabase and appears immediately as a Harley-orange point of light.

## Pages

| Path | Purpose |
| --- | --- |
| `/` | Event display. Globe is the default view. |
| `/form` | Visitor check-in form. This is the only QR destination. |
| `/qr` | Printable QR code for that single `/form` URL |
| `/admin` | Hidden staff page for switching views and event controls |
| `/reset` | Staff page for clearing globe check-ins |

The QR code is not unique per visitor. Every scan opens the same form page.

## Architecture

- The globe page reads `globe_entries` with the Supabase publishable key and subscribes to Realtime `INSERT` events.
- The form posts to `/api/entries`. The server validates the fields, geocodes the location, and inserts the row with the Supabase secret key.
- `/admin` writes the current display view, ticker, raffle winner, and sponsor carousel state to `event_state`.
- The display at `/` reads `event_state` and stays on the globe unless staff switch views.
- Browsers can read entries. They cannot insert rows directly.
- All keys and service URLs come from environment variables.

Location lookup uses the public [Nominatim](https://nominatim.openstreetmap.org/) search API from OpenStreetMap. Follow the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/): identify the app with `GEOCODING_USER_AGENT`, stay at or below 1 request per second, and keep attribution visible. The form page includes that attribution.

## 1. Create the Supabase project

1. Open [https://supabase.com/dashboard](https://supabase.com/dashboard) and sign in.
2. Click **New project**.
3. Choose an organization, set the project name to `harley-globe`, set a database password, and pick a region.
4. Wait until the project finishes provisioning.

## 2. Run the SQL migration

1. In the Supabase project, open **SQL Editor**.
2. Click **New query**.
3. Paste the full contents of [`supabase/migrations/001_globe_entries.sql`](supabase/migrations/001_globe_entries.sql).
4. Click **Run**.
5. Confirm the result succeeds. The script creates `public.globe_entries` with:

   - `id`
   - `name`
   - `location`
   - `lat`
   - `lng`
   - `dealership`
   - `created_at`

   It also enables Row Level Security, grants public read access, and adds the table to the `supabase_realtime` publication.
6. Run [`supabase/migrations/002_event_hub.sql`](supabase/migrations/002_event_hub.sql) the same way. That creates `public.event_state` for the admin view switcher, ticker, raffle, and sponsor carousel.

## 3. Copy the API keys

1. In the Supabase project, open **Project Settings > API Keys**, or the **Connect** dialog.
2. Copy the project URL.
3. Copy the **publishable** key (`sb_publishable_...`).
4. Copy the **secret** key (`sb_secret_...`). Keep this key on the server only.

If the project still shows legacy keys, the publishable key replaces `anon`, and the secret key replaces `service_role`.

## 4. Connect the environment variables locally

1. Copy the example file:

   ```bash
   cp .env.example .env.local
   ```

2. Edit `.env.local` and set:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
   SUPABASE_SECRET_KEY=sb_secret_your_key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   GEOCODING_API_URL=https://nominatim.openstreetmap.org/search
   GEOCODING_USER_AGENT=HarleyGlobe/1.0 (contact: you@yourdomain.com)
   ```

3. Replace `you@yourdomain.com` with a real contact address for the Nominatim User-Agent. Placeholder User-Agent values can be rejected with HTTP 403.

Do not commit `.env.local`. Do not put `SUPABASE_SECRET_KEY` in any `NEXT_PUBLIC_` variable.

## 5. Install, seed, and run locally

```bash
npm install
npm run seed
npm run dev
```

`npm run seed` geocodes Milwaukee, Los Angeles, and Tokyo at runtime, then inserts those sample rows if they are not already present. Coordinates are not hardcoded.

Open:

- Globe: [http://localhost:3000](http://localhost:3000)
- Form: [http://localhost:3000/form](http://localhost:3000/form)
- QR: [http://localhost:3000/qr](http://localhost:3000/qr)

Submit the form, then watch the globe page. The new orange point should appear without a refresh.

Run the unit tests with:

```bash
npm test
```

## 6. Push to GitHub

This folder is already a Git repository. If you have not committed yet:

```bash
git add .
git commit -m "Add Harley Globe live check-in app"
```

Create a GitHub repository and push:

```bash
gh repo create harley-globe --source=. --remote=origin --push
```

If the GitHub remote already exists:

```bash
git remote add origin https://github.com/<your-account>/harley-globe.git
git branch -M main
git push -u origin main
```

## 7. Import into Vercel for auto-deploy

1. Open [https://vercel.com/new](https://vercel.com/new) and sign in.
2. Import the `harley-globe` GitHub repository.
3. Leave the framework preset as **Next.js**.
4. Add these environment variables for Production, Preview, and Development. The publishable key is not enough by itself: form saves use `SUPABASE_SECRET_KEY` on the server.

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable key |
   | `SUPABASE_SECRET_KEY` | Your Supabase secret key |
   | `NEXT_PUBLIC_APP_URL` | The Vercel production URL, for example `https://hdglobe.vercel.app` |
   | `GEOCODING_API_URL` | `https://nominatim.openstreetmap.org/search` |
   | `GEOCODING_USER_AGENT` | `HarleyGlobe/1.0 (contact: you@yourdomain.com)` |
   | `RESET_PASSWORD` | Staff password for `/reset`. If unset, the app uses `museum2026`. |
   | `ADMIN_PASSWORD` | Staff password for `/admin`. If unset, the app uses `RESET_PASSWORD`. |

5. Click **Deploy**. If you add or change variables after the first deploy, redeploy so the server can read them.
6. After the first deploy finishes, copy the production URL. If it differs from the `NEXT_PUBLIC_APP_URL` you entered, update that variable and redeploy. `NEXT_PUBLIC_` values are baked in at build time, and the QR code uses this URL.
7. Open `https://your-app.vercel.app/qr` and confirm the printed URL is `https://your-app.vercel.app/form`.

Later pushes to the connected GitHub branch deploy automatically.

If the form says it could not save the entry, open the Vercel project **Settings > Environment Variables** and confirm all six names above are present for Production. Then use **Deployments > Redeploy**. The globe can load with only the public Supabase variables, while check-in saves also need `SUPABASE_SECRET_KEY`.

## 8. Seed the production database

From your machine, with `.env.local` pointing at the same Supabase project used by Vercel:

```bash
npm run seed
```

The seed script is idempotent for the three sample name and location pairs.

## Event setup

1. Open `/` on the display computer and leave it full screen.
2. Print or display `/qr`.
3. Visitors scan that one code, fill in the form, and their light appears on the globe.
4. To clear the map after an event, open `/reset` or press **Shift+R+E** on the globe page, then enter `RESET_PASSWORD`.
5. Open `/admin` on a staff tablet or laptop, enter `ADMIN_PASSWORD`, and use **Show Globe**, **Show Sponsors**, or **Show Raffle**. The display at `/` changes live.

## Admin page

`/admin` is password-protected. After unlock, staff can:

- Switch the main display between Globe, Sponsors, and Raffle
- Pause, resume, or skip the sponsor carousel
- Enter a raffle winner name and number, or clear the winner
- Update the optional ticker line shown on every view

The globe remains the default view. Check-in still uses the same `/form` page and one QR code.

## Sponsors

Sponsors live in [`config/sponsors.json`](config/sponsors.json). Each item needs a name and logo URL. Tagline and duration are optional. Duration is clamped to 60–90 seconds, and the default is 75.

```json
[
  {
    "name": "Sponsor Name",
    "logoUrl": "/sponsors/sponsor-name.png",
    "tagline": "Optional short line",
    "durationSeconds": 75
  }
]
```

Place logo files in `public/sponsors/`, or use a full image URL. Redeploy after changing the JSON or adding logo files. If the list is empty, the Sponsors view shows that no sponsors are configured.
