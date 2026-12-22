# Submission Portal API

A RESTful assignment submission portal backend built for managing coursework, enforcing role-based permissions, validating submission deadlines, and handling idempotent student submissions.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) & `bcryptjs` password hashing
- **Validation**: `express-validator` & `mongoose.isValidObjectId`
- **Configuration**: `dotenv` & `cors`

## Setup Steps

1. **Install dependencies**
   ```bash
   cd submission-portal
   npm install
   ```

2. **Configure environment variables**
   Create or update `.env` in `submission-portal/`:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGO_URI=mongodb://127.0.0.1:27017/submission_portal
   JWT_SECRET=your_long_random_secret_key
   JWT_EXPIRES_IN=7d
   ```

3. **Seed the faculty account**
   Public registration only creates `student` accounts. Seed the initial `faculty` account with:
   ```bash
   npm run seed
   ```
   *(Default seeded credentials: `faculty@portal.edu` / `Faculty@123`, configurable via `SEED_FACULTY_*` env vars.)*

4. **Start the server**
   ```bash
   # Development (with nodemon)
   npm run dev

   # Production
   npm start
   ```

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | HTTP port the Express server listens on |
| `NODE_ENV` | No | `development` | Environment mode (`development` includes error stack traces) |
| `MONGO_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret key used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |

## Data Models

### `User` (`models/User.js`)
- `name` (`String`, required, 2–100 chars)
- `email` (`String`, required, unique, lowercase)
- `password` (`String`, required, min 6 chars, hashed via `pre('save')` hook, `select: false`)
- `role` (`String`, enum: `'student' | 'faculty' | 'admin'`, default `'student'`)
- `comparePassword(candidatePassword)` instance method

### `Assignment` (`models/Assignment.js`)
- `title` (`String`, required, 3–150 chars)
- `description` (`String`, required, max 5000 chars)
- `deadline` (`Date`, required)
- `maxScore` (`Number`, default `100`, 1–1000)
- `status` (`String`, enum: `'open' | 'closed'`, default `'open'`)
- `createdBy` (`ObjectId` ref `User`, required)

### `Submission` (`models/Submission.js`)
- `assignment` (`ObjectId` ref `Assignment`, required)
- `student` (`ObjectId` ref `User`, required)
- `content` (`String`, max 10000 chars)
- `fileUrl` (`String`, valid URL)
- `status` (`String`, enum: `'submitted' | 'late' | 'graded'`, default `'submitted'`)
- `submittedAt` (`Date`)
- `score` (`Number`, min `0`)
- `feedback` (`String`, max 2000 chars)
- `gradedBy` (`ObjectId` ref `User`)
- `gradedAt` (`Date`)
- Compound unique index: `{ assignment: 1, student: 1 }`

## API Endpoints

### Health & Authentication

| Method | Path | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify server health |
| `POST` | `/api/auth/register` | Public | Register a new `student` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT (`id`, `role`) |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `PUT` | `/api/auth/me` | Authenticated | Update current user `name` or `password` |

### Assignments & Submissions

All `/api/assignments` endpoints require `Authorization: Bearer <token>`.

| Method | Path | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/assignments` | Authenticated | List all assignments (optional `?status=open\|closed`) |
| `POST` | `/api/assignments` | `faculty`, `admin` | Create a new assignment |
| `GET` | `/api/assignments/:id` | Authenticated | Get a single assignment by ID |
| `PUT` | `/api/assignments/:id` | Owner `faculty`, `admin` | Update an assignment |
| `DELETE` | `/api/assignments/:id` | Owner `faculty`, `admin` | Delete an assignment and its submissions |
| `POST` | `/api/assignments/:id/submissions` | `student` | Submit or resubmit work (`content` and/or `fileUrl`) |
| `GET` | `/api/assignments/:id/submissions` | Authenticated | `faculty`/`admin` see all; `student` sees own |
| `GET` | `/api/assignments/submissions/me` | `student` | List all submissions by the logged-in student |
| `GET` | `/api/assignments/submissions/:submissionId` | Owner `student`, `faculty`, `admin` | Get a single submission by ID |
| `PATCH` | `/api/assignments/submissions/:submissionId/grade` | `faculty`, `admin` | Grade a submission (`score`, optional `feedback`) |

## The Three Business Rules

1. **Access Rule (`middleware/auth.js` & `middleware/authorize.js`)**
   - Every protected route requires a valid `Bearer <token>` JWT (`401` if missing, malformed, or expired).
   - Role-restricted routes enforce `authorize(...allowedRoles)` (`403` for unauthorized roles). Only `faculty` (or `admin`) can create, update, delete, or grade assignments, while only `student` accounts can submit work. Public registration always assigns `role: 'student'`.

2. **Limit / Deadline Rule (`controllers/submissionController.js`)**
   - Before accepting a submission, the server checks `new Date() > assignment.deadline`. If the deadline has passed (or the assignment status is `'closed'`), the request is rejected (`403` for past deadline, `400` for closed status).

3. **Data Rule (`models/Submission.js` & `controllers/submissionController.js`)**
   - `Submission` enforces a compound unique index on `{ assignment: 1, student: 1 }`.
   - `submitAssignment` uses `Submission.findOneAndUpdate(..., { upsert: true, new: true })`, ensuring each student has at most one submission per assignment: initial submission returns `201`, and resubmission overwrites the same document (`_id` preserved) and returns `200`.

## Running the Postman Collection

1. Open Postman and click **Import**.
2. Import both files from `submission-portal/postman/`:
   - `submission-portal.postman_collection.json`
   - `submission-portal.postman_environment.json`
3. Select the **Submission Portal Local** environment in the top-right dropdown.
4. Ensure MongoDB is running, `npm run seed` has been executed, and `npm run dev` is active.
5. Open the **Submission Portal API** collection and click **Run** (Collection Runner) to execute all 14 requests in order across the `Auth`, `Assignments`, and `Submissions` folders.
