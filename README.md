# DegreePath

DegreePath tracks credit progress against an approved department curriculum. It supports curriculum import from Excel/CSV and text-selectable Saveetha curriculum PDFs, CAMU result paste-in, category-wise balance/suggestions, student-only print reports, and the Saveetha Open Electives PDF.

## Local preview

Open `index.html` in a modern browser, or deploy this folder as the Vercel project root. Without the shared backend configured, the tracker runs in local mode and saves data in that browser only.

## Enable shared student accounts and sync

The shared account flow needs a Supabase project. Create a project in Supabase, then:

1. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql). This explicitly grants the server-side `service_role` access to the app tables while denying direct browser roles. If you ran an earlier schema version before that grant was added, run the `service_role` grant block from the current file as well.
2. In Supabase **Project Settings → API Keys**, copy the project URL, publishable key, and secret key.
3. In the Vercel project, open **Settings → Environment Variables**. Add these variables for Production, Preview, and Development:
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (server-side only; never add this to frontend code)
   - `REGISTRATION_ALIAS_SECRET` (a long random secret used to map register numbers to internal auth identities)
4. Redeploy the Vercel project.
5. Create your own student account through the site. In Supabase **Authentication → Users**, copy its user ID. In SQL Editor, run the admin bootstrap statement at the bottom of `supabase/schema.sql`, replacing the placeholder UUID. This makes your account the first approved administrator.
6. Sign in as admin. Import each department's official curriculum, review extracted requirements and course rows, then submit it. Under **Admin review**, check it and publish it. Only approved/published curricula are assigned automatically after student sign-in.
7. Use **Admin review → Upload the approved Open Electives PDF** to publish the shared Open Electives catalog for students.
8. Approve student registrations from **Admin review**. Students must select the department/program name that matches the published curriculum.

### Sign-in and privacy

Students sign in with registration number and password. New accounts remain pending until a department admin approves them. Each student's status, grades, and semesters are saved in their own progress row; server routes check the signed-in user before reading or writing that row. Curriculum uploads are drafts until an admin publishes them. Direct browser access to the database tables is disabled by row-level security. The Supabase secret key and registration alias secret must stay in Vercel server environment variables.

The initial sign-in does not collect or verify a personal email address, so email password recovery is unavailable. If a student forgets a password, an administrator must reset it from Supabase Authentication. Treat registration numbers and passwords as private, and use Supabase's project access controls for database administration.

## Curriculum accuracy

The importer extracts text and proposes category/course rows. It cannot reliably read every scanned or unusually formatted PDF. An administrator must verify the result against the official curriculum PDF before publishing. Open Electives are stored separately as a shared catalog and only count when added to a student's curriculum with category OE. SCOFT listings are filtered for CSE, AIDS, AIML, IT, and CSE(CS); departments should still confirm availability and prerequisites before enrollment.

## Vercel

Set the Vercel project root to this `credit-planner` folder. It is a static frontend plus Node serverless functions under `api/`; no frontend build command is required. Do not commit a real `.env` file or Supabase secret key.
