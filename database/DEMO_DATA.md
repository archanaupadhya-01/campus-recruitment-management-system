# Synthetic local dataset

The local sample students, company accounts, company profiles, recruitment opportunities, applications, interview schedules, and announcements are fictional. Account emails and external links use reserved `.test` domains. The sample companies are not actual partners, and the student records are not real student records.

## In-place refinement

The seed script supports a dry run and a targeted, backup-first update. It does not require a database reset or migration.

From the repository root, validate the local credentials and seed configuration without connecting to MySQL:

```powershell
node backend\scripts\seedDemoData.js --refine
```

After confirming the target database and choosing a secure backup location outside the repository and synchronized folders, apply the update:

```powershell
node backend\scripts\seedDemoData.js --refine --apply --backup-file "C:\secure-backups\campusconnect-synthetic-data.json"
```

The update refuses a missing or unexpected set of existing synthetic records. It preserves user, company, drive, opening, and application IDs, and updates related profile and placement records in a transaction. The backup is created before updates and contains the affected records, including company password hashes; protect it as sensitive data. The script does not reset the database or run migrations.

Company login passwords are generated securely during refinement and written only to the ignored local credential file, `database/demo-credentials.local.json`. Student and administrator credentials are not changed. The script uses the authentication bcrypt cost, does not print passwords, and does not create an administrator. Keep the credential and backup files private; never commit them.

## Dataset relationships

- 15 seeded student users and profiles across five engineering departments.
- 6 company login users and 6 company profiles, linked through `companies.user_id`.
- 10 published placement drives and 10 job openings with CGPA, graduation-year, and department eligibility criteria.
- 41 existing applications spanning submitted, under-review, shortlisted, interview, selected, rejected, and withdrawn statuses, with status history.
- 11 interview schedules linked to interview/selected applications and their recruiting companies.
- 5 published announcements attributed to the existing administrator account.

The additional student account/profile and administrator are not part of the seeded dataset and are left unchanged.
