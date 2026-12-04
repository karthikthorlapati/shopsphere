# ShopSphere

ShopSphere is a MERN-style e-commerce application with a React storefront, an Express API, and MongoDB persistence. It includes customer registration/login, product discovery/details, a cart, checkout with a server-validated coupon, order history, and admin dashboard/product/order/customer screens.

## Stack

- React 19, Vite, React Router, Axios
- Node.js, Express 5, Mongoose, MongoDB
- JWT authentication and bcrypt password hashing

## Local setup

Prerequisites: Node.js 20.19+ or 22.12+, npm, and a MongoDB deployment. Checkout and cancellation use MongoDB transactions, so use a replica set (MongoDB Atlas is suitable); a standalone MongoDB server will not support those flows.

1. Configure the API:

   ```powershell
   cd server
   Copy-Item .env.example .env
   ```

   Set `MONGO_URI` to your database connection string and set `JWT_SECRET` to a unique random value. Do not commit `.env`.

2. Install and start the API:

   ```powershell
   npm install
   npm run dev
   ```

   The API listens on port `5000` by default. `GET /api/health` is the health check.

3. Configure and start the storefront in another terminal:

   ```powershell
   cd client
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   Set `VITE_API_URL` if the API is not at `http://localhost:5000/api`.

## Environment

| Variable | Location | Purpose |
| --- | --- | --- |
| `PORT` | `server/.env` | API port (default `5000`) |
| `NODE_ENV` | `server/.env` | Runtime environment |
| `MONGO_URI` | `server/.env` | MongoDB connection string |
| `CLIENT_URL` | `server/.env` | Allowed browser origin for CORS |
| `JWT_SECRET` | `server/.env` | Secret used to sign access tokens |
| `JWT_EXPIRES_IN` | `server/.env` | Token lifetime (default `1d`) |
| `VITE_API_URL` | `client/.env` | API base URL |

Safe templates are provided at [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example).

## Docker Compose

The Compose stack builds the API and a production Nginx-served client, and starts MongoDB as a single-node replica set so checkout transactions work locally. MongoDB is available only on the private Compose network; this configuration is for local evaluation, not production.

```powershell
Copy-Item .env.example .env
```

Replace `JWT_SECRET` in `.env` with a fresh random secret, then run:

```powershell
docker compose up --build
```

Open the storefront at `http://localhost:5173`; the API health endpoint is `http://localhost:5000/api/health`. To stop the containers while keeping the database volume, run `docker compose down`. If you change `WEB_PORT`, update `CLIENT_URL` to the corresponding browser origin. If you change `API_PORT`, also update `VITE_API_URL` and rebuild the client image.

## Accounts and data

Customer accounts can be created through the registration page. Public registration always creates a customer; admin access requires an account whose role is provisioned as `admin` by a trusted operator. There is currently no seed script or demo credential set, so create products and an admin account through a controlled database setup before evaluating admin flows. Do not expose production credentials in a submission.

Products can be created in the admin product screen once signed in as an admin. The `WELCOME10` coupon gives 10% off a subtotal of at least ₹500, capped at ₹500. The API recalculates and validates the discount during checkout; displayed client totals are estimates. There are no migrations because Mongoose manages the current document schema; MongoDB indexes are declared by the models.

## Main API routes

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`; admin routes additionally require the `admin` role.

| Area | Routes |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Products | `GET /products`, `GET /products/:id`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` |
| Cart | `GET /cart`, `POST /cart`, `PATCH /cart/:productId`, `DELETE /cart/:productId`, `DELETE /cart/clear` |
| Checkout/orders | `POST /orders/checkout`, `GET /orders/my-orders`, `GET /orders/:id`, `PATCH /orders/:id/cancel` |
| Admin | `GET /admin/dashboard`, `GET /admin/customers`, `GET /admin/customers/:id`, `GET /orders/admin/all`, `PATCH /orders/admin/:id/status` |

Product listing supports `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, and `limit`; `GET /products/categories` lists active categories. API failures use JSON responses with `success: false` and a human-readable `message`.

## Validation

```powershell
cd server
npm test

cd ..\client
npm run build
npm run lint

cd ..
$env:JWT_SECRET = "temporary-config-validation-value"
docker compose config
```

The backend has focused coupon-rule unit tests. There is not yet an automated checkout, admin, or inventory-concurrency integration suite.

## Known limitations before submission

- A marketing-focused home page, order idempotency key, seed data, API schema documentation, and deployment are not implemented.
- Checkout uses a clearly labelled mock payment or cash on delivery. Mock payment is not a real payment integration.
- Admin routes are API-protected and the client checks the role, but admin credentials must be provisioned outside public registration.
- Customer and admin list screens currently request a bounded first page; pagination controls are not yet exposed in those admin screens.
- No live deployment is configured. Do not represent the local application as deployed.

See [docs/system-design.md](docs/system-design.md) for architecture, data integrity, and scale considerations.
