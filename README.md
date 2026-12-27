# Campus Recruitment Management System

A full-stack web application to manage campus recruitment activities, company details, job openings, student applications, and placement results.

## Backend authentication

The backend uses short-lived (15-minute) HS256 JWTs in `HttpOnly`, `SameSite=Strict` cookies. The token is not returned in JSON or exposed to frontend JavaScript. Mutating authentication requests require the configured `Origin` and a signed CSRF token sent in both the CSRF cookie and the `X-CSRF-Token` header.

Public registration is limited to student accounts. Registration inserts the `users` and `student_profiles` rows in one transaction. Admin accounts must be provisioned separately; there is no public admin-registration endpoint. Authentication rechecks `is_active` in MySQL for every protected request. No database migration is required for authentication.

### Local configuration

Copy `backend/.env.example` to `backend/.env` if needed, preserve the existing MySQL settings, and set `JWT_SECRET` to a random value of at least 32 bytes. Generate one from the repository root with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `APP_ORIGIN` to the exact browser origin that will call the API. It defaults to `http://localhost:3000` for local development. A frontend on a different port is supported when it uses the same site/host and `APP_ORIGIN` is set to its exact origin. In production, set an HTTPS origin; cookies become `Secure` when the configured origin is HTTPS. Keep `.env` local and never commit it.

### Browser API flow

1. Call `GET /api/auth/csrf` with credentials included. Keep the returned `data.csrfToken` in memory.
2. Send `POST /api/auth/register` with JSON fields `email`, `password`, `first_name`, and `last_name`; include credentials, the configured `Origin`, and `X-CSRF-Token`. Use passwords of at least 12 characters and no more than 72 UTF-8 bytes.
3. Send `POST /api/auth/login` with `email` and `password`, credentials, the configured `Origin`, and the CSRF header. The response sets the HttpOnly JWT cookie and returns a fresh CSRF token.
4. Call protected endpoints such as `GET /api/auth/me` with credentials included. Use the `student` role on student-only endpoints; future role-protected routes should use the shared authorization middleware.
5. Send `POST /api/auth/logout` with credentials, the configured `Origin`, and the current CSRF header to clear both cookies.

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

### Backend tests

From the `backend` directory, run:

```powershell
npm test
```
