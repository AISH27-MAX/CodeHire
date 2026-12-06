# CodeHire — AI-Powered Coding Assessment Platform

Full-stack technical screening platform allowing recruiters to create timed coding assessments and candidates to write, test, and submit code with automated test-case evaluation and AI complexity feedback.

## Tech Stack
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose
- **Authentication:** JWT (JSON Web Tokens), bcryptjs, Role-Based Access Control (`recruiter` / `candidate`)
- **Frontend (Week 2):** React, Monaco Editor

## Backend API Endpoints
- `POST /api/auth/register` & `POST /api/auth/login` — User registration & JWT login
- `GET / POST / PUT / DELETE /api/questions` — Coding question CRUD (Recruiter-protected writes)
- `GET / POST / DELETE /api/assessments` — Assessment management (hides private test cases from candidates)
- `POST /api/submissions` & `GET /api/submissions/my` — Candidate code submissions & history
- `GET /api/submissions/assessment/:id` — Recruiter submission review