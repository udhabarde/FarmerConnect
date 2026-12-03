# Farmers Registration Portal (Spring Boot + React)

| Folder | What it is |
| --- | --- |
| `farmersApp/` | Spring Boot 4 backend (Java 21, Maven) - API on **http://localhost:8080** |
| `frontend-v2/` | React + Vite frontend - app on **http://localhost:5173** |
| `notes/` | Your original planning notes (moved out of `src/main/resources`) |

How it works: an applicant registers and confirms an OTP, the request is stored in **pg1** (documents in
**MongoDB**). An admin reviews it; on approval the data is copied to **masterDb** and a user ID plus
temporary password is created.

## 1. What you need installed

- **Java 21** (`java -version`)
- **Docker Desktop** (for the databases)
- **Node.js 20.19+ or 22+** (`node -v`)
- Maven is **not** needed - the project ships `mvnw`.

## 2. Databases (one-time setup)

The databases run in Docker containers - nothing is installed on your computer. You do not create any tables
or SQL scripts by hand: the app creates every table itself (Hibernate `ddl-auto=update`) and creates the admin
account on first start. You only need these three containers running.

**pg1 - temporary data for registration requests (and OTPs)**

```bash
docker run --name postgres-db \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=admin123 \
  -e POSTGRES_DB=mydatabase \
  -p 5432:5432 \
  -d postgres:latest
```

Open a SQL shell in it: `docker exec -it postgres-db psql -U admin -d mydatabase`

**Master database - approved users**

```bash
docker run --name masterDb \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=admin1234 \
  -e POSTGRES_DB=masterDb \
  -p 5433:5432 \
  -d postgres:latest
```

SQL shell: `docker exec -it masterDb psql -U admin -d masterDb`

**MongoDB - uploaded documents**

```bash
docker volume create mongodb-data

docker run --name mongodb-server \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=admin123 \
  -p 27017:27017 \
  -v mongodb-data:/data/db \
  -d mongo:latest
```

Port mapping is `[host port]:[container port]`, so the master database is reached on port **5433** from your
computer while Postgres listens on 5432 inside its container.

These ports are the project defaults, so every team member uses the same commands. If your own computer already
has PostgreSQL or MongoDB installed on the same ports, do **not** change the project - see section 9.

| Container | Host port | Database | User / password |
| --- | --- | --- | --- |
| postgres-db (pg1) | 5432 | `mydatabase` | `admin` / `admin123` |
| masterDb | 5433 | `masterDb` | `admin` / `admin1234` |
| mongodb-server | 27017 | `farmers_db` (created automatically) | `admin` / `admin123` |

These match the defaults in `application.properties`, so the backend needs no extra settings.

**Day to day**: run the `docker run` commands only once. Afterwards use
`docker start postgres-db masterDb mongodb-server` to start them and
`docker stop postgres-db masterDb mongodb-server` to stop them. Running `docker run` again fails with
"container name already in use".

## 3. Run the backend

```bash
cd springboot/farmersApp
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

Wait for `Started FarmersAppApplication`. The first run downloads dependencies, so it takes a few minutes.
On first start it creates the admin login: **user ID `admin`, password `admin123`**.

## 4. Run the frontend

```bash
cd springboot/frontend-v2
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` to the backend on port 8080, so there is nothing
to configure.

## 5. Try the whole flow

1. **New Registration** - fill the form (PAN like `ABCDE1234F`, IFSC like `SBIN0001234`, 6-digit pincode,
   9-18 digit account number). PDFs are optional, 3 MB max each.
2. **OTP** - SMS is off by default, so the OTP is only stored in the database. Read it with:
   ```bash
   docker exec -it postgres-db psql -U admin -d mydatabase -c "SELECT request_id, otp, status FROM otp ORDER BY id DESC LIMIT 5;"
   ```
   Enter that 4-digit code on the OTP page (valid for 5 minutes, 5 attempts).
3. **Login** (`/login`) as `admin` / `admin123` -> open the request -> **Approve**.
4. The approval screen shows the new **User ID** and **temporary password**. This is the only time the
   password is visible - note it down.
5. Log out and log in with those details. A farmer lands on the farmer dashboard: add products with a photo, edit
   them, view the profile and change the temporary password.

## 6. Tests

```bash
cd springboot/farmersApp
./mvnw test                                  # unit tests, no databases needed
RUN_INTEGRATION_TESTS=true ./mvnw test       # also boots the whole app (databases must be running)

