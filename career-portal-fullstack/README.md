# CareerCompass - Full-Stack Career Guidance Portal

- **frontend/** - the website (HTML, CSS, JavaScript)
- **backend/** - the server (Node.js + Express + SQLite database)

Accounts, saved careers, contact messages and careers are all stored in the database
(`backend/data/portal.db`, created automatically on first start).

## 1. Run it on your computer

1. Install **Node.js LTS** (version **22 or newer**) from https://nodejs.org
   Check in a terminal: `node -v`
2. Open the folder `career-portal-fullstack` in VS Code, open a terminal (Terminal > New Terminal) and run:

   ```
   cd backend
   npm install
   npm run setup
   npm start
   ```
   `npm run setup` creates `backend/.env` with a random secret and a random admin password,
   and **prints the admin password once** - write it down. It does nothing if `.env` already exists.
3. Open **http://localhost:3000** in your browser. Done.

The backend also serves the website, so you do not need Live Server. If you prefer Live Server,
keep the backend running (`npm start`), right-click `frontend/index.html` > Open with Live Server.
The pages find the backend at `http://localhost:3000` automatically.

Stop the server with `Ctrl + C`. While you edit the backend code you can use `npm run dev`
(it restarts by itself when you save).

## 2. Admin account (full access)

The first time the server starts it creates an admin from `backend/.env`:

| Setting | Value |
|---|---|
| Username | `ADMIN_USERNAME` (default `admin`) |
| Password | `ADMIN_PASSWORD` (printed by `npm run setup`, also stored in `backend/.env`) |

Log in at `/login.html`. Admins are sent to the **Admin Panel** (`/admin.html`) and see an **Admin** link in the menu.

What an admin can do:

| Area | Actions |
|---|---|
| Overview | Counts of users, admins, careers, bookmarks, messages, unread messages |
| Users | See everyone, make or remove admins, reset a password, delete an account |
| Messages | Read contact-form messages, mark read/unread, delete |
| Careers | Add, edit, delete careers (the public website updates immediately) |

Safety rules built in: an admin cannot demote or delete their own account from the panel, the last
admin cannot delete themselves, and demoted or deleted users lose access immediately.

**Change the admin password after your first login:** Profile > Change password.
(`ADMIN_PASSWORD` in `.env` is only used once, when the admin is created. Changing it later does nothing.)

To create more admins: register a normal account, then log in as admin > Users > **Make admin**.

## 3. Folder structure

```
career-portal-fullstack/
  package.json       lets hosting services install + start the app from the repo root
  .node-version      Node version for hosting services
  .gitignore         keeps .env, node_modules and the database out of Git
  frontend/
    index.html careers.html quiz.html resources.html contact.html
    login.html register.html profile.html saved.html admin.html
    css/style.css
    js/api.js        talks to the backend (token, fetch helper)
    js/main.js       shared menu/footer, saved-career buttons, career pop-up
    js/auth.js       login + register forms
    js/profile.js    profile page
    js/saved.js      saved careers page
    js/careers.js    search + filter
    js/quiz.js       quiz
    js/contact.js    contact form
    js/admin.js      admin panel
    js/data.js       quiz questions + learning resources
    js/theme.js      dark / light mode
  backend/
    server.js        starts everything
    db.js            database tables + starter data
    validators.js    input rules (username letters only, etc.)
    middleware/auth.js   login check + admin check
    routes/          auth.js  me.js  public.js  admin.js
    scripts/setup-env.js create .env with random secrets (npm run setup)
    seed/careers.json    starter careers (loaded only into an empty database)
    .env             your settings and secrets (never share this file)
    .env.example     template for .env
    data/portal.db   the database (created on first run)
```

## 4. API reference

Send the login token as `Authorization: Bearer <token>`.

| Method + URL | Who | Purpose |
|---|---|---|
| `GET /api/careers` | anyone | all careers |
| `POST /api/contact` | anyone | send a contact message |
| `POST /api/register` | anyone | create account (username letters only) |
| `POST /api/login` | anyone | returns `{ token, user }` |
| `GET /api/me` | logged in | own profile |
| `PUT /api/me/email` | logged in | change email |
| `PUT /api/me/password` | logged in | change password |
| `DELETE /api/me` | logged in | delete own account (needs password) |
| `GET /api/saved` | logged in | saved career ids |
| `POST /api/saved/:careerId` | logged in | save a career |
| `DELETE /api/saved/:careerId` | logged in | un-save |
| `GET /api/admin/stats` | admin | counts |
| `GET /api/admin/users` | admin | list users |
| `PATCH /api/admin/users/:id/role` | admin | `{ "role": "user" \| "admin" }` |
| `POST /api/admin/users/:id/password` | admin | reset a user's password |
| `DELETE /api/admin/users/:id` | admin | delete a user |
| `GET /api/admin/messages` | admin | contact messages |
| `PATCH /api/admin/messages/:id` | admin | `{ "is_read": true }` |
| `DELETE /api/admin/messages/:id` | admin | delete a message |
| `POST /api/admin/careers` | admin | add a career |
| `PUT /api/admin/careers/:id` | admin | edit a career |
| `DELETE /api/admin/careers/:id` | admin | delete a career |

You can try these in VS Code with the **Thunder Client** extension.

## 5. Viewing the database

Install the VS Code extension **SQLite Viewer** (or the free app *DB Browser for SQLite*) and open
`backend/data/portal.db`. Tables: `users`, `careers`, `saved_careers`, `messages`.
To start again from zero, stop the server and delete `backend/data/portal.db`.

## 6. How the security works (good to explain in a viva)

- **Passwords** are never stored. Only a bcrypt hash is saved.
- **Login token (JWT)** is signed with `JWT_SECRET` and expires after 7 days. It is kept in the browser's `localStorage`.
- **Server-side validation:** the letters-only username rule (and email / password rules) is enforced on the server, not just in the browser.
- **Admin routes** all pass through `requireAuth` + `requireAdmin`. The user's role is read from the database on every request.
- **SQL injection** is prevented with prepared statements (`?` placeholders).
- **Rate limiting** slows down password guessing and contact-form spam.
- **CORS** only allows localhost / 127.0.0.1 (and anything listed in `CLIENT_ORIGINS`).
- **Secrets** live in `.env`, which is listed in `.gitignore`.

Known limits of this student version: tokens in `localStorage` can be stolen if the site has an XSS bug
(production sites often use HttpOnly cookies), there is no email verification or "forgot password" email,
and SQLite suits small sites. All of these can be added later.

## 7. Putting it online (Railway, step by step)

One deployment hosts everything: the backend also serves the `frontend` folder, so you get one
public address and no CORS settings to worry about.

**Important - the database must live on a persistent disk.** SQLite is a file. Hosts that wipe files
when the app restarts (for example Render's free web services) would delete every account each time.
That is why these steps add a **volume** (a small permanent disk) on Railway.

**Cost (checked December 2026 - verify on railway.com/pricing, plans change):** Railway's free plan is
$0 with $5 of usage per month, no card needed, meant for small apps that can sleep, and lists a small
0.5 GB volume. The Hobby plan is $5/month and includes up to 5 GB of volume.
Other options: Render paid web service (from $7/month, disk $0.25 per GB per month - set `DATA_DIR`
to the disk's mount path), or Firebase (free, no server, but the project must be converted).

### Step 1 - Put the code on GitHub (private repository)

1. Create an account at github.com and click **New repository**. Name it `careercompass`, choose **Private**, do not add a README.
2. In VS Code's terminal, inside the `career-portal-fullstack` folder:

   ```
   git init
   git add .
   git status
   ```
   Read the list. **`.env`, `node_modules` and `*.db` must NOT appear.** If they do, stop and check `.gitignore`.
3. Then:

   ```
   git commit -m "CareerCompass"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/careercompass.git
   git push -u origin main
   ```
   Do not drag-and-drop the folder into GitHub's web page: that can upload your `.env` file.

### Step 2 - Create the Railway project

1. Sign up at railway.com (you can use your GitHub login).
2. Go to **railway.com/new** > **Deploy from GitHub repo** > pick `careercompass`. Allow access to the repo if asked.
3. Railway detects Node.js, runs `npm install` at the repo root (which also installs the backend) and starts the app with `npm start`.
   It will fail or show "missing JWT_SECRET" at first. That is expected until you add the variables below.

### Step 3 - Add the secret settings (Variables tab of your service)

Create a **new** secret. Do not reuse the one in your local `.env`. On your computer run:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

| Variable | Value |
|---|---|
| `JWT_SECRET` | the long random text you just generated |
| `ADMIN_USERNAME` | `admin` (letters only) |
| `ADMIN_EMAIL` | your email |
| `ADMIN_PASSWORD` | a NEW strong password (at least 8 characters with a letter and a number) |
| `NODE_ENV` | `production` |

Do not add `PORT`: Railway sets it for you.

### Step 4 - Add the volume (permanent disk)

1. In the project canvas, right-click (or press **Ctrl/Cmd + K**) and choose to add a **Volume**, then pick your service.
2. Set the mount path to `/data`.
3. Redeploy. Railway sets `RAILWAY_VOLUME_MOUNT_PATH` automatically and the app stores `portal.db` there.
4. Open **View logs** and look for: `Database file: /data/portal.db`.
   If you see a permission error, add the variable `RAILWAY_RUN_UID` = `0` and redeploy.

### Step 5 - Get your public address

Service > **Settings** > **Networking** > **Generate Domain**. Open the address (it ends in `.up.railway.app`).
HTTPS is included automatically.

### Step 6 - First login and check

1. Open `https://YOUR-ADDRESS/login.html` and log in as `admin` with the `ADMIN_PASSWORD` you set in Step 3.
2. Open the Admin Panel, check that 15 careers are listed.
3. Register a test user from another browser or phone, save a career, send a contact message, read it in Admin > Messages.
4. **Restart test:** in Railway, redeploy the service. Log in again. Your accounts must still be there.
   If they are gone, the volume is not attached (see Step 4).

`ADMIN_PASSWORD` is only used once, when the database has no admin yet. To change the password later, use Profile > Change password.

### Updating the live site later

Edit your code, then `git add .`, `git commit -m "message"`, `git push`. Railway redeploys from GitHub.

### Security checklist before sharing the link

- Repository is **Private**, and `.env` was never committed.
- New `JWT_SECRET` and a new admin password (never reuse the ones from tests or chats).
- `NODE_ENV=production` is set (turns on HSTS and lets rate limiting see real visitor IPs).
- Admin accounts: only people you trust. Admin panel is at `/admin.html` and is protected by the server.
- Back up the database now and then (Railway volumes support backups - see their Volumes docs).

Known limits: login tokens live in the browser's `localStorage`, there is no email verification or
"forgot password" email, and SQLite on one server suits small sites (hundreds of users, not millions).

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot reach the server" on the website | The backend is not running. Run `npm start` inside `backend`. |
| `npm install` fails on `better-sqlite3` | Use Node.js **22 or newer** (`node -v`). Delete `backend/node_modules` and `backend/package-lock.json`, then run `npm install` again. |
| "Missing JWT_SECRET" | On your computer run `npm run setup` inside `backend`. Online, add `JWT_SECRET` in the host's Variables. |
| "Port 3000 already in use" | Close the other program, or change `PORT` in `.env` (then use Live Server for the frontend, or edit `API_BASE`). |
| Cannot log in as admin | The admin is created only when the database has no admin. Check `ADMIN_USERNAME`/`ADMIN_PASSWORD` in `.env`, delete `backend/data/portal.db`, restart. |
| Old accounts from the earlier version are gone | Those were stored in the browser only. Register again. |
| Opened the HTML by double-clicking | Use http://localhost:3000 or Live Server instead. |
| Accounts disappear after every redeploy (online) | The database is not on a persistent volume. Check the logs for `Database file: /data/portal.db` (Step 4 of section 7). |
| Online build fails or "Cannot find module" | Make sure `package.json` and `backend/` are at the repo root as in this zip, and that Node 22+ is used (`.node-version`). |
