# Campus Lost and Found Portal

Sai University · School of Computing and Data Science · Web Technology and Internet Programming (2026–27)

A responsive, database-driven full-stack web app where students report lost or found items, search listings, submit claims and track recovery.

- **Frontend:** HTML5, CSS3, JavaScript ES6+ modules, Fetch API (no framework)
- **Backend:** Node.js, Express.js, REST API, middleware
- **Database:** MongoDB with Mongoose
- **Security:** bcrypt password hashing, JWT auth, role-based authorization, Helmet headers, rate-limited auth routes, input validation, regex escaping (NoSQL injection safe), image type and size limits
- **Testing:** Postman collection with 18 requests (`postman/`)
- **Custom feature:** duplicate-item alerts (plus sort by date and a category chart on the admin dashboard)

## Run locally

```bash
npm install
cp .env.example .env      # then set JWT_SECRET to a long random string
npm run seed              # creates 12 sample items, 3 users, 2 claims
npm start                 # http://localhost:3000
```

MongoDB must be running locally, or put a MongoDB Atlas connection string in `MONGO_URI`.

Seeded logins (password `password123`): `admin@sai.edu`, `asha@sai.edu`, `ravi@sai.edu`.

## Features mapped to the brief

| Requirement | Where |
|---|---|
| Home page, recent items, search options | `public/index.html`, `public/js/index.js` |
| Registration, login, logout, protected access | `routes/auth.js`, `middleware/auth.js`, `requireLogin()` in `public/js/app.js` |
| Lost and found reports (name, category, description, location, date, optional image) | `public/report.html`, `routes/items.js`, `middleware/upload.js` |
| Search by keyword, filter by category, location, type | `GET /api/items` |
| Claims: submit, review, approve, reject, status | `routes/claims.js` |
| User dashboard | `public/dashboard.html` |
| Admin dashboard with statistics | `public/admin.html`, `routes/admin.js` |
| Custom feature: duplicate-item alerts | `GET /api/items/duplicates`, `public/js/report.js` |

## API summary

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/auth/me`, POST `/api/auth/logout` | Logged in |
| GET | `/api/items?q&category&location&type&status&sort&page` | Public |
| GET | `/api/items/:id` | Public |
| GET | `/api/items/mine`, `/api/items/duplicates` | Logged in |
| POST | `/api/items` (multipart or JSON) | Logged in |
| PUT / DELETE | `/api/items/:id` | Owner or admin |
| POST | `/api/claims` | Logged in (not own item) |
| GET | `/api/claims/mine`, `/api/claims/received` | Logged in |
| PATCH | `/api/claims/:id` (approved / rejected) | Item owner or admin |
| DELETE | `/api/claims/:id` | Claim owner, pending only |
| GET | `/api/admin/stats`, `/claims`, `/users` | Admin |

Approving a claim marks the item resolved and rejects the other pending claims on it.

## Postman

Import `postman/campus-lost-found.postman_collection.json`, run `npm run seed` first (test 04 uses the seeded admin), then run the collection with the Collection Runner. Take screenshots of the passing run for your report. Regenerate with `node postman/build.js`.

## Deploy (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster, add a database user, allow access from anywhere (`0.0.0.0/0`), copy the connection string.
2. Push this repo to GitHub.
3. On Render: New > Web Service > connect the repo. Build command `npm install`, start command `npm start`.
4. Add environment variables `MONGO_URI` and `JWT_SECRET`.
5. After the first deploy, run the seed once against Atlas from your machine: set `MONGO_URI` in `.env` to the Atlas string and run `npm run seed`.
6. Put the Render URL in your report and Google Classroom submission.

Note: Render's free disk is temporary, so uploaded images disappear on redeploy. Seed data has no images, so the demo is unaffected. For permanent images, switch `middleware/upload.js` to a cloud store.

## AI-use disclosure

This project's starting code was generated with AI assistance (Claude by Anthropic) from the assignment brief. Replace this paragraph with your own account: what you changed, what you wrote yourself, and what you understand well enough to explain and modify in the viva.
