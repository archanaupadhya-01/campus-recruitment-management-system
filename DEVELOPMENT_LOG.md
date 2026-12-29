# Campus Recruitment Management System - Development Log

## Completed

- Inspected the existing project structure, server, package manifest, database file, frontend files, and Git history.
- Added Git ignore rules for Node dependencies, environment files, and logs.
- Removed `backend/node_modules` from Git tracking while preserving the local dependency folder.
- Drafted a MySQL 8.0.16+ schema for accounts, student/company profiles, drives, openings, eligibility, applications, and status history.
- Verified the MySQL schema successfully: `campus_recruitment_management` contains 10 tables.
- Added `mysql2` and `dotenv` dependencies for MySQL connection and environment-variable configuration.
- Added a reusable database pool in `backend/config/db.js` and a database health route in `backend/server.js`.
- Verified that direct Node startup connects to MySQL and `/api/test` responds successfully on port 3000.
- Verified `/api/health` reports that the shared MySQL pool is healthy.
- Added the initial Departments REST CRUD module with route/controller separation, search support, validation, and parameterized SQL.
- Verified the Departments CRUD endpoints against MySQL and added four repeatable controller tests.
- Added student-only registration with transactional account/profile creation, bcrypt password hashing, JWT login/logout cookies, CSRF and exact-origin protections, and role authorization middleware.
- Added authentication configuration documentation and verified the auth flow against MySQL; no schema migration was needed.
- Added authenticated student self-profile GET/PATCH routes, field allowlisting, and 0.00-10.00 CGPA validation.
- Verified student profile reads, updates, CSRF/role restrictions, and CGPA rejection against MySQL; added focused controller tests.
- Built a same-origin student registration/login and profile frontend with secure cookie/CSRF API integration and responsive styling.
- Verified the browser flow from account creation through profile save and logout; removed the temporary test account.
- Added admin-only company-account provisioning and one-time initial-admin setup, plus role-based admin dashboard pages.
- Implemented admin placement-drive CRUD with transactional job-opening and CGPA-eligibility records, CSRF/role protection, and deletion conflicts for drives with applications.
- Added nullable `job_openings.salary_package` via `database/migrations/20261228_add_job_opening_salary_package.sql`; the migration was applied to the configured project database.

## Existing implementation

- Express server in `backend/server.js` serving the frontend at `/` and exposing `/api/test`.
- Express 5.3.0 listed in `backend/package.json`.
- `Frontend/` contains the student auth and profile interface, served from the Express app's same origin.
- `database/schema.sql` defines the initial relational design and was verified with 10 tables in MySQL.
- Backend modules are organized under `config`, `controllers`, `middleware`, and `routes`.
- `backend/server.js` loads `.env` from `backend/.env` and tests the MySQL pool before listening.
- `backend/routes/auth.js` exposes CSRF bootstrap, student registration, login, logout, and authenticated current-user routes.
- `backend/routes/students.js` exposes authenticated student-owned profile read and partial-update routes.
- JWTs are kept in short-lived HttpOnly cookies; `JWT_SECRET` is required, while `APP_ORIGIN` defaults to localhost in development and must be HTTPS in production.

## Schema assumptions

- One company login account is linked to each company profile in this MVP.
- One drive can contain multiple job openings; each opening can have one eligibility record.
- Student CGPA uses the confirmed 0-10 scale; placement eligibility thresholds must use the same scale.
- An eligibility record with no eligible-department rows has no department restriction.

## Pending

- Implement dedicated multi-opening/job management, richer eligibility criteria (including graduation year and departments), applications, and selection/placement result workflows.
