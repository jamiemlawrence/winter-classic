# Winter Classic scoreboard

Public leaderboard + private admin page for Team Best's Winter Classic.

- `/` — public live leaderboard (refreshes every 15 s). Add `#big-screen` for the awards TV.
- `/admin` — your check-in / scoring page, behind a password.
- `/api/riders` — a Netlify Function that saves riders in Netlify Blobs (built in, free).

## Deploy (about 5 minutes)

1. **Make a new GitHub repo** (e.g. `winter-classic`) and push this folder to it:
   ```
   git init
   git add .
   git commit -m "Winter Classic scoreboard"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/winter-classic.git
   git push -u origin main
   ```
2. **In Netlify:** Add new site → Import an existing project → GitHub → pick the repo.
   Leave the build settings as they are (netlify.toml sets them). Deploy.
3. **Set your password:** Site configuration → Environment variables → Add a variable
   - Key: `ADMIN_PASSWORD`
   - Value: whatever you want to type on race morning
4. **Redeploy** (Deploys → Trigger deploy → Deploy site) so the function picks up the password.
5. Optional: Domain management → change the site name (e.g. `winterclassic.netlify.app`)
   or add a subdomain like `winterclassic.jamesphotographyco.com`.

## Race day

- **6:30 AM check-in:** open `/admin`, type a name, pick Men/Women, tick "First Team Best event"
  if they're new, hit Check in. They show as *On course* (and in "Still out on course" on the public page).
- **After the ride:** type part of their name in the search box, press Enter, type miles and feet
  from Strava, Save score. They jump onto the leaderboards.
- "On course" filter = who still hasn't come back.
- "Copy results as CSV" → paste into Google Sheets for your records.
- Next year: "Reset for next year…" → type RESET.

The password is remembered on your phone until you tap **Lock**. A second organizer can use the
same password on their phone; the page picks up their changes every 20 seconds.

## Local testing (optional)

```
npm install
npx netlify-cli dev
```
Then set `ADMIN_PASSWORD` in a `.env` file or your Netlify site settings.
