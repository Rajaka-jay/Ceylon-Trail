# Traveler accounts

Ceylon Trail traveler accounts use the backend API and PostgreSQL.

## API routes

- `POST /api/auth/register` — create an account with an email and password (8–128 characters).
- `POST /api/auth/user/login` — sign in and receive a one-day bearer token.
- `GET /api/auth/me` — return the signed-in traveler when sent as `Authorization: Bearer <token>`.

Passwords are hashed with bcrypt before storage. Admin sign-in remains separate at `POST /api/auth/login`.

## Deployment setup

1. In Render, create a new Blueprint from this repository and apply the root `render.yaml`. It creates the Node.js API and PostgreSQL database in Singapore, generates a private `JWT_SECRET`, applies migrations and seeds the initial public destination data during the build.
2. After the service is live, open `https://<your-service>.onrender.com/api/health` and confirm it returns a successful response.
3. In the GitHub repository, go to **Settings → Secrets and variables → Actions → Variables** and add `VITE_API_URL` with the service URL ending in `/api`, for example `https://ceylon-trail-api.onrender.com/api`.
4. Run the **Deploy Ceylon Trail to GitHub Pages** workflow again so the frontend is built with the API address.

The Blueprint uses Render's free plans for a demo. Free web services can spin down when idle, and free PostgreSQL databases are temporary; do not use this setup for traveler accounts that need durable storage. Upgrade the Render service and database before relying on persisted accounts. To enable the separate administrator login, configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` on the backend service and redeploy.

Do not put `JWT_SECRET` in the frontend or a GitHub Actions variable used by Vite. The Pages site cannot run the Express backend by itself.
