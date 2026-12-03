# What was improved

Scope: bug fixes, security and cleanup of the **existing** features only - no new features.

## Backend (`farmersApp`)

**Fixed - the project did not compile**
- `AuthController` used `FarmerProfileResponse`, `PasswordChangeRequest`, `PasswordChangeResponse`,
  `getFarmerProfile()` and `changePassword()`, which were never committed. They now exist, so the two
  endpoints already declared in the controller (`GET /api/v1/auth/profile`, `PUT /api/v1/auth/password`) work.
- `AppUser.password` had been renamed from `hashedPassword` by the last commit while the services and tests
  still used `hashedPassword`; the name is restored (database column unchanged).

**Fixed - security**
- `GET /request`, `GET /request/{id}`, `GET /request/pending` and `DELETE /request/{id}` were open to anyone
  (full names, PAN, bank account numbers, delete). They moved under `/api/v1/admin/requests...`, which needs
  an admin login.
- Registration accepted `role=ADMIN`; only FARMER, USER and DELIVERY are allowed now.
- The client could send its own `panDocumentId` / `bankDocumentId`; the server ignores them.
- Uploaded "PDFs" were only checked by file name / content type. The file content must now really be a PDF.
- `POST /verify-otp` no longer returns the whole registration (bank details) to an anonymous caller.
- The default admin password is now stored hashed. Passwords, DB credentials and the Mongo URI can be set by
  environment variables.
- CORS is configured (needed for a production frontend build); preflight requests are no longer rejected.

**Fixed - bugs**
- Last name, state, city and pincode were never saved (Java fields were `LastName`, `State`... so the JSON names
  did not match). Fields are camelCase now, as is `requestId` (was the typo `requesId`; DB column unchanged).
- Rejected / failed applicants could not register again because e-mail was unique in the database; duplicates
  are now only blocked for active requests, with a clear message instead of a 500 error.
- Downloading a document loaded every PDF in MongoDB into memory; it now queries by request ID and type.
- Documents uploaded for a registration that then failed were left behind; both files are validated before
  anything is stored and are cleaned up on failure.
- OTP: the request is failed immediately after the 5th wrong attempt, and the "expired/exceeded" check no
  longer relies on matching words in a message.
- Errors now return JSON `{"success": false, "message": "..."}` (404/409/413 instead of a bare 500).
- `otp.sms.enabled` defaulted to `true`, which broke registration without AWS; it defaults to `false`.
- Reference ids (`ADDR-...`) are random instead of time based.

**Fixed - startup on machines set to India time**
- The JDBC driver sends the JVM time zone to PostgreSQL; the old name `Asia/Calcutta` is rejected, so the app
  could not connect. `FarmersAppApplication` now uses `Asia/Kolkata` (the same zone) when it sees that name.

**Improved**
- Server-side validation of the registration form (PAN, IFSC, pincode, phone, e-mail, account number).
- Constructor injection instead of field injection, SLF4J logging instead of `System.out`, removed dead code,
  renamed `RegistartionRequest` -> `RegistrationRequest`, cleaned `pom.xml`, moved `scratch.txt` /
  `promptsIdes.txt` out of `src/main/resources` (they were packaged into the jar).
- Tests: new tests for validation, PDF checking, password change and the interceptor; the full-context test
  only runs with `RUN_INTEGRATION_TESTS=true` because it needs running databases.

## Frontend (`frontend-v2`)

- The form sent and read `LastName`, `State`, `City`, `Pincode` and `requesId`; it now matches the backend.
- After approving a request the admin never saw the generated User ID and temporary password, so the
  applicant could never log in. They are now shown (once) on the approval screen.
- `/admin` pages are protected (redirect to login, session-expired handling, farmers cannot open them).
- The "PAN already exists" check wrongly blocked REJECTED / FAILED applicants.
- Decisions are only offered for OTP-verified requests, matching the backend rule.
- Document buttons were never disabled while downloading (state key mismatch).
- One API layer with real error messages from the server, instead of ignoring HTTP errors.
- Client-side validation matching the backend; shared form components replace repeated inline styles.
- Lint: 0 warnings, 0 errors (was 11 warnings and 1 error). Page title, README and `.env.example` updated.

## UI refresh and farmer dashboard (second round)

Scope: a new look for every page, and a dashboard for logged-in members built only on APIs that already exist
(`/auth/profile`, `/auth/password`, `/products`). No backend changes.

- New design: field-green and marigold on a sage background, Bitter + Hind fonts bundled with the app, shared
  header, responsive layouts, visible keyboard focus, reduced-motion support.
- Farmer dashboard (`/dashboard`): overview with totals, "My products" (crate-label cards with the photo, search and
  category filter), add / edit product with photo upload, profile, change password.
- Buyers and delivery partners get the same dashboard shell with profile and password pages.
- Admin pages, registration, OTP and status pages use the same design; the registration form is grouped into
  sections and the role names are readable.

Not built, because the backend has no support for it yet: deleting a product, orders and shipping.
