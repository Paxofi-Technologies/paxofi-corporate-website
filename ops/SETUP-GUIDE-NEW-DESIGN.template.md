# Paxofi website — setup guide for the new design release

**Release:** `{{VERSION}}`

This guide installs the release on your existing hosting (cPanel account `paxoalhu`). It covers paxofi.com, careers.paxofi.com, the staff area and the API. Everything is done in the browser, with cPanel's **File Manager**, **phpMyAdmin** and **Setup Node.js App**. You need no terminal and no new settings.

**Time:** about 45 minutes for staging and 45 minutes for live. Choose a quiet hour for live. Each site is unavailable for a minute or two while its folder is swapped.

## What is new

- **paxofi.com** and **careers.paxofi.com** have the illustrated waterfront city design.
- **Two new services:** Mobile App Development and IT Consultation.
- **The staff area** has the new dashboard. Staff now arrive on an **Overview** page after signing in.
- **Next.js** (the website software) is updated to 16.5.3, which includes security fixes.

Enquiries, applications, staff accounts, passwords, two-factor codes, uploaded files and wording you have published stay as they are.

## The files

| File | What it is for |
|---|---|
| `database-upgrade-{{VERSION}}.sql` | Adds the two services, and anything missed from earlier releases |
| `paxofi-api-runtime-{{VERSION}}.zip` | The API |
| `paxofi-corporate-website-{{VERSION}}.zip` | The website. Used **twice** on live: for paxofi.com and for careers.paxofi.com |
| `database-install-{{VERSION}}.sql` | Only for creating a new staging copy, in an **empty** database. **Never import it into the live database** |
| `SHA256SUMS` | Optional: fingerprints for checking that the files arrived intact |

## Before you start

1. Sign in to cPanel. In **File Manager → Settings**, turn on **Show Hidden Files (dotfiles)**. Without it you cannot see `.env`.
2. Open https://paxofi.com/release.txt and note the version shown. That is the release you would go back to.
3. Check that the settings below are already there. **This release adds none**, so you only confirm them.

**API settings**, in `/home/paxoalhu/paxofi-api-runtime/backend/.env`:

| Setting | Expected |
|---|---|
| `APP_ENV` | `production` |
| `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | your existing values |
| `CORS_ALLOWED_ORIGINS` | `https://paxofi.com,https://careers.paxofi.com` |
| `STAFF_AREA_URL` | `https://paxofi.com` |
| `CAREERS_SITE_URL` | `https://careers.paxofi.com` |
| `MFA_ENCRYPTION_KEY` | your existing key. **Never change it**, or everyone's authenticator stops working |
| `MEDIA_STORAGE_PATH` | `/home/paxoalhu/paxofi-media` |

**Website settings**, in cPanel → **Setup Node.js App** → pencil → *Environment variables*:

| App | Setting | Expected |
|---|---|---|
| `paxofi-corporate-website` | `API_BASE_URL` | `https://api.paxofi.com/api/v1` |
| | `NEXT_PUBLIC_SITE_URL` | `https://paxofi.com` |
| `paxofi-careers-website` | `API_BASE_URL` | `https://api.paxofi.com/api/v1` |
| | `SITE_SECTION` | `careers` |
| | `CAREERS_SITE_URL` | `https://careers.paxofi.com` |
| | `NEXT_PUBLIC_SITE_URL` | `https://paxofi.com` |

If something in these tables is missing because it was never set up, do its step in the full deployment guide (`DEPLOYMENT-GUIDE-{{VERSION}}.pdf`) first: two-factor is Step 8, uploads Step 10, email and backups Step 10c, careers Step 10d, the move to paxofi.com Step 10m and staging Step 11.

---

# Part A — Staging first

Do Part B on the staging copy before live, with these differences:

| In Part B | On staging use |
|---|---|
| Database `paxoalhu_corporate` | `paxoalhu_corporate_staging` |
| Folder `/home/paxoalhu/` | `/home/paxoalhu/staging/` |
| `https://api.paxofi.com` | `https://api-staging.paxofi.com` |
| `https://paxofi.com` | `https://staging.paxofi.com` |
| Step 6 (careers) | skip it, and see the note below |

If your staging address is different, use yours. Then go through Part C on staging. Enquiries you send there stay in the staging database.

