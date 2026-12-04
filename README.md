# ShopSphere

ShopSphere is a MERN-style e-commerce application with a React storefront, an Express API, and MongoDB persistence. It includes customer registration/login, product discovery/details, a cart, checkout with a server-validated coupon, order history, and admin dashboard/product/order/customer screens.

## Live demo

| Service | URL |
| --- | --- |
| Storefront | [https://shopsphere-mu-khaki.vercel.app](https://shopsphere-mu-khaki.vercel.app) |
| API base | [https://shopsphere-api-in95.onrender.com](https://shopsphere-api-in95.onrender.com) |
| API health check | [https://shopsphere-api-in95.onrender.com/api/health](https://shopsphere-api-in95.onrender.com/api/health) |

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

## Demo accounts

Set the following variables in `server/.env`, using fresh passwords of at least 8 characters:

```text
DEMO_CUSTOMER_EMAIL=customer@example.com
DEMO_CUSTOMER_PASSWORD=your-unique-demo-password
DEMO_ADMIN_EMAIL=admin@example.com
DEMO_ADMIN_PASSWORD=your-unique-admin-password
```

Then seed the accounts:

```powershell
cd server
npm run seed:accounts
```

The script creates missing demo customer/admin users, hashes passwords with bcrypt, and never overwrites an existing account password or role. Existing email addresses are left unchanged. Use credentials only for local or test evaluation and do not commit their values.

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

Customer accounts can be created through the registration page. Public registration always creates a customer; admin access requires an account whose role is provisioned as `admin` by a trusted operator. No demo credentials are included.

To add the sample catalog to the database configured by `server/.env`, run:

```powershell
cd server
npm run seed:demo
```

The script requires an active admin account, adds the missing sample products by SKU, and refreshes image URLs for matching sample SKUs. It is safe to rerun. Confirm `MONGO_URI` points to the intended database before running it; do not expose production credentials in a submission.

Products can be created in the admin product screen once signed in as an admin. The `WELCOME10` coupon gives 10% off a subtotal of at least ₹500, capped at ₹500. The API recalculates and validates the discount during checkout; displayed client totals are estimates. There are no migrations because Mongoose manages the current document schema; MongoDB indexes are declared by the models.

## Deployment

The customer storefront is deployed at [shopsphere-mu-khaki.vercel.app](https://shopsphere-mu-khaki.vercel.app), and its API is hosted at [shopsphere-api-in95.onrender.com](https://shopsphere-api-in95.onrender.com). The API health endpoint is [shopsphere-api-in95.onrender.com/api/health](https://shopsphere-api-in95.onrender.com/api/health). Configure the Vercel project to use `client` as its root directory. Set `VITE_API_URL` to the API URL ending in `/api`; the client also appends `/api` when given the bare API host. `client/vercel.json` rewrites app routes to the SPA entry point so direct links such as `/products` resolve.

The API deployment needs `MONGO_URI` and `JWT_SECRET`. Set `CLIENT_URL` to the exact Vercel origin (`https://shopsphere-mu-khaki.vercel.app`); multiple allowed origins can be comma-separated. Redeploy the API after changing server code or environment variables.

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

- Checkout does not yet use an order idempotency key, and there is no separate API schema document.
- Checkout uses a clearly labelled mock payment or cash on delivery. Mock payment is not a real payment integration.
- Admin routes are API-protected and the client checks the role, but admin credentials must be provisioned outside public registration.
- Customer and admin list screens currently request a bounded first page; pagination controls are not yet exposed in those admin screens.

See [docs/system-design.md](docs/system-design.md) for architecture, data integrity, and scale considerations.
