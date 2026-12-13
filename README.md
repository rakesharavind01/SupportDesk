# SupportDesk

MERN Stack Support Ticket Management System.

## Development setup

Requirements: Node.js 20.19+ and a running MongoDB instance.

1. Copy `server/.env.example` to `server/.env`, set `MONGODB_URI` to your MongoDB connection string, and set `JWT_SECRET` to a cryptographically random value of at least 32 characters (for example, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
2. In `server/`, run `npm install`, then `npm run dev`.
3. In `client/`, run `npm install`, then `npm run dev`.
4. Open the Vite URL (normally `http://localhost:5173`). The API is served on `http://localhost:5000/api/v1`; set `VITE_API_URL` in `client/.env` to override it.

The initial authentication endpoints are `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, and protected `GET /api/v1/auth/me`. Registration always assigns the `requester` role; do not allow public role selection. JWTs are returned as bearer tokens and kept in client memory only, so a page reload signs the user out.

Ticket endpoints require a bearer token: `GET/POST /api/v1/tickets`, `GET/PATCH/DELETE /api/v1/tickets/:ticketId`. Ticket listing supports `q`, `status`, `priority`, `assignedTo` (support staff only), `page`, `limit`, `sortBy`, and `order`. Requesters can edit ticket subject and description and manage their own tickets; agents/admins can manage all tickets, including status, priority, and assignment. Deletion is permanent in this MVP.

Comments are available through `GET/POST /api/v1/tickets/:ticketId/comments`; visibility follows ticket access and the API always takes the author from the verified token. `GET /api/v1/dashboard/stats` returns totals by status and priority, scoped to the requester or support staff's accessible ticket set.

The client provides sign-in/registration, requester and support queue views, ticket search/filtering and pagination, ticket creation/details/edit/delete, ticket comments, support-only status/priority controls, and a scoped dashboard. Authentication is held in memory; after a page reload, sign in again.

Run server tests from `server/` with `npm test`. Authentication, ticket/comment access validation, and dashboard aggregation-shaping tests use a test-only JWT secret and do not require a live MongoDB instance.