**To see the careers pages on staging:** in the staging Node.js app add the variable `SITE_SECTION` = `careers`, **Save** and **Restart**, and look at the staging address. Afterwards **delete that variable**, **Save** and **Restart**, so staging shows the main website again.

If something looks wrong, stop here. The live site has not been touched.

---

# Part B — Install

## Step 1 — Back up (5 minutes)

1. cPanel → **phpMyAdmin** → click `paxoalhu_corporate` → **Export** → *Quick*, *SQL* → **Export**. Keep the downloaded file.
2. File Manager → right-click `paxofi-media` → **Compress** → ZIP → download it.

## Step 2 — Upgrade the database (5 minutes)

1. phpMyAdmin → click `paxoalhu_corporate` → **Import** → **Choose file** → `database-upgrade-{{VERSION}}.sql`. Leave the other options alone → **Import**.
2. Wait for the green *"Import has been successfully finished"*.
3. **Check:** click the table `services` → **Browse**. *Mobile App Development* and *IT Consultation* are in the list. In the table `schema_migrations`, the last row is `025_mobile_and_it_consultation_services`.

The import is safe to run again. It never overwrites wording you changed in the staff area. The current website keeps working with the upgraded database, so you can pause here.

The database files work on both **MariaDB** and **MySQL**.

If it shows an error, stop and keep the message. Do not continue to Step 3.

## Step 3 — Upload the files (10 minutes)

The live sites keep running during this step.

1. File Manager → `/home/paxoalhu` → **+ Folder** → `release-{{VERSION}}`.
2. Open that folder → **Upload** both ZIP files. Wait for 100% on each.
3. Right-click `paxofi-corporate-website-{{VERSION}}.zip` → **Extract** → into `/home/paxoalhu/release-{{VERSION}}`.
4. Right-click the extracted folder `paxofi-corporate-website` → **Rename** → `paxofi-careers-website`. This copy is for careers.paxofi.com.
5. **Extract the same website ZIP again** into the same place. This copy is for paxofi.com.
6. Extract `paxofi-api-runtime-{{VERSION}}.zip` into the same place.

The release folder now holds `paxofi-api-runtime`, `paxofi-careers-website` and `paxofi-corporate-website`. On staging, skip item 4 and item 5.

## Step 4 — Switch the API (5 minutes)

1. **Copy your settings.** Go to `/home/paxoalhu/paxofi-api-runtime/backend/` → right-click `.env` → **Copy** → destination `/release-{{VERSION}}/paxofi-api-runtime/backend` → **Copy File(s)**.
2. Go to that destination and check `.env` is there. Right-click it → **Change Permissions** → `600`.
3. In `/home/paxoalhu`, rename `paxofi-api-runtime` to `paxofi-api-runtime-old-{{VERSION}}`.
4. In `release-{{VERSION}}`, right-click `paxofi-api-runtime` → **Move** → destination `/` → **Move File(s)**.
5. cPanel → **MultiPHP Manager** → tick `api.paxofi.com` → **PHP 8.4** → **Apply**. Do it even if it already says 8.4.
6. **Check** in your browser:
    - https://api.paxofi.com/api/v1/health shows `"status":"ok"`;
    - https://api.paxofi.com/api/v1/readiness shows `"database":true`;
    - https://api.paxofi.com/api/v1/services includes *Mobile App Development*.

## Step 5 — Switch paxofi.com (5 minutes)

1. cPanel → **Setup Node.js App** → the app with root `paxofi-corporate-website` → **Stop App**.
2. File Manager → `/home/paxoalhu` → rename `paxofi-corporate-website` to `paxofi-corporate-website-old-{{VERSION}}`.
3. In `release-{{VERSION}}`, **Move** `paxofi-corporate-website` to `/`.
4. **Setup Node.js App** → pencil on the same app. Check Node.js **22**, startup file `app.js` and the variables listed above → **Save** → **Start App**. **Do not click *Run NPM Install***: the package already contains everything.
5. **Check:** https://paxofi.com/release.txt shows `{{VERSION}}`, and https://paxofi.com shows the city.

## Step 6 — Switch careers.paxofi.com (5 minutes)

**Do not skip this.** Careers is a second app and does not update by itself.

