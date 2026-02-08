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

## Notes & fixes made
- Added `Book` text index (title, author, description) and `Order` index for `user, createdAt`.
- Changed `GET /api/books` to return pagination metadata: `{ items, total, page, pages }`.
- Implemented order creation using MongoDB transaction (uses replica set in production).
- Added central error handler and express-validator for key routes.
- Added `.env.example` and `.gitignore` (do not commit your `.env`).
- Added admin UI to view, edit, delete books and pagination on catalog.

## What to include for defense
- `backend/models` schemas (Book, Order, User)
- Example aggregation pipelines in `backend/routes/analytics.js`
- Index justification: text index for search and compound indexes for common queries
- Implementation notes: atomic order + stock decrement via transaction

## Contribution
- Student A: Backend models, authentication, transactions, indices
- Student B: Frontend, admin UI, pagination, documentation

---
If you want, I can prepare a short slide deck / demo script for the 15–20 minute defense.
