# Inkwell — Complete MERN Blog Platform with Comments

A full-stack blog platform built with **MongoDB Atlas**, **Express.js**, **React.js**, and **Node.js**, featuring JWT authentication, bcrypt password hashing, blog post CRUD with author ownership protection, and a comment system.

## Project Structure

```
d:\task4
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── utils/
│   └── tests/api.test.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── pages/
        ├── styles/global.css
        └── utils/
```

## Required Configuration (MongoDB Atlas & JWT)

Before starting the backend against MongoDB Atlas, create `backend/.env` from `backend/.env.example` and supply your own credentials:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/mern_blog?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

## Running the Application

1. **Start the Backend**
   ```powershell
   cd d:\task4\backend
   npm run dev
   ```
   The API server starts on `http://localhost:5000` and exposes `/api/health`.

2. **Start the Frontend**
   ```powershell
   cd d:\task4\frontend
   npm run dev
   ```
   Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://localhost:5000`.

## Running Automated Tests

```powershell
cd d:\task4\backend
npm test
```
