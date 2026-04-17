# ✦ TASKS — Advanced To-Do App

A fast, minimal To-Do app built with **Node.js + Express + SQLite + Vanilla JS**.  
✅ Works on Windows, Mac, Linux — **no Visual Studio, no build tools needed.**

---

## 🚀 Quick Start

```bash
cd backend
npm install
npm run dev
```

Open → **http://localhost:3000**

That's it. The SQLite database is auto-created on first run inside `backend/data/tasks.db`.

---

## 📁 Folder Structure

```
todo-app/
├── backend/                     ← Node.js + Express server
│   ├── src/
│   │   ├── server.js            ← Entry point
│   │   ├── db/
│   │   │   └── database.js      ← SQLite setup (auto-creates DB & table)
│   │   ├── routes/
│   │   │   └── tasks.js         ← Route definitions
│   │   └── controllers/
│   │       └── tasksController.js ← Business logic
│   ├── data/                    ← SQLite .db file lives here (auto-created)
│   └── package.json
│
└── frontend/                    ← Static HTML/CSS/JS (served by Express)
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

---

## 🔌 REST API

| Method | Endpoint      | Description  |
|--------|---------------|--------------|
| GET    | /tasks        | List tasks   |
| POST   | /tasks        | Create task  |
| PUT    | /tasks/:id    | Update task  |
| DELETE | /tasks/:id    | Delete task  |

### GET /tasks — Query Parameters

| Param  | Values                           | Default     |
|--------|----------------------------------|-------------|
| filter | all / completed / pending        | all         |
| search | string                           | ""          |
| sort   | created_at / priority / due_date | created_at  |
| order  | asc / desc                       | desc        |
| page   | number                           | 1           |
| limit  | number (max 100)                 | 15          |

---

## ✨ Features

- ✅ Add / Edit / Delete tasks
- ✅ Toggle completion
- ✅ Priority (low / medium / high)
- ✅ Due dates + overdue detection
- ✅ Debounced search
- ✅ Filter: All / Pending / Completed
- ✅ Sorting (date, priority, due date)
- ✅ Pagination
- ✅ Live sidebar counts
- ✅ Ctrl+K search shortcut
- ✅ Toast notifications
- ✅ Responsive layout

---

## 🛠 Why This Works on Windows

This project uses **`sqlite3`** (npm package) which ships with **pre-built binaries** for Windows, Mac, and Linux — no compilation, no Visual Studio, no node-gyp errors.

---

## 🛠 Tech Stack

| Layer    | Tech                          |
|----------|-------------------------------|
| Backend  | Node.js, Express.js           |
| Database | SQLite via `sqlite3` npm pkg  |
| Frontend | Vanilla HTML / CSS / JS       |
| Dev      | nodemon (auto-restart)        |
