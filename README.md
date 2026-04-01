# Task Management App

A small full-stack task manager built with:

- React + Vite + TypeScript
- Node.js + Express + TypeScript
- MySQL
- Prisma ORM
- JWT authentication
- Slack Incoming Webhook notifications on task creation

## Features

- User registration
- User login
- Create task
- View tasks
- Update task status
- Delete task
- Slack notification when a new task is created

## Task fields

- Title
- Description
- Status
- Due date

## Status values

- Pending
- In Progress
- Completed

## Project structure

```text
task-manager-app/
  backend/
  frontend/
```

## Setup

### 1) Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run dev
```

### 2) Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Environment variables

### backend/.env

```env
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/task_manager"
JWT_SECRET="super-secret"
PORT=4000
SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..."
CORS_ORIGIN="http://localhost:5173"
```

### frontend/.env

```env
VITE_API_URL="http://localhost:4000/api"
```

## API

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Tasks

- `GET /api/tasks`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id`

All task routes require `Authorization: Bearer <token>`.

## Notes

- Tasks are owned by the authenticated user.
- Slack notifications are sent only after a task is successfully created.
- Prisma uses MySQL with an enum for task status.

