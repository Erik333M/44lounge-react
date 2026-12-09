# 44 Lounge — website

React + Vite site for 44 Lounge (hookah, kitchen and bar on Abovyan Street, Yerevan), with a local admin panel.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173  ·  admin: http://localhost:5173/admin
```

Build for hosting: `npm run build` → upload the `dist/` folder.
`public/_redirects` (Netlify) and `vercel.json` (Vercel) make page refreshes on `/menu/bar` etc. work.

## Pages

| Route | Page |
|---|---|
| `/` | Home: "44" fly-through hero, intro, moving words, three menus, statement, popular dishes, hours, photo strip |
| `/menu/hookah`, `/menu/kitchen`, `/menu/bar` | Menu with tabs and category shortcuts (`/menu` opens Hookah) |
| `/about` | About |
| `/visit` | Address, hours with live open/closed status, phone, map |
| anything else | 404 page |

## Design

- Colors and fonts are CSS variables (`src/styles/site.css`), set from the admin through `src/content/theme.js`.
- Fonts: Unbounded (headings), Manrope (text), JetBrains Mono (labels), from Google Fonts.
- Motion: GSAP + ScrollTrigger, smooth scrolling with Lenis (`src/lib/motion.js`). Everything respects
  "reduce motion" in the system settings. Animations are code-only, not editable in the admin.
- Photos: `public/images/` (`menu/` dish cut-outs, `venue/` photos of the lounge).
- Open/closed status uses Yerevan time and the hours set in the admin.

## Table bookings

Guests fill in **name, phone, number of guests and date** (all required) and, if they like, a time.
They then see a summary of their request marked *pending*.

Each request is saved as **pending** and appears in the admin under **Bookings**:

- The menu shows how many requests are pending, and so does the browser tab, e.g. `(2) Admin`.
- The page checks for new requests every 15 seconds and plays a short sound. Desktop notifications can be
  turned on with one click.
- Staff **Confirm** or **Decline** each request (and can move it back to pending or delete it).

**On your computer** (`npm run dev`): open http://localhost:5173/admin → Bookings. Requests are kept in
`data/bookings.json` (not uploaded to GitHub). No password unless `ADMIN_PASSWORD` is set in `.env.local`.

**On the live site** (Vercel): `/admin` → Bookings, behind the admin password. One-time setup:

1. Vercel → your project → **Storage** → **Create** → **Upstash** (Redis, free plan) → connect it to this project.
   This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
2. Project → **Settings → Environment Variables** → add `ADMIN_PASSWORD` (the staff password).
3. Redeploy. Until step 1 is done, the form asks guests to call instead.

Optional: set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` to also get each request in Telegram
(see `.env.example` for how to get them).

## SMS alerts (to the assistant's phone)

Each new table request can also be texted automatically, e.g.:

> 44 Lounge: new table request. Anna Petrosyan, 4 guests, Sun 20 Dec 21:00. Tel +374 91 00 00 00. Confirm in admin.

It is sent through **Twilio**. Cost (Twilio's Armenia prices, November 2026): about **$0.30 per SMS** (one part;
a guest name in Armenian or Russian letters can make it two), plus about **$1.15 a month** for the sending number.

One-time setup:

1. Sign up at **twilio.com** (free trial credit; during the trial, SMS only reach numbers you verify in Twilio,
   and start with "Sent from your Twilio trial account").
2. Twilio Console → **Messaging → Settings → Geo permissions**: tick **Armenia** (international SMS is off by default).
3. **Phone Numbers → Buy a number** with SMS. This is the sender.
4. Copy the **Account SID** and **Auth Token** from the console's home page.
5. Vercel → Settings → Environment Variables (Production):
   `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` (the number from step 3, e.g. `+1…`),
   `SMS_TO` (the assistant's number, e.g. `+37491234567`; several: separate with commas). Then redeploy.
6. Send a test booking from the site.

Until all four are set, nothing is sent and booking works as before. To stop the SMS, remove `SMS_TO` and redeploy.

## Languages (English, Armenian, Russian)

- The site always opens in **English** (first visit, or from any link). Visitors switch with EN / ՀԱՅ / РУ in the
  top bar; their choice lasts while that browser tab is open.
- English is the main text in `src/content/site.json`. Armenian and Russian translations live in the same file under
  `translations`, keyed by the English text, and are edited in the admin under **Languages**.
- A text with no translation shows in English (used on purpose for brand names such as Jameson or Al Fakher).
- Prices show `֏` in Armenian and `драм` in Russian. Armenian letters use Noto Sans Armenian.

## Dishes of the day

The home page shows a set of kitchen dishes that changes every day at 06:00 Yerevan time and is the same for every
visitor. Dishes with a photo and a price take part, one per category where possible (`src/lib/dailyDishes.js`).
The number of dishes is set in the admin under Home → Dishes of the day.

## Admin panel (bookings, texts, images, colors, fonts, menus, translations)

**On the live site:** open `your-site/admin` and enter the password (`ADMIN_PASSWORD`).
**Save & publish** writes your changes to GitHub as one commit, and Vercel republishes the site, so the
change is online in about a minute. Every save stays in the GitHub history and can be undone there.

- Photos are shrunk before upload (max 2000 px, WebP, transparency kept) and show in the preview at once.
- If someone else saved (or code was pushed) after you opened the editor, your save is refused instead of
  overwriting theirs. Copy your change, reload and make it again.
- One-time setup in Vercel → Settings → Environment Variables: `GITHUB_TOKEN`, a fine-grained GitHub token for
  this repository only, with **Contents: Read and write** (see `.env.example`). Then redeploy.

**On your computer:** `npm run dev`, then http://localhost:5173/admin. Saves go to `src/content/site.json`
(older versions in `content-backups/`). Push to GitHub to publish. Run `git pull` first if you also edit on
the live site, so your copy has those changes.

- The right side is a live preview of unsaved changes, on desktop or phone size.
- Animations are not editable.
