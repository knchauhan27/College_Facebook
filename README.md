# College Student Directory

A small, private student directory built with **HTML, CSS, vanilla JavaScript and Supabase**. It is intended for one person's reference, not as a public social network.

## Features

- Student profile cards in a responsive grid.
- Gender-based default illustrated avatars.
- Category-coloured profile rings:
  - OP: no ring
  - SE / SEBC: yellow
  - SC: pink
  - ST: red
  - NRI: green
  - MQ: violet
- Search by student name.
- Filters for gender, batch, admission category and seat type.
- Sort by name, NEET score or batch.
- Upload or replace a student's photograph.
- Supabase Auth sign-in, PostgreSQL database and private Supabase Storage.
- Private student records protected by Row Level Security.

## Project structure

```text
college-directory/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── config.js
│   ├── filters.js
│   ├── students.js
│   ├── supabase.js
│   └── upload.js
├── assets/
│   ├── male-avatar.svg
│   └── female-avatar.svg
├── data/
│   └── sample-students.json
└── supabase/
    └── schema.sql
```

## 1. Create a Supabase project

1. Go to [Supabase](https://supabase.com/) and create a project.
2. Open **Project Settings → API** (or **API Keys**, depending on the dashboard version).
3. Copy the Project URL and the `anon` / publishable key.
4. Open `js/config.js` and replace the placeholders:

```js
export const SUPABASE_URL = "https://YOUR-PROJECT-ID.supabase.co";
export const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_PUBLIC_KEY";
export const STORAGE_BUCKET = "student-photos";
export const MAX_PHOTO_SIZE_MB = 5;
```

**Never use the Supabase `service_role` or secret key in browser code.** The anon/publishable key is designed to be used with correctly configured Row Level Security.

## 2. Create your private database and storage bucket

1. In Supabase, open **SQL Editor → New query**.
2. Copy the complete contents of `supabase/schema.sql` into the editor.
3. Run the SQL.

This creates the `students` table, enables Row Level Security, and creates a private `student-photos` storage bucket with authenticated access policies.

The policies scope student rows to the signed-in user's `owner_id`. The starter storage policies allow signed-in users to access objects in this project bucket. Keep sign-up closed and only create your own login.

## 3. Create your login

1. In Supabase, open **Authentication → Users**.
2. Add a user with your own email address and a strong password.
3. In **Authentication → Providers → Email**, disable public sign-ups if you do not want anyone else creating an account.
4. Sign in through the directory page using that email and password.

Do not add a public registration page. This project intentionally only includes sign-in.

## 4. Import your student data

The starter file `data/sample-students.json` contains the 12 sample rows from the supplied example. It is only starter data; replace it with your complete Excel export.

### Recommended import approach

Because each row must be associated with your authenticated Supabase user, the simplest safe workflow is:

1. Sign in to the directory once after setting up Supabase.
2. Use Supabase's SQL Editor to find your auth user UUID:

```sql
select id, email
from auth.users
where email = 'YOUR_LOGIN_EMAIL';
```

3. Convert your Excel workbook to CSV or JSON with these fields:

```text
sr, gender, student_name, neet_score, admission_category, seat_type, batch
```

4. Import using the Supabase Table Editor, or use a one-time SQL insert that explicitly sets `owner_id` to your own auth UUID. Example:

```sql
insert into public.students
(owner_id, sr, gender, student_name, neet_score, admission_category, seat_type, batch)
values
('YOUR-AUTH-USER-UUID', 1, 'PARIKH VED DHAVAL', 624, 'OP', 'GQ', 2022),
('YOUR-AUTH-USER-UUID', 5, 'RAHUL L SHETH', 592, 'OP', 'GQ', 2022);
```

For bulk imports, generate a multi-row `INSERT` from your complete CSV/JSON and include your own UUID in every row. Do not import sensitive student information into a public project or share the project credentials.

### Data normalization

Use these values consistently where possible:

- `gender`: `M` or `F`
- `admission_category`: `OP`, `SE`, `SC`, `ST`, `NRI`, or `MQ`
- `seat_type`: values such as `GQ` or `MQ`
- `batch`: numeric year such as `2022`

The application also recognizes `SEBC` as `SE`, and common NRI/MQ quota label variations.

## 5. Run the website locally

ES modules and browser security rules mean you should serve the folder through a local web server instead of opening `index.html` directly.

### Option A: Python

From the project folder, run:

```bash
python3 -m http.server 5500
```

Then open:

```text
http://localhost:5500
```

### Option B: VS Code

Install the **Live Server** extension, open the project folder, right-click `index.html`, and choose **Open with Live Server**.

## 6. Upload or change a profile photo

1. Sign in.
2. Find the student.
3. Click **Upload photo** or **Change photo**.
4. Select a JPG, PNG or WebP image up to 5 MB.
5. The photo is uploaded to the private `student-photos` bucket and its storage path is saved to that student's row.
6. A signed URL is generated when the directory loads, so the photo can be displayed without making the bucket public.

The uploaded object path uses the student's batch and database ID, so students with the same SR in different batches do not collide.

## 7. Category ring behaviour

The category ring is derived from `admission_category` in JavaScript:

| Admission category | Ring |
|---|---|
| OP | None |
| SE / SEBC | Yellow |
| SC | Pink |
| ST | Red |
| NRI | Green |
| MQ | Violet |

The original request mentioned both “SC/ST = pink” and “ST = red”. This implementation treats **SC as pink and ST as red**, following the more specific separate ST rule. Change `categoryRingClass()` in `js/filters.js` if you intended a different mapping.

## 8. Important privacy and security notes

- This project handles personal student information, including admission category and entrance exam scores. Only add information you are authorised to retain, and respect student consent and applicable privacy requirements.
- Keep the Supabase project private and use a strong password.
- Disable public sign-ups and do not share your login.
- Never place a `service_role` key in `js/config.js` or any browser file.
- The database uses Row Level Security so a user can only access rows belonging to their own auth UUID.
- Storage is private; the app uses short-lived signed URLs to display photos.
- The sample website has no public profile pages, registration flow, posts or messaging.

## Troubleshooting

**“Add your Supabase project URL…”**
- Check that `js/config.js` contains your actual project URL and anon/publishable key.
- Save the file and reload the page.

**Login fails**
- Confirm that the user exists under Authentication → Users.
- Check the email and password.
- Check that the Supabase URL and key belong to the same project.

**No students appear**
- Confirm the data has been inserted into `public.students`.
- Confirm every imported row has your auth UUID in `owner_id`.
- Check the browser console and Supabase logs for RLS errors.

**Photo upload fails**
- Confirm the `student-photos` bucket exists and is private.
- Confirm the storage policies from `supabase/schema.sql` were applied.
- Use JPG, PNG or WebP and keep the image under 5 MB.

**Default avatar does not appear**
- Confirm `assets/male-avatar.svg` and `assets/female-avatar.svg` exist and the site is being served from the project root.

## Notes

- This is a starter implementation. It intentionally has no admin dashboard, profile editing beyond photo upload, social features or public sharing.
- The app loads the student records into the browser and filters them client-side, which is suitable for a small personal directory. For a very large directory, add server-side pagination.