cd ../frontend-v2
npm run lint
npm run build
```

## 7. Optional settings (environment variables)

Defaults work as-is for local development. Override any of these when needed:

| Variable | Default | Purpose |
| --- | --- | --- |
| `OTP_SMS_ENABLED` | `false` | `true` sends the OTP by AWS SNS (needs AWS credentials, a region and phone numbers like `+919876543210`) |
| `AWS_REGION`, `AWS_SNS_SMS_ENTITY_ID`, `AWS_SNS_SMS_TEMPLATE_ID` | `ap-south-1`, empty | SNS settings |
| `PG1_URL`, `PG1_USERNAME`, `PG1_PASSWORD` | see `application.properties` | pg1 connection |
| `MASTER_URL`, `MASTER_USERNAME`, `MASTER_PASSWORD` | see `application.properties` | masterDb connection |
| `MONGODB_URI`, `MONGODB_DATABASE` | see `application.properties` | MongoDB connection |
| `ADMIN_USERID`, `ADMIN_PASSWORD` | `admin` / `admin123` | admin account created on first start |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | origins allowed to call the API from a browser |
| `JPA_DDL_AUTO`, `JPA_SHOW_SQL` | `update`, `false` | Hibernate schema handling / SQL logging |

For a production build of the frontend, set `VITE_API_BASE_URL` (see `frontend-v2/.env.example`).

## 8. Troubleshooting

- **`database "..." does not exist`** - the container was created with a different `POSTGRES_DB`. Remove it
  (`docker rm -f postgres-db`) and create it again with the command in section 2.
- **`invalid value for parameter "TimeZone": "Asia/Calcutta"`** - your computer's time zone is India time,
  which Java reports under the old name `Asia/Calcutta`; current PostgreSQL rejects it. The app now switches
  to `Asia/Kolkata` (same zone) on startup, so this should not appear. If your own setup still sends it, start
  with `./mvnw spring-boot:run -Dspring-boot.run.jvmArguments="-Duser.timezone=Asia/Kolkata"`.
- **`container name ... is already in use`** - the container already exists; start it with
  `docker start <name>` instead of `docker run`.
- **Port already in use** - another Postgres/Mongo is using 5432 / 5433 / 27017 (typical on Windows when PostgreSQL or
  MongoDB is installed). See section 9 - no project file needs to change.
- **Registration fails after upgrading from the old code** - the old schema had a unique constraint on
  e-mail that blocked re-registration. For development data, delete the registration tables or recreate the
  pg1 container (`docker rm -f postgres-db`, then the `docker run` command again).
- **Start from scratch** - `docker rm -f postgres-db masterDb mongodb-server` and
  `docker volume rm mongodb-data`, then run the section 2 commands again.

## 9. Your computer already has PostgreSQL / MongoDB installed (common on Windows)

Symptoms: `database "mydatabase" does not exist`, or endless `Authentication failed` for MongoDB, even though the
Docker containers are running. The app connects to `localhost:5432` / `localhost:27017`, and the program installed
on Windows answers instead of the Docker container. You can check with `netstat -ano | findstr :5432` (two
`LISTENING` lines means two programs).

**Do not change the ports in the project** - it is shared with the team. Change only your own computer:

1. Run your Docker containers on other host ports. Only the number before the colon changes:
   ```powershell
   docker rm -f postgres-db mongodb-server
   docker run --name postgres-db -e POSTGRES_USER=admin -e POSTGRES_PASSWORD=admin123 -e POSTGRES_DB=mydatabase -p 5434:5432 -d postgres:latest
   docker run --name mongodb-server -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=admin123 -p 27018:27017 -v mongodb-data:/data/db -d mongo:latest
   ```
2. In `springboot/farmersApp`, copy the example settings file. This file stays on your computer (it is git-ignored):
   ```powershell
   cd springboot\farmersApp
   copy local.properties.example local.properties
   ```
3. Start the backend as usual from that folder: `.\mvnw spring-boot:run`

The app reads `local.properties` automatically, so there is nothing to set in PowerShell and it works in every
terminal window. Delete the file to go back to the standard ports.

(Alternative without a file: set the environment variables `PG1_URL` and `MONGODB_URI` instead.)
