# HireLens - Job Portal & Recruitment System

MERN stack (MongoDB, Express, React + Vite + Tailwind, Node) with JWT + bcrypt auth, three roles
(Admin / Recruiter / Applicant) and mandatory **ImageKit** uploads for resumes, profile photos and company logos.

## Signature feature: FitLens
A transparent 0-100 match score between an applicant and a job:

| Part | Points | Rule |
|---|---|---|
| Skills | 70 | job skills you have / job skills required (aliases handled: `ReactJS` = `React`) |
| Location | 15 | Remote job, or same city as your profile |
| Readiness | 15 | Resume on file (10) + phone or photo (5) |

Where it shows up:
- **Job board / cards:** ring score, matched (green) vs missing (amber) skills, sort by "Best fit".
- **Job details:** full breakdown + *what-if simulator* - tap a missing skill to see your score rise, then add it to your profile.
- **Recruiter -> Applicants:** every candidate scored against the job, auto-ranked, "Top match" badge, per-candidate breakdown.
- **Applicant dashboard:** best matches + *Skill gap radar* (skills most requested by open jobs that you lack).
- **Application journey:** live Applied -> Shortlisted -> Interview -> Decision tracker with history.
- Code: `server/src/utils/fit.js` (score) and `client/src/components/FitLens.jsx` (UI).

## Setup
Requirements: Node 18+, MongoDB (local or Atlas), an ImageKit account.

```bash
# 1. API
cd server
cp .env.example .env        # fill MONGO_URI, JWT_SECRET (32+ chars) and the IMAGEKIT_* keys
npm install
npm run dev                 # http://localhost:5000  (admin + sample data are seeded on first start)

# 2. Web app
cd ../client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```
`npm run seed` (in `server`) re-runs the seeder. Sample data is controlled by `SEED_SAMPLE_DATA=true`.

## Test logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@hirelens.com | Admin@12345 |
| Recruiter (verified) | hr@nexabyte.com | Password@123 |
| Recruiter (verified) | talent@cloudnine.com | Password@123 |
| Recruiter (unverified) | zara@pixelforge.com | Password@123 |
| Applicant | ali@example.com | Password@123 |
| Applicant | fatima@example.com | Password@123 |
| Applicant | usman@example.com | Password@123 |
| Applicant | sana@example.com | Password@123 |

## ImageKit setup (5 minutes)
1. Create a free account at imagekit.io, open **Developer options** and copy the **Public key**, **Private key** and **URL endpoint**.
2. Paste them into `server/.env` as `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, then restart the server.
3. Open `http://localhost:5000/api/health`: it must show `"storage":"imagekit"`.
4. Test: Applicant -> Profile -> upload a PDF resume. In the ImageKit Media Library you will see it under `/hirelens/resumes`.

## Resume builder (Applicant -> Resume Builder)
Form + live A4 preview -> **Save as my resume** generates a text-based, ATS-friendly PDF in the browser (jsPDF), uploads it through the same authenticated ImageKit flow, and sets it as the profile resume (the old file is deleted). **Download PDF** and **Save draft** (stored on the user) are also available. "Tailor to a job" shows which of a job's required skills your resume already mentions.

## ImageKit flow (security)
1. `GET /api/upload/auth?kind=resume|image` returns short-lived signed params (token, expire, signature). The **private key never reaches React**.
2. React uploads straight to ImageKit (`client/src/api/upload.js`).
3. React sends only the `fileId` to our API. The server re-reads the file with `getFileDetails` and validates **type, size, folder, origin and owner** (file name carries the user id) and stores the URL **from ImageKit**, never a URL from the client.
4. Replacing / removing a file deletes the old one by `fileId` (kept if a past application still uses that resume).
5. If the `IMAGEKIT_*` variables are missing and `NODE_ENV != production`, a clearly-labelled **local dev fallback** stores files in `server/uploads` so you can demo offline. `GET /api/health` shows `storage: "imagekit" | "local"`. Make sure it says `imagekit` before the final demo.

## Business rules enforced on the server
- Public registration can't create admins; only an admin can (`POST /api/users`).
- Recruiters must be verified by an admin before posting jobs; they only see/edit their own jobs and applicants.
- Applicants only see and withdraw their own applications; withdraw only while Applied/Shortlisted.
- No duplicate applications (unique index `job + applicant` plus a check); closed or expired jobs reject applications. Re-applying after a withdrawal reopens the same application.
- Interviews only for **Shortlisted** applications; scheduling moves the application to **Interview Scheduled**; cancelling moves it back to Shortlisted.
- Status transitions are validated (e.g. Hired -> anything is rejected). Role middleware (`protect` + `authorize`) guards every route.

## API summary
Auth `POST /api/auth/register|login`, `GET /api/auth/me` · Users `GET|POST /api/users`, `PUT|DELETE /api/users/:id`, `PUT /api/users/me`, saved jobs `/api/users/me/saved` ·
Jobs `GET|POST /api/jobs`, `GET|PUT|DELETE /api/jobs/:id`, `GET /api/jobs/insights` · Applications `POST|GET /api/applications`, `PUT /:id/status`, `PUT /:id/withdraw`, `GET /export` (CSV) ·
Interviews `POST|GET /api/interviews`, `PUT /api/interviews/:id` · Upload `GET /api/upload/auth` · `GET /api/stats` · `/api/notifications`.

## Bonus items included
Saved jobs, resume preview modal (recruiter), CSV export of shortlisted candidates, in-app notifications (bell), dark mode, career blog (`/blog`), a new interview tip every day (`client/src/data/tips.js`, rotates by date), and one-click demo logins on the sign-in page.

## Deploy (Vercel, same as the clinic app)
`server/api/index.js` + `vercel.json` wrap Express for serverless; `client/vercel.json` rewrites to `index.html`.
Set the server env vars in Vercel (use real ImageKit keys - local storage is disabled in production).

## Never commit
`.env`, MongoDB credentials, JWT secrets, ImageKit private key, `node_modules`, `uploads`.
