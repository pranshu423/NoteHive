# 🐝 NoteHive

**A real-time, AI-powered group study coordination platform built with the MERN stack.**

NoteHive transforms how study groups collaborate by combining intelligent syllabus parsing, live topic distribution, and real-time performance analytics into a single, beautifully designed platform.

---

## ✨ Features

- **🤖 AI-Powered Study Planner** — Upload a syllabus PDF or paste a link, and Gemini AI automatically generates a structured topic breakdown with priorities
- **📋 Tap-to-Assign Topic Distribution** — Assign topics to group members with a single click; track status as Pending, Allotted, or Completed
- **📊 Real-Time Performance Dashboard** — Interactive area charts, completion progress bars, and per-member analytics updated live via WebSockets
- **🔔 Smart Notification System** — In-app toast notifications for assignments, completions, and admin alerts with persistent history
- **👥 Group Hub Management** — Create study groups, invite members, and manage collaborative sessions
- **🛡️ Role-Based Access** — Admins see full squad analytics and can send deadline alerts to members; members see only their own data
- **⚡ Live Collaboration** — All changes sync instantly across all connected clients via Socket.IO

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React, TypeScript, Vite, Framer Motion, Recharts, Tailwind CSS, Lucide Icons |
| **Backend** | Node.js, Express, TypeScript, Socket.IO |
| **Database** | MongoDB, Mongoose |
| **AI** | Google Gemini API |
| **Auth** | JWT, bcrypt |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18+)
- **MongoDB** (local or Atlas)
- **Google Gemini API Key** — [Get one here](https://aistudio.google.com/apikey)

### Installation

```bash
# Clone the repository
git clone https://github.com/pranshu423/NoteHive.git
cd NoteHive
```

#### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, and Gemini API key
npm run dev
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be running at `http://localhost:5173` (frontend) and `http://localhost:5000` (backend API).

---

## 📁 Project Structure

```
NoteHive/
├── backend/
│   ├── src/
│   │   ├── config/         # Database connection
│   │   ├── controllers/    # Route handlers (auth, groups, sessions, notifications)
│   │   ├── middleware/      # JWT auth middleware
│   │   ├── models/          # Mongoose schemas (User, Group, Session, Notification)
│   │   ├── routes/          # Express route definitions
│   │   └── index.ts         # Server entry point with Socket.IO setup
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components (Navbar, Footer, NotificationToast)
│   │   ├── context/         # React Context (AuthContext)
│   │   ├── pages/           # Page components (Dashboard, Planner, ExploreClusters, Login, Register)
│   │   ├── App.tsx
│   │   └── index.css        # Global styles & design system
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── .gitignore
└── README.md
```

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: `5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for JWT token signing |
| `GEMINI_API_KEY` | Google Gemini API key for AI features |

---

## 🧑‍💻 Key Pages

| Page | Description |
|------|-------------|
| **AI Insights** | Real-time dashboard with completion analytics chart, group pulse metrics, squad overview, and interactive topic checklist |
| **Neural Session Planner** | AI-generated study plans with tap-to-assign topic distribution and calendar preview |
| **Explore Groups** | Browse and join available study hubs |

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

Built with ❤️ by [Pranshu](https://github.com/pranshu423)