1. **Setup Node.js App** → the app with root `paxofi-careers-website` → **Stop App**.
2. Rename `paxofi-careers-website` to `paxofi-careers-website-old-{{VERSION}}`.
3. In `release-{{VERSION}}`, **Move** `paxofi-careers-website` to `/`.
4. Pencil on the app → check the variables, above all `SITE_SECTION` = `careers` → **Save** → **Start App**.
5. **Check:** https://careers.paxofi.com/release.txt shows `{{VERSION}}`, and https://careers.paxofi.com shows the city and the roles.

---

# Part C — Check everything (15 minutes)

Use a private window. Tick each line.

**Public website**

- [ ] Home, About, Services, Products, Industries, Insights and Contact open and look right on a computer and on a phone.
- [ ] Services shows Mobile App Development and IT Consultation.
- [ ] A short test message on **Contact** is accepted.

**Careers**

- [ ] The home page lists the roles, and a role page opens.
- [ ] https://careers.paxofi.com/verify opens.
- [ ] https://careers.paxofi.com/admin says the page was not found. That is correct: the staff area is only on paxofi.com.

**Staff area**

- [ ] https://paxofi.com/admin asks you to sign in. Your usual email, password and authenticator code work.
- [ ] You arrive on **Overview**, and your test message is counted under new enquiries.
- [ ] **Enquiries:** open the test message and choose **Replied**. It says the status changed.
- [ ] **Recruitment** shows the board. **List** shows all applications in a table.
- [ ] **Content**, **Media**, **Analytics**, **Users**, **Email** and **Audit log** open.
- [ ] **Email → Send me a test email** arrives.
- [ ] A Business Development or Human Resources colleague signs in and sees only their own sections.

**Wording.** Open **Content → Page text**. If someone has published their own wording for *Home* or *About*, it is still used. Read those two pages once on the website, because they now have new sections and the two new service cards.

**Tidy up.** Delete the folder `release-{{VERSION}}`. Keep the three `…-old-{{VERSION}}` folders and the Step 1 backups for a week, then delete them.

## Tell your team

- After signing in you see an **Overview** of what is waiting. The menu is on the left; on a phone, use the button at the top left.
- Press **Ctrl K** (**Cmd K** on a Mac) to jump to any page.
- In an enquiry, or on the recruitment board, choosing a status or stage **saves at once**. There is no separate Save button there.
- Scores, notes, candidate emails, CVs and closing an application are under **Open the full application**.

---

# If something goes wrong

| What you see | What to do |
|---|---|
| `release.txt` still shows the old version | Open `RELEASE.txt` in the app folder. If it is old, the new folder was moved *inside* the old one: move it out to `/home/paxoalhu` and restart the app. |
| `release.txt` is new, but pages look old | Reload with Ctrl F5. If they still look old: Cloudflare → **Caching → Purge Everything**. |
| The database import stops with *#1064 … near 'IF NOT EXISTS'* | That file is from an older release, which worked on MariaDB only. Leave the database as it is and import `database-upgrade-{{VERSION}}.sql` into it: it finishes the job. |
| *503* or *Incomplete response* | Setup Node.js App → **Restart**. Check the startup file is `app.js`. The reason is in `stderr.log` in the app folder. |
| careers.paxofi.com shows the main website | `SITE_SECTION` = `careers` is missing from the careers app. Add it, **Save**, **Restart**. |
| API says *The service is misconfigured* | `.env` was not copied (Step 4), or a line in it is not `NAME=value`. The exact line is in `paxofi-api-runtime/backend/public/error_log`. |
| `/readiness` shows `"database":false` | The `DB_` values in `.env` are wrong. Copy `.env` again from the `-old-` folder. |
| API address gives *404 Not Found* | Repeat Step 4, item 5 (MultiPHP Manager → **Apply**). |
| *Staff area unavailable* or *could not be reached* | Check `API_BASE_URL` on the website app and `CORS_ALLOWED_ORIGINS` in `.env`. |
| Services does not show the two new services | Step 2 was not run on this database, or someone hid them under **Content → Services**. |

## Go back to the previous release

About five minutes. Nothing sent through the site is lost.

1. **Setup Node.js App** → **Stop App** on both apps.
2. File Manager: rename each new folder to `…-failed`, and rename each `…-old-{{VERSION}}` folder back to its original name.
3. **Start App** on both apps. Then **MultiPHP Manager** → `api.paxofi.com` → **PHP 8.4** → **Apply**.
4. Leave the database as it is: the previous release works with it and simply shows eight services.

Restore the Step 1 database export only if the database itself is damaged. It would remove everything received since the backup.
