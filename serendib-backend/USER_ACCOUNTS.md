# Traveler accounts

Ceylon Trail traveler accounts use the backend API and PostgreSQL.

## API routes

- `POST /api/auth/register` — create an account with an email and password (8–128 characters).
- `POST /api/auth/user/login` — sign in and receive a one-day bearer token.
- `GET /api/auth/me` — return the signed-in traveler when sent as `Authorization: Bearer <token>`.

Passwords are hashed with bcrypt before storage. Admin sign-in remains separate at `POST /api/auth/login`.

## Deployment setup

1. Create a free Neon Postgres project and copy both connection strings: use the **pooled** connection string for `DATABASE_URL` and the **direct** connection string for `DIRECT_URL`.
2. Import this repository into Vercel as a new project. Set its **Root Directory** to `serendib-backend`; Vercel uses `vercel.json` to generate Prisma and build the API, and applies database migrations on Production deployments. The backend pins Node.js 24, supported by Prisma 6.
3. In Vercel project settings, add `DATABASE_URL`, `DIRECT_URL`, and a long random `JWT_SECRET` as environment variables for Production. Redeploy after saving them.
4. After deployment, open `https://<your-vercel-project>.vercel.app/api/health` and confirm it returns a successful response.
5. In the GitHub repository, go to **Settings → Secrets and variables → Actions → Variables** and add `VITE_API_URL` with the Vercel URL ending in `/api`, for example `https://ceylon-trail-api.vercel.app/api`.
6. Run the **Deploy Ceylon Trail to GitHub Pages** workflow again so the frontend is built with the API address.

Vercel Hobby and Neon Free are no-cost plans that don't require a payment card. Neon Free can scale its database to zero while idle, so the first request after inactivity may take longer. These free plans have usage limits and are intended for personal projects. The separate administrator login requires additional setup and is not needed for traveler sign-in.

Do not put `JWT_SECRET` in the frontend or a GitHub Actions variable used by Vite. The Pages site cannot run the Express backend by itself.
