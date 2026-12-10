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

## Existing implementation

- Express server in `backend/server.js` with `/` and `/api/test` routes.
- Express 5.3.0 listed in `backend/package.json`.
- Frontend files exist under `Frontend/`, but are empty.
- `database/schema.sql` defines the initial relational design and was verified with 10 tables in MySQL.
- Backend `config`, `controllers`, `middleware`, and `routes` directories exist, but are empty.
- `backend/server.js` loads `.env` from `backend/.env` and tests the MySQL pool before listening.

## Schema assumptions

- One company login account is linked to each company profile in this MVP.
- One drive can contain multiple job openings; each opening can have one eligibility record.
- CGPA values and minimums must use the same institutional scale. Its upper limit is not yet known.
- An eligibility record with no eligible-department rows has no department restriction.

## Pending

- Confirm the institution's CGPA scale before adding its upper bound to validation.
- Implement API modules, validation, authentication, and frontend integration.
- Add meaningful module tests and user-facing project documentation.
