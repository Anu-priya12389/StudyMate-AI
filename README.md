# StudyMate AI – AI-Powered Academic Assistant

StudyMate AI is a full-stack web application designed to help students study smarter and manage their academic materials efficiently. It allows students to upload PDF study materials, generate AI-powered summaries, create exam-oriented questions, and track their study goals in one place.

## 🌐 Live Demo

[Visit StudyMate AI](https://studymate-ai-smoky-eta.vercel.app)

## ✨ Features

- **User Authentication:** Secure signup, login, logout, and password reset.
- **PDF Upload:** Upload and manage academic PDF materials.
- **AI Summarization:** Generate easy-to-understand summaries from uploaded study materials.
- **AI Question Generator:** Generate 2-mark, 5-mark, and 10-mark questions based on selected materials.
- **Study Goals:** Add, manage, complete, and delete personal study goals.
- **Subject Management:** Organize study materials by subject.
- **PDF Viewing & Downloading:** View and download uploaded study materials.
- **Responsive Design:** Access the application on desktop, tablet, and mobile devices.

## 🛠️ Technologies Used

### Frontend
- HTML5
- CSS3
- Bootstrap 5
- JavaScript

### Backend
- Node.js
- Express.js

### Database & Authentication
- Supabase
- Supabase Authentication
- Supabase Storage

### AI Integration
- Google Gemini API

### Deployment & Version Control
- Git and GitHub
- Vercel – Frontend Hosting
- Render – Backend Hosting

## 🏗️ Project Structure

```text
StudyMate-AI/
│
├── Backend/
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .gitignore
│
├── Frontend/
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── dashboard.html
│   ├── reset-password.html
│   │
│   ├── CSS/
│   │   └── style.css
│   │
│   └── Js/
│       ├── main.js
│       ├── login.js
│       ├── signup.js
│       ├── supabase.js
│       ├── dashboard.js
│       └── reset-password.js
│
└── README.md
```

## ⚙️ Application Workflow

1. Users create an account or log in securely.
2. Users organize their academic materials by subject.
3. Users upload PDF study materials.
4. The application extracts text from uploaded PDFs.
5. Google Gemini AI generates summaries and exam-oriented questions.
6. Users manage their study goals and track their progress.

## 🚀 Deployment

- **Frontend:** Hosted on Vercel.
- **Backend:** Hosted on Render.
- **Database and Authentication:** Powered by Supabase.

## 🔐 Security

- Environment variables are used to protect sensitive API credentials.
- API keys are not included in the public GitHub repository.
- Supabase Row Level Security (RLS) policies protect user data.
- Private storage is used for uploaded study materials.

## 🎯 Project Objective

The main objective of StudyMate AI is to make learning more efficient by combining AI-powered study assistance with academic material management and personal study planning.

## 👩‍💻 Developer

**Anu Priya**

BCA Student | Aspiring Full Stack Developer

---

⭐ If you find this project useful, consider giving the repository a star!
