# Submission Portal

A full-stack assignment submission portal with a Node.js/Express/MongoDB REST API (`backend/`) and a React/Vite web UI (`frontend/`).

## Folder Structure

```text
submission-portal/
├── .gitignore
├── README.md
├── backend/
│   ├── .env
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── config/db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Assignment.js
│   │   └── Submission.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── authorize.js
│   │   ├── validate.js
│   │   └── errorHandler.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── assignmentController.js
│   │   └── submissionController.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── assignments.js
│   └── postman/
│       ├── submission-portal.postman_collection.json
│       └── submission-portal.postman_environment.json
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js
        ├── styles.css
        └── components/
            ├── AuthForm.jsx
            ├── AssignmentModal.jsx
            └── SubmissionsModal.jsx
```

## Tech Stack

- **Backend**: Node.js, Express.js, MongoDB + Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `dotenv`, `cors`
- **Frontend**: React 19, Vite 6 (proxying `/api` to `http://localhost:5000`)

## Setup & Run

### 1. Backend (`backend/`)
```bash
cd backend
npm install
```
Configure `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/submission_portal
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
```
Seed the faculty account (`FAC001` / `Faculty@123`) and start the API server:
```bash
npm run seed
npm run dev
```

### 2. Frontend (`frontend/`)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Environment Variables (`backend/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | HTTP port the Express server listens on |
| `NODE_ENV` | No | `development` | Environment mode (`development` includes error stack traces) |
| `MONGO_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret key used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |

## API Endpoints

### Health & Authentication (`/api/auth`)
| Method | Path | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify server health |
| `POST` | `/api/auth/register` | Public | Register a new `student` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT (`id`, `role`) |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `PUT` | `/api/auth/me` | Authenticated | Update current user `name` or `password` |

### Assignments & Submissions (`/api/assignments`)
All routes require `Authorization: Bearer <token>`.

| Method | Path | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/assignments` | Authenticated | List all assignments (optional `?status=open\|closed`) |
| `POST` | `/api/assignments` | `faculty` | Create a new assignment |
| `GET` | `/api/assignments/:id` | Authenticated | Get a single assignment by ID |
| `PUT` | `/api/assignments/:id` | Owner `faculty` | Update an assignment |
| `DELETE` | `/api/assignments/:id` | Owner `faculty` | Delete an assignment and its submissions |
| `POST` | `/api/assignments/:id/submissions` | `student` | Submit or resubmit work (`content`, optional `fileUrl`) |
| `GET` | `/api/assignments/:id/submissions` | `faculty` | List all submissions for an assignment |
| `GET` | `/api/assignments/submissions/me` | `student` | List all submissions by the logged-in student |
| `GET` | `/api/assignments/submissions/:submissionId` | Owner `student`, `faculty` | Get a single submission by ID |
| `PATCH` | `/api/assignments/submissions/:submissionId/grade` | `faculty` | Grade a submission (`score`, optional `feedback`) |

## The Three Business Rules

1. **Access Rule**: Protected routes verify the JWT (`401` if missing/invalid), and role-restricted routes enforce `authorize('faculty')` or `authorize('student')` (`403` otherwise). Public registration only creates `student` accounts.
2. **Limit / Deadline Rule**: `submitAssignment` checks `new Date() > assignment.deadline` before any write and rejects late submissions with `403`.
3. **Data Rule**: `Submission` has a unique compound index `{ assignment: 1, student: 1 }`. `submitAssignment` uses `findOneAndUpdate` with `upsert: true`, returning `201` on initial submission and `200` on resubmission (keeping the same `_id`).

## Postman Collection

Import both files from `backend/postman/` into Postman, select the **Submission Portal Local** environment, and run **Submission Portal API** in the Collection Runner.
