# LostFound+ – Lost and Found Management

A full-stack hackathon project for reporting, searching, claiming and moderating lost/found items.

## Main features

- User registration and JWT login
- User / Moderator / Admin roles
- Lost and found item reporting
- Image upload with Multer
- MongoDB storage with Mongoose
- Search with MongoDB text index
- Category, type and location filters
- MongoDB aggregation with `$lookup`
- Ownership claim workflow
- Admin/moderator approval and rejection
- Fraudulent/duplicate report deletion by admin
- Resolved / claimed item tracking
- User dashboard
- Admin dashboard with statistics
- Responsive UI
- Polling-based near-real-time refresh
- REST API ready for Postman testing

## Technology stack

Frontend:
- HTML5
- CSS3
- JavaScript

Backend:
- Node.js
- Express.js
- JWT
- bcryptjs
- Multer

Database:
- MongoDB
- Mongoose
- MongoDB Aggregation

Tools:
- VS Code
- Git
- GitHub
- Postman

## Folder structure

```text
LostFoundPlus/
├── middleware/
│   ├── auth.js
│   └── upload.js
├── models/
│   ├── User.js
│   ├── Item.js
│   └── Claim.js
├── routes/
│   ├── authRoutes.js
│   ├── itemRoutes.js
│   ├── claimRoutes.js
│   └── adminRoutes.js
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── uploads/
├── .env.example
├── package.json
├── seedAdmin.js
├── server.js
└── README.md
```

## Requirements

Install:

1. Node.js LTS
2. MongoDB Community Server OR a MongoDB Atlas database
3. VS Code
4. Postman (optional, for API testing)
5. Git

## Setup

Open the project folder in VS Code terminal.

### 1. Install packages

```bash
npm install
```

### 2. Create environment file

Copy `.env.example` to `.env`.

Windows:

```bash
copy .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Update `.env` if you use MongoDB Atlas.

Example:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/lostfoundplus
JWT_SECRET=replace_with_a_long_random_secret
```

### 3. Start MongoDB

If using local MongoDB, make sure the MongoDB service is running.

### 4. Create admin account

Run:

```bash
node seedAdmin.js
```

Default admin:

```text
Email: admin@lostfoundplus.com
Password: Admin@123
```

Change this password before a real deployment.

### 5. Start application

```bash
npm start
```

Open:

```text
http://localhost:5000
```

For development:

```bash
npm run dev
```

## Workflow

```text
User
  |
  +--> Register/Login
  |
  +--> Report Lost/Found Item
  |        |
  |        v
  |   Pending Moderation
  |        |
  |        v
  |   Admin/Moderator
  |        |
  |   Approve / Reject
  |        |
  |        v
  +--> Search Approved Items
           |
           v
       Submit Claim
           |
           v
     Admin/Moderator
           |
     Approve / Reject
           |
           v
      Claimed / Resolved
```

## Postman API examples

Base URL:

```text
http://localhost:5000/api
```

### Register

POST `/auth/register`

```json
{
  "name": "Ashif",
  "email": "ashif@example.com",
  "password": "123456"
}
```

### Login

POST `/auth/login`

```json
{
  "email": "ashif@example.com",
  "password": "123456"
}
```

Copy the returned token.

In Postman, use:

```text
Authorization: Bearer YOUR_TOKEN
```

### Search

GET:

```text
/items?q=phone&type=lost&category=Electronics&location=Chennai
```

### Create report

POST `/items`

Use Body → form-data:

```text
type          lost
title         Black Samsung Phone
description   Black phone with small scratch near camera
category      Electronics
location      College Library
date          2026-08-10
image         <choose image>
```

### Submit claim

POST `/claims/ITEM_ID`

```json
{
  "proof": "The phone has a unique scratch near the camera and my wallpaper is visible."
}
```

### Admin dashboard

GET `/admin/dashboard`

### Approve item

PATCH `/admin/items/ITEM_ID/status`

```json
{
  "status": "approved"
}
```

### Approve claim

PATCH `/admin/claims/CLAIM_ID/status`

```json
{
  "status": "approved"
}
```

## Hackathon presentation points

### Problem

Traditional lost-and-found systems are often manual, slow and difficult to track. People may post information in different groups, making recovery difficult.

### Solution

LostFound+ creates one centralized platform where people can report lost/found belongings, search listings, upload evidence, submit ownership claims and track the verification process.

### Innovation

- Smart searchable item database
- Ownership verification workflow
- Role-based moderation
- Image evidence
- Duplicate/fraud management
- MongoDB aggregation for combined item/reporter information
- Real-time-style dashboard refresh

### Future enhancements

- AI image similarity matching
- Face/object recognition with privacy controls
- Email/SMS/push notifications
- QR-based item labels
- Geolocation map
- WebSocket real-time notifications
- AI-assisted duplicate detection
- Institution-specific portals
