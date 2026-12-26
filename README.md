# 🚀 InterviewNest — AI-Powered Video Interview Platform

\<p align="center">
&#x20; \<strong>Practice Smarter. Interview Better. Hire Faster.\</strong>
\</p>

\<p align="center">   An intelligent interview ecosystem connecting candidates and recruiters through AI-powered interviews, real-time video communication, facial analysis, and personalized career guidance. \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)" />   \<img src="[https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=node.js&logoColor=white](https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge\&logo=node.js\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white](https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge\&logo=mongodb\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/AI-Powered-purple?style=for-the-badge](https://img.shields.io/badge/AI-Powered-purple?style=for-the-badge)" /> \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/Status-Active-success?style=flat-square](https://img.shields.io/badge/Status-Active-success?style=flat-square)" />   \<img src="[https://img.shields.io/badge/Platform-Web-blue?style=flat-square](https://img.shields.io/badge/Platform-Web-blue?style=flat-square)" />   \<img src="[https://img.shields.io/badge/License-Add%20Your%20License-lightgrey?style=flat-square](https://img.shields.io/badge/License-Add%20Your%20License-lightgrey?style=flat-square)" /> \</p>

---

## 📌 Overview

**InterviewNest** is an AI-powered video interview platform designed to transform how candidates prepare for interviews and how recruiters evaluate potential employees.

The platform combines artificial intelligence, real-time communication, facial analysis, and career development resources into one integrated ecosystem.

Whether you're a candidate preparing for your next opportunity or a recruiter evaluating talent, InterviewNest provides tools to make the interview experience smarter, more interactive, and more effective.

## ✨ Key Features

### 👨‍💻 Candidate Experience

- **AI Mock Interviews:** Practice interviews with AI-generated questions and feedback.
- **Recruiter-Assigned Interviews:** Participate in interviews assigned by recruiters.
- **AI Avatar Interviews:** Optional AI avatar integration for a more interactive interview experience.
- **Interview Reports:** Review interview performance and AI-generated insights.
- **Facial Analysis:** Face-related analysis using computer vision technologies.
- **Learning Resources:** Access mentorship, study materials, and interview preparation resources.
- **Career Roadmap:** Follow a structured roadmap to improve interview readiness.

### 🏢 Recruiter Experience

- **Dedicated Recruiter Dashboard:** Manage recruiter activities through a separate dashboard.
- **Candidate Interaction:** Connect with candidates through live video interviews.
- **Interview Assignments:** Assign interviews to candidates.
- **Interview Management:** Organize and manage interview-related activities.
- **AI-Powered Evaluation:** Leverage AI interview reports to support candidate assessment.

### 🎥 Real-Time Communication

- Live video calls between candidates and recruiters.
- WebRTC-based peer-to-peer communication.
- Socket.IO-powered real-time signaling and communication.
- Twilio integration to help establish connections across different networks.

### 🤖 AI & Computer Vision

- AI-powered interview experiences using Groq.
- Optional avatar integration using LiveAvatar.
- Facial analysis using MediaPipe and face-api.js.
- AI-generated interview insights and reports.

---

## 🛠️ Technology Stack

| Layer                   | Technologies                 |
| ----------------------- | ---------------------------- |
| Frontend                | React 19, Vite, React Router |
| Backend                 | Node.js, Express.js          |
| Database                | MongoDB, Mongoose            |
| Real-Time Communication | Socket.IO, WebRTC            |
| Artificial Intelligence | Groq API                     |
| AI Avatar               | LiveAvatar                   |
| Computer Vision         | MediaPipe, face-api.js       |
| Video Connectivity      | Twilio                       |
| Deployment              | Render                       |

### 💻 Technologies & Tools

\<p>
&#x20; \<img src="[https://skillicons.dev/icons?i=react,vite,nodejs,express,mongodb,js,html,css,git,github](https://skillicons.dev/icons?i=react,vite,nodejs,express,mongodb,js,html,css,git,github)" />
\</p>

---

## 🏗️ Application Architecture

```text
                  ┌─────────────────────────┐
                  │      InterviewNest      │
                  │       Web Platform      │
                  └────────────┬────────────┘
                               │
                  ┌────────────┴────────────┐
                  │                         │
           ┌──────▼──────┐          ┌───────▼──────┐
           │  Candidate  │          │  Recruiter   │
           │  Dashboard  │          │  Dashboard   │
           └──────┬──────┘          └───────┬──────┘
                  │                         │
                  └────────────┬────────────┘
                               │
                    ┌──────────▼──────────┐
                    │   Express Backend   │
                    │    Node.js APIs     │
                    └──────────┬──────────┘
                               │
          ┌────────────────────┼────────────────────┐
          │                    │                    │
   ┌──────▼──────┐     ┌───────▼──────┐     ┌───────▼──────┐
   │  MongoDB    │     │  AI Services │     │ Real-Time    │
   │  Database   │     │  Groq /      │     │ WebRTC /     │
   │             │     │  LiveAvatar  │     │ Socket.IO    │
   └─────────────┘     └──────────────┘     └──────────────┘
```

---

## 🚀 Getting Started

Follow these steps to run InterviewNest locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) — Version 20.19+ or 22.12+
- [MongoDB](https://www.mongodb.com/) — Local installation or MongoDB Atlas
- [Git](https://git-scm.com/)
- npm (included with Node.js)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/interviewnest.git
cd interviewnest
```

### 2. Configure the Backend

```bash
cd Backend
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure the required environment variables inside `.env`.

Start the backend:

```bash
npm run dev
```

Backend API:

```text
http://localhost:7000
```

### 3. Configure the Frontend

Open a new terminal:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Start the frontend:

```bash
npm run dev
```

### 4. Open the Application

Visit:

```text
http://localhost:4500
```

Your InterviewNest application should now be running locally.

---

## 🔐 Environment Configuration

### Backend Environment Variables

Create `Backend/.env`:

| Variable                | Description                              | Required        |
| ----------------------- | ---------------------------------------- | --------------- |
| `MONGODB_URI`           | MongoDB connection string                | Yes             |
| `JWT_SECRET`            | Authentication and token security secret | Yes             |
| `RECRUITER_SIGNUP_CODE` | Recruiter registration code              | Yes             |
| `CORS_ORIGINS`          | Allowed frontend origins                 | Yes             |
| `GROQ_API_KEY`          | Groq API authentication key              | For AI features |
| `GROQ_MODEL`            | Groq model configuration                 | For AI features |
| `LIVEAVATAR_API_KEY`    | LiveAvatar API key                       | Optional        |
| `LIVEAVATAR_AVATAR_ID`  | Selected avatar ID                       | Optional        |
| `EMAIL_USER`            | Email account username                   | Optional        |
| `EMAIL_PASS`            | Email account password/app password      | Optional        |
| `TWILIO_ACCOUNT_SID`    | Twilio account identifier                | Optional        |
| `TWILIO_API_KEY`        | Twilio API key                           | Optional        |
| `TWILIO_API_SECRET`     | Twilio API secret                        | Optional        |

### Frontend Environment Variables

Create `frontend/.env`:

| Variable           | Description                               |
| ------------------ | ----------------------------------------- |
| `VITE_BACKEND_URL` | Backend API base URL                      |
| `VITE_SITE_URL`    | Public frontend URL for production builds |

> 🔒 **Security Note:** Never upload `.env` files, API keys, database credentials, JWT secrets, or private configuration values to GitHub.

---

## 🧪 Running Tests

### Backend Tests

```bash
cd Backend
npm test
```

### Frontend Tests

```bash
cd frontend
npm test
```

---

## ☁️ Deployment — Render

InterviewNest can be deployed using a Render Web Service.

### Deployment Configuration

| Setting        | Value                        |
| -------------- | ---------------------------- |
| Service Type   | Web Service                  |
| Root Directory | Repository root              |
| Build Command  | See below                    |
| Start Command  | `npm start --prefix Backend` |

**Build Command:**

```bash
npm install --include=dev --prefix frontend &&
npm run build --prefix frontend &&
npm install --prefix Backend
```

**Start Command:**

```bash
npm start --prefix Backend
```

### Production Environment

Configure:

- `NODE_ENV=production`
- All required backend environment variables.
- Both frontend environment variables.
- MongoDB Atlas connection string.
- Correct production CORS origins.

**Important:** The backend's `server.js` must serve the compiled `frontend/dist` directory.

**Render Free Plan Limitations:**

- Services may sleep after periods of inactivity.
- SMTP email delivery is blocked on the free plan.

---

## 📂 Project Structure

```text
InterviewNest/
│
├── Backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── .env.example
│   └── ...
│
├── .gitignore
└── README.md
```

*The directory structure above is a simplified overview.*

---

## 🎯 Project Goals

InterviewNest aims to bring interview preparation, recruitment, and career development together through an AI-powered platform.

Its primary goals are:

- Make interview preparation more accessible.
- Help candidates improve their interview skills.
- Simplify recruiter-candidate interactions.
- Introduce AI into interview practice and evaluation.
- Support continuous learning and career growth.

---

## 👨‍💻 Author

\<p align="center">
&#x20; \<strong>Er. Pankaj Kumar\</strong>\<br/>
&#x20; Full Stack Developer | Software Engineer | AI Enthusiast
\</p>

\<p align="center">
&#x20; \<a href="[https://github.com/pankajkumar952](https://github.com/pankajkumar952)">
&#x20;   \<img src="[https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge\&logo=github)" />
&#x20; \</a>
&#x20; \<a href="[https://www.linkedin.com/in/pankaj-kumar-0b82a8238/](https://www.linkedin.com/in/pankaj-kumar-0b82a8238/)">
&#x20;   \<img src="[https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge\&logo=linkedin)" />
&#x20; \</a>
\</p>

\<p align="center">
&#x20; \<i>Designed and developed with passion by Er. Pankaj Kumar.\</i>
\</p>

---

\<p align="center">
&#x20; ⭐ If you find InterviewNest interesting, consider giving this repository a star!
\</p>

\<p align="center">
&#x20; \<strong>InterviewNest — Your Next Opportunity Starts Here. 🚀\</strong>
\</p>
