# After School Classes — Backend

REST API for a full-stack app that lets parents and students browse and book after-school lessons. Built for the Full Stack Development coursework at Middlesex University.

🔗 **Live API:** https://M01025886-after-school.onrender.com/lessons
🔗 **Frontend repo:** [After-school-vue](https://github.com/Nithin-mdx/After-school-vue)
🔗 **Live site:** https://nithin-mdx.github.io/After-school-vue/afterschool.html

---

## Overview

An Express.js server that stores lessons, orders and teachers in MongoDB Atlas and serves them as JSON to the [Vue frontend](https://github.com/Nithin-mdx/After-school-vue).

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express 5
- **Database:** MongoDB Atlas with the native `mongodb` driver
- **Hosting:** Render.com

## Features

- Lessons, orders and teachers stored in MongoDB Atlas
- Search on the server across topic, location, price and spaces
- Filter lessons by teacher
- Orders checked on the server before saving
- Enrolment count for each lesson using an aggregation pipeline
- Request logger and static lesson images

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/lessons` | All lessons |
| GET | `/search?q=&teacher=` | Search topic, location, price and spaces, and/or filter by teacher |
| GET | `/teachers` | All teachers |
| POST | `/orders` | Save an order `{ name, phone, lessonIDs }` |
| PUT | `/lessons/:id` | Set any lesson field to a value, e.g. `{ "space": 3 }` |
| GET | `/enrolment/:lessonid` | Spaces bought for a lesson, counted from orders |
| GET | `/images/:file` | Lesson photos, 404 if the file doesn't exist |

## Middleware

- **Logger:** prints time, method, URL, status, time taken and body for every request
- **CORS:** lets the GitHub Pages site call the API
- **Static images:** serves `images/` with a 404 for missing files

## Getting Started

### Prerequisites
- Node.js (v22+)
- A MongoDB Atlas connection string

### Installation

```bash
git clone https://github.com/Nithin-mdx/After-school-express.git
cd After-school-express
npm install
```

Make a `.env` file:

```
MONGODB_URI=your atlas connection string
DB_NAME=afterschool
```

### Run locally

```bash
npm run seed     # adds 12 lessons and 5 teachers (clears old data)
npm start
npm run export   # saves the collections as json
```

The API will be available at `http://localhost:3000`.

## Deployment

Deployed on [Render.com](https://render.com) with `MONGODB_URI` set as an environment variable.
