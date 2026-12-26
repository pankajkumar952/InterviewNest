# 🚀 InterviewNest — AI-Powered Video Interview Platform

\<p align="center">
&#x20; \<strong>Practice Smarter. Interview Better. Hire Faster.\</strong>
\</p>

\<p align="center">
&#x20; An AI-powered interview platform connecting candidates and recruiters through intelligent mock interviews, real-time video communication, facial analysis, and personalized career development.
\</p>

\<p align="center">
&#x20; \<a href="[https://github.com/pankajkumar952/InterviewNest](https://github.com/pankajkumar952/InterviewNest)">
&#x20;   \<img src="[https://img.shields.io/badge/Project-InterviewNest-blueviolet?style=for-the-badge](https://img.shields.io/badge/Project-InterviewNest-blueviolet?style=for-the-badge)" />
&#x20; \</a>
&#x20; \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)" />
&#x20; \<img src="[https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=node.js&logoColor=white](https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge\&logo=node.js\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white](https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge\&logo=mongodb\&logoColor=white)" />
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/AI-Powered-purple?style=flat-square](https://img.shields.io/badge/AI-Powered-purple?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/Platform-Web-blue?style=flat-square](https://img.shields.io/badge/Platform-Web-blue?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/License-0BSD-success?style=flat-square](https://img.shields.io/badge/License-0BSD-success?style=flat-square)" />
\</p>

---

## 📌 Overview

**InterviewNest** is a full-stack AI-powered video interview platform built to simplify interview preparation and recruitment.

It provides separate experiences for candidates and recruiters, combining AI-driven interviews, live video communication, facial analysis, and career development resources in one platform.

Candidates can practice interviews, participate in recruiter-assigned sessions, review interview reports, and improve their skills. Recruiters can manage candidate interactions and conduct live video interviews through dedicated dashboards.

### 🎯 What InterviewNest Offers

- AI-powered mock interview experiences.
- Separate candidate and recruiter dashboards.
- Recruiter-assigned interviews.
- Optional AI avatar integration.
- Real-time video interviews using WebRTC.
- Facial analysis using computer vision.
- AI-generated interview reports and insights.
- Mentorship, study materials, and interview roadmaps.

---

## ✨ Features

### 👨‍💻 Candidate Dashboard

- **AI Mock Interviews:** Practice technical and other interview questions with AI.
- **Assigned Interviews:** Attend interviews assigned by recruiters.
- **AI Avatar:** Experience interactive AI interviews with optional avatar integration.
- **Performance Reports:** Review AI-generated interview feedback and insights.
- **Facial Analysis:** Analyze facial-related signals using computer vision technologies.
- **Learning Resources:** Access mentorship and study materials.
- **Interview Roadmap:** Follow structured interview preparation guidance.

### 🏢 Recruiter Dashboard

- **Recruiter Authentication:** Dedicated recruiter account and dashboard.
- **Interview Assignment:** Assign interviews to candidates.
- **Candidate Interaction:** Connect with candidates through live video calls.
- **Interview Management:** Manage recruiter interview activities.
- **AI-Assisted Evaluation:** Use interview reports and AI insights to support candidate assessment.

### 🎥 Live Video Interview

- Real-time video communication between candidates and recruiters.
- WebRTC-based peer-to-peer media communication.
- Socket.IO for real-time signaling and event communication.
- Optional Twilio integration to help establish connections across networks.

### 🤖 AI & Computer Vision

- Groq API for AI-powered interview functionality.
- LiveAvatar integration for optional AI avatar experiences.
- MediaPipe for computer vision and facial analysis.
- face-api.js for face-related analysis.
- AI-generated interview feedback and reports.

---

## 🛠️ Technology Stack

| Category                | Technologies                 |
| ----------------------- | ---------------------------- |
| Frontend                | React 19, Vite, React Router |
| Backend                 | Node.js, Express.js          |
| Database                | MongoDB, Mongoose            |
| Authentication          | JWT                          |
| Real-Time Communication | Socket.IO                    |
| Video Communication     | WebRTC                       |
| AI Integration          | Groq API                     |
| AI Avatar               | LiveAvatar                   |
| Computer Vision         | MediaPipe, face-api.js       |
| Connectivity            | Twilio                       |
| Deployment              | Render                       |

### 💻 Tools & Technologies

\<p align="center">
&#x20; \<img src="[https://skillicons.dev/icons?i=react,vite,nodejs,express,mongodb,js,html,css,git,github](https://skillicons.dev/icons?i=react,vite,nodejs,express,mongodb,js,html,css,git,github)" />
\</p>

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A["InterviewNest Web Application"]

    A --> B["Candidate Dashboard"]
    A --> C["Recruiter Dashboard"]

    B --> D["Express.js Backend"]
    C --> D

    D --> E[("MongoDB Database")]
    D --> F["Groq AI Services"]
    D --> G["LiveAvatar Integration"]
    D --> H["Socket.IO Server"]
    D --> I["MediaPipe / face-api.js"]

    H --> J["WebRTC Video Communication"]
    J --> B
    J --> C
```

---

## 📂 Project Structure

```text
InterviewNest/
│
├── .github/
│   └── workflows/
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
├── LICENSE
└── README.md
```

*Note: This is a simplified overview of the repository structure.*

---

## 🚀 Getting Started

Follow the instructions below to set up InterviewNest on your local machine.

### Prerequisites

Install the following before starting:

- [Node.js](https://nodejs.org/) — Version 20.19+ or 22.12+
- [MongoDB](https://www.mongodb.com/) — Local MongoDB or MongoDB Atlas
- [Git](https://git-scm.com/)
- npm — Included with Node.js

### 1. Clone the Repository

```bash
git clone https://github.com/pankajkumar952/InterviewNest.git

cd InterviewNest
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd Backend
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Add the required configuration values to `.env`.

Start the backend development server:

```bash
npm run dev
```

Backend API:

```text
http://localhost:7000
```

### 3. Frontend Setup

Open a new terminal from the project root:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Start the frontend development server:

```bash
npm run dev
```

### 4. Access the Application

Open your browser:

```text
http://localhost:4500
```

Your local InterviewNest application should now be accessible.

---

## 🔐 Environment Variables

Configure the following variables before running the application.

### Backend Configuration

File: `Backend/.env`

| Variable                | Description                                    |
| ----------------------- | ---------------------------------------------- |
| `MONGODB_URI`           | MongoDB database connection string             |
| `JWT_SECRET`            | Secret used for authentication tokens          |
| `RECRUITER_SIGNUP_CODE` | Recruiter registration code                    |
| `CORS_ORIGINS`          | Comma-separated allowed frontend origins       |
| `GROQ_API_KEY`          | Groq API key for AI functionality              |
| `GROQ_MODEL`            | AI model configuration                         |
| `LIVEAVATAR_API_KEY`    | LiveAvatar API key (optional)                  |
| `LIVEAVATAR_AVATAR_ID`  | LiveAvatar avatar identifier (optional)        |
| `EMAIL_USER`            | Email account username (optional)              |
| `EMAIL_PASS`            | Email account password/app password (optional) |
| `TWILIO_ACCOUNT_SID`    | Twilio account identifier (optional)           |
| `TWILIO_API_KEY`        | Twilio API key (optional)                      |
| `TWILIO_API_SECRET`     | Twilio API secret (optional)                   |

### Frontend Configuration

File: `frontend/.env`

| Variable           | Description                                       |
| ------------------ | ------------------------------------------------- |
| `VITE_BACKEND_URL` | Backend API base URL                              |
| `VITE_SITE_URL`    | Public frontend URL used during production builds |

> **Security:** Never commit `.env` files, API keys, JWT secrets, database credentials, or other sensitive configuration to GitHub.

---

## 🧪 Testing

Run the backend tests:

```bash
cd Backend
npm test
```

Run the frontend tests:

```bash
cd frontend
npm test
```

---

## ☁️ Deployment

InterviewNest supports deployment through a Render Web Service using the repository root as the service root directory.

### Render Configuration

| Setting        | Configuration                |
| -------------- | ---------------------------- |
| Service Type   | Web Service                  |
| Root Directory | Repository root              |
| Build Command  | See below                    |
| Start Command  | `npm start --prefix Backend` |

### Build Command

```bash
npm install --include=dev --prefix frontend &&
npm run build --prefix frontend &&
npm install --prefix Backend
```

### Start Command

```bash
npm start --prefix Backend
```

### Production Environment Variables

Configure:

- `NODE_ENV=production`
- All required backend environment variables.
- `VITE_BACKEND_URL`
- `VITE_SITE_URL`
- MongoDB Atlas connection details.
- Production frontend origins in `CORS_ORIGINS`.

**Important:** The backend `server.js` must serve the compiled `frontend/dist` directory and correctly handle frontend routes.

### Render Free Plan Considerations

- Free web services may sleep after periods of inactivity.
- SMTP email delivery is blocked on the free plan.

---

## 🔒 Security Considerations

- Keep API credentials and secrets in environment variables.
- Use strong JWT secrets in production.
- Configure CORS with trusted frontend origins.
- Never expose private backend credentials in frontend code.
- Keep sensitive environment files out of version control.

---

## 🎯 Project Vision

InterviewNest aims to create a unified ecosystem for interview preparation and recruitment by combining artificial intelligence with real-time communication.

The platform focuses on:

- Making interview preparation more accessible.
- Helping candidates improve their interview readiness.
- Simplifying candidate-recruiter interactions.
- Supporting AI-assisted interview evaluation.
- Bringing learning resources and interview preparation together.

---

## 👨‍💻 Developer

\<p align="center">   \<strong>Er. Pankaj Kumar\</strong>   \<br/>   Full Stack Developer | Software Engineer | AI Enthusiast \</p>

\<p align="center">   \<a href="[https://github.com/pankajkumar952](https://github.com/pankajkumar952)">     \<img src="[https://img.shields.io/badge/GitHub-pankajkumar952-181717?style=for-the-badge&logo=github](https://img.shields.io/badge/GitHub-pankajkumar952-181717?style=for-the-badge\&logo=github)" />   \</a>   \<a href="[https://www.linkedin.com/in/pankaj-kumar-0b82a8238/](https://www.linkedin.com/in/pankaj-kumar-0b82a8238/)">     \<img src="[https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge\&logo=linkedin)" />   \</a> \</p>

---

\<p align="center">
&#x20; If you find this project useful or interesting, consider giving it a ⭐ on GitHub.
\</p>

\<p align="center">
&#x20; \<strong>InterviewNest — Your Next Opportunity Starts Here. 🚀\</strong>
\</p>
