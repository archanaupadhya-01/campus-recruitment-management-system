# Campus Recruitment Management System

A full-stack web application to manage campus recruitment activities, company details, job openings, student applications, and placement results.

## Synthetic sample data

Some local environments include fictional student and company accounts, recruitment drives, applications, and announcements for demonstration and testing. These records use reserved `.test` domains and do not represent real students, company partnerships, or recruitment activity. Keep local credentials private and do not present sample records as real.

## Backend authentication

The backend uses short-lived (15-minute) HS256 JWTs in `HttpOnly`, `SameSite=Strict` cookies. The token is not returned in JSON or exposed to frontend JavaScript. Mutating authentication requests require the configured `Origin` and a signed CSRF token sent in both the CSRF cookie and the `X-CSRF-Token` header.

Public registration is limited to student accounts. Registration inserts the `users` and `student_profiles` rows in one transaction. The first admin must be created with the one-time local setup command below; there is no public admin-registration endpoint. Existing admins can provision company login accounts with `POST /api/auth/company-accounts`; the endpoint requires an authenticated admin, the configured `Origin`, and a valid CSRF token. It accepts only `email` and `password`, assigns the `company` role server-side, and stores a bcrypt password hash. This creates the login account; the company user can create its company profile separately. Authentication rechecks `is_active` in MySQL for every protected request. No database migration is required for authentication.

### Initial administrator setup

Run this command from the `backend` directory on a trusted machine with access to the project database:

```powershell
node scripts/setupInitialAdmin.js
```

The command prompts for the admin email and password; password characters are masked. It creates an account only if no admin exists, assigns the `admin` role itself, and serializes concurrent setup attempts with a MySQL advisory lock. It is a local CLI tool, not a public API endpoint. Once an admin exists, further setup attempts are refused.

### Local configuration

Copy `backend/.env.example` to `backend/.env` if needed, preserve the existing MySQL settings, and set `JWT_SECRET` to a random value of at least 32 bytes. Generate one from the repository root with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `APP_ORIGIN` to the exact browser origin that will call the API. It defaults to `http://localhost:3000` for local development. A frontend on a different port is supported when it uses the same site/host and `APP_ORIGIN` is set to its exact origin. In production, set an HTTPS origin; cookies become `Secure` when the configured origin is HTTPS. Keep `.env` local and never commit it.

### Browser API flow

1. Call `GET /api/auth/csrf` with credentials included. Keep the returned `data.csrfToken` in memory.
2. Send `POST /api/auth/register` with JSON fields `email`, `password`, `first_name`, and `last_name`; include credentials, the configured `Origin`, and `X-CSRF-Token`. Use passwords of at least 12 characters and no more than 72 UTF-8 bytes.
3. An authenticated admin can provision a company login with `POST /api/auth/company-accounts` and JSON fields `email` and `password`. Use the same credentials, `Origin`, and CSRF header requirements. The endpoint returns `409` if the email is already registered; clients cannot choose the account role.
4. Send `POST /api/auth/login` with `email` and `password`, credentials, the configured `Origin`, and the CSRF header. The response sets the HttpOnly JWT cookie and returns a fresh CSRF token.
5. Call protected endpoints such as `GET /api/auth/me` with credentials included. Student and company operations are restricted by the shared role-authorization middleware.
6. Send `POST /api/auth/logout` with credentials, the configured `Origin`, and the current CSRF header to clear both cookies.

In browser `fetch` calls, use `credentials: 'include'` and send the CSRF value in `X-CSRF-Token` for POST, PUT, PATCH, and DELETE requests.

### Local web app

The Express server serves the frontend from the same origin as the API. After setting the local backend environment, start it from the `backend` directory:

```powershell
npm start
```

Open `http://localhost:3000` in a browser. Create a student account, sign in, and update the profile from the page. Serving the frontend and API from one origin keeps the HttpOnly authentication cookie same-origin and avoids extra CORS configuration.

### Student profile API

The authenticated student can read their own profile with `GET /api/students/me` and partially update it with `PATCH /api/students/me`. Profile updates require the trusted `Origin` and CSRF header. No user ID is accepted, and only the profile owner can access the route.

The patch body accepts `firstName`, `lastName`, `studentNumber`, `phone`, `departmentId`, `degreeProgram`, `graduationYear`, and `cgpa`. Optional fields can be cleared with `null`; blank optional text is also stored as `null`. CGPA must be between 0.00 and 10.00 with at most two decimal places. Unknown fields (including account roles) are rejected.

Example:

```json
{
  "studentNumber": "STU-2027-001",
  "departmentId": 2,
  "degreeProgram": "Computer Science",
  "graduationYear": 2027,
  "cgpa": 9.25
}
```

### Admin placement drive API

Placement drive management endpoints require an authenticated admin. Mutating requests also require the configured `Origin` and CSRF header. The admin dashboard supports one job role per managed drive:

- `GET /api/placement-drives` lists all drives for admins and only published, open drives for students.
- `GET /api/placement-drives/:id` gets a drive with company and job details for admins.
- `POST /api/placement-drives` creates a drive, job opening, and minimum-CGPA criterion in one transaction.
- `PUT /api/placement-drives/:id` updates those related records transactionally.
- `DELETE /api/placement-drives/:id` removes drives only when they have no applications; otherwise it returns `409 Conflict`.

Create and update requests accept `companyId`, `jobRole`, `description`, `employmentType` (`internship`, `full_time`, or `contract`), `minimumCgpa`, `applicationDeadline` (`YYYY-MM-DDTHH:mm`), and optional `salaryPackage`. Company choices come from admin-only `GET /api/companies`. The package is stored as a display value such as `12 LPA`.

Company users can view only their own drives with `GET /api/companies/me/placement-drives`. Company users cannot create, update, or delete placement drives.

Before using placement drives on a database created from an earlier schema, run `database/migrations/20261228_add_job_opening_salary_package.sql` once in MySQL Workbench or the MySQL client. New database installations get the same nullable `salary_package` column from `database/schema.sql`.

### Backend tests

From the `backend` directory, run:

```powershell
npm test
```
# Render deployment

The repository includes a Render Blueprint configured to build and start the Express app from `backend/`. In Render, create a Blueprint from this GitHub repository and provide the external MySQL `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`, plus `APP_ORIGIN` set to the deployed HTTPS origin. Render generates `JWT_SECRET`; the Blueprint enables verified MySQL TLS by default. If the database provider requires a private CA, add its PEM certificate as `DB_SSL_CA` in the Render environment settings.

The frontend and API use the same Render service by default. Set `PUBLIC_API_BASE_URL` only when the API is served from a separate HTTPS origin. No schema migration, reset, or seed runs during deployment.
