# BookStore (Advanced Databases - NoSQL)

A simple bookstore demo application (Node/Express + MongoDB + vanilla JS front-end) completed for the Advanced Databases (NoSQL) course.

## Features
- RESTful API with JWT authentication and role-based admin checks
- MongoDB + Mongoose models with embedded (reviews) and referenced documents (users, books)
- Aggregation endpoints for analytics (top-selling, average ratings)
- Text search, compound indexes, and pagination metadata
- Frontend pages: index, book detail, cart, login, register, admin

## Quick start
1. Copy `.env.example` to `backend/.env` and fill variables (MONGO_URI, JWT_SECRET)
2. Install: `cd backend && npm install`
3. Seed: `npm run seed`
4. Start server: `npm run dev` (requires MongoDB)
5. Open `client/index.html` in browser or use `http://localhost:5000` when server serves client

## Project structure
- `backend/` — Express app, routes, models
- `client/` — static frontend pages and JS
