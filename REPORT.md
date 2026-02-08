# Project Report — BookStore

## 1. Project Overview
BookStore is a web-based demo application developed as a final project for the **Advanced Databases (NoSQL)** course.  
The project demonstrates the use of **MongoDB** as a NoSQL database together with a RESTful backend built using **Node.js, Express, and Mongoose**.  
The frontend is implemented using **static HTML, CSS, and vanilla JavaScript**.

The application supports user registration and authentication, role-based access control (user/admin), book management, and basic order handling.

---

## 2. System Architecture
The system follows a classic **client–server architecture**:

- **Client (Frontend)**  
  Static HTML pages with JavaScript for interacting with the backend via REST API calls.

- **Server (Backend)**  
  Built with Express.js. Handles authentication, authorization, business logic, and database operations using Mongoose.

- **Database (MongoDB)**  
  MongoDB is used as the primary datastore, storing data in flexible BSON documents.

Communication between client and server is performed using **JSON over HTTP**.

---

## 3. Database Schema Description

### User Collection
Stores registered users and supports role-based access control.

```json
{
  "name": "String",
  "email": "String (unique)",
  "password": "String (hashed)",
  "role": "user | admin",
  "createdAt": "Date"
}
```
### Book Collection

Stores information about books available in the store.
```json
{
  "title": "String",
  "author": "String",
  "price": "Number",
  "stock": "Number",
  "createdAt": "Date"
}
```
### Order Collection

Stores user orders and references books.
```json
{
  "userId": "ObjectId",
  "items": [
    {
      "bookId": "ObjectId",
      "quantity": "Number"
    }
  ],
  "totalPrice": "Number",
  "createdAt": "Date"
}
```
## 4. MongoDB Queries & Aggregations
### Get all books
```json
db.books.find()
```
### Search books by title or author
```json
db.books.find({
  $or: [
    { title: { $regex: "node", $options: "i" } },
    { author: { $regex: "node", $options: "i" } }
  ]
})
```
### Get user by email
```json
db.users.findOne({ email: "user@example.com" })
```
### Create a new book (admin)
```json
db.books.insertOne({
  title: "NoSQL Basics",
  author: "John Smith",
  price: 25,
  stock: 10,
  createdAt: new Date()
})
```

## 5. Indexing & Optimization Strategy

To improve performance, the following indexes are used:
```json
db.users.createIndex({ email: 1 }, { unique: true })
db.books.createIndex({ title: 1 })
db.orders.createIndex({ userId: 1 })
```
### Optimization Notes

- **Index on email ensures fast login and unique users.**

- **Index on userId speeds up order retrieval.**

- **JWT authentication reduces unnecessary database queries.**

- **MongoDB’s document model allows flexible schema evolution.**

## 6. API Documentation (Samples)
### Authentication

- **POST** /api/auth/register

Body: { name, email, password }

- **POST** /api/auth/login

Body: { email, password }
Response: { token }

### Books

- **GET** /api/books — get all books

- **POST** /api/books — create book (admin only)

- **PUT** /api/books/:id — update book (admin only)

- **DELETE** /api/books/:id — delete book (admin only)

### Orders

- **POST** /api/orders — create order (authenticated user)

- **GET** /api/orders/my — get user’s orders

## 7. Security & Validation

JWT is used for authentication and authorization.

Passwords are hashed using bcrypt.

Middleware checks user role before allowing admin operations.

Basic validation is applied to authentication and book creation endpoints.

## 8. Transactions & Atomicity

Order creation and stock updates are designed to be atomic.
When MongoDB transactions are available (replica set), Mongoose transactions can be used to ensure data consistency.

## 9. Contribution of Each Student

**Nariman**

- Backend development (Node.js, Express)

- MongoDB schema design

- Authentication and authorization

- Admin role logic

**Nurdaulet**

- Frontend development (HTML, CSS, JavaScript)

- UI design (Home, Login, Cart, Admin)

- API integration

- Testing and debugging

10. How to Run the Project

1) Copy .env.example to backend/.env and configure:

- MONGO_URI

- JWT_SECRET

2) Install dependencies:
```json
cd backend
npm install
```

3) Start the server:
```json
npm start
```

4) Open index.html in the browser or use the served frontend.