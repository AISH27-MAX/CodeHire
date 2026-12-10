# CodeHire — AI-Powered Coding Assessment Platform

Full-stack technical screening platform allowing recruiters to create timed coding assessments and candidates to write, test, and submit code with automated test-case evaluation and AI complexity feedback.

## Pointers
- **GitHub Repository:** https://github.com/AISH27-MAX/CodeHire
- **Live Application:** https://code-hire-one.vercel.app/login
- **Backend Health Check:** https://codehire-api.onrender.com/api/health
- **Recruiter Demo:** `recruiter@codehire.com` / `Password123`
- **Candidate Demo:** `candidate@codehire.com` / `Password123`

## Tech Stack
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose
- **Authentication:** JWT (JSON Web Tokens), bcryptjs, Role-Based Access Control (`recruiter` / `candidate`)
- **Frontend:** React, React Router, Vite, Monaco Editor
- **Code Execution:** Judge0 API with local JavaScript/Python fallback
- **AI Review:** Gemini API for complexity, correctness, code quality, and hiring feedback

## Platform Features
- Recruiters can create coding questions and timed assessments
- Candidates can run code against visible test cases before submitting
- Submissions are graded against hidden and visible test cases
- Recruiters can review scores and generate AI feedback
- JWT authentication and recruiter/candidate route protection

## Local Development
```bash
npm install
npm start

cd client
npm install
npm run dev
```

Create a root `.env` with the backend environment variables:
- `MONGO_URI`
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `FRONTEND_URL`
- `PORT` (optional)

## Backend API Endpoints
- `POST /api/auth/register` & `POST /api/auth/login` — User registration & JWT login
- `GET / POST / PUT / DELETE /api/questions` — Coding question CRUD (Recruiter-protected writes)
- `GET / POST / DELETE /api/assessments` — Assessment management (hides private test cases from candidates)
- `POST /api/submissions/run` — Run code against visible test cases
- `POST /api/submissions` — Submit and automatically grade an assessment
- `POST /api/submissions/:id/ai-review` — Generate or refresh AI submission review
- `GET /api/submissions/assessment/:assessmentId` — Recruiter submission review
