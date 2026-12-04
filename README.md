# mPup Fullstack Stack

This project includes a Docker setup for:
- React frontend
- Node.js backend API
- PostgreSQL database

## Prerequisites

- Docker Desktop or Docker Engine
- Docker Compose

## Start the project

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
2. Start the stack:
   ```bash
   docker compose up --build
   ```
3. Open the app in the browser:
   - Frontend: http://localhost:5173
   - Backend health check: http://localhost:5000/api/health
   - PostgreSQL: localhost:5432

## Useful commands

```bash
# Stop all services
docker compose down

# Stop and remove volumes
docker compose down -v

# Rebuild only the backend
# docker compose build backend

# Rebuild only the frontend
# docker compose build frontend
```

## Default credentials

- Database name: `mypupdb`
- Database user: `appuser`
- Database password: `secretpassword`

## Project layout

- `Backend/` — Node.js API service
- `Frontend/` — React app
- `Database/` — database initialization SQL
