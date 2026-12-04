# ShopSphere system design

## Architecture

The React/Vite client sends JSON requests to an Express API. The API authenticates requests with signed JWTs, applies role checks to admin routes, and uses Mongoose models to read and write MongoDB documents. The client stores the access token in browser local storage and sends it as a bearer token. Configuration is supplied by environment variables; the client API URL and server CORS origin are configurable.

For local evaluation, Docker Compose builds the API and an Nginx-served SPA and runs MongoDB as a single-node replica set. The database is not published to the host. This Compose configuration is not a production deployment template.

The deployed storefront is hosted on Vercel and the API is hosted on Render. The React bundle calls the Render API and the server allows the configured Vercel origin explicitly. MongoDB is an external transaction-capable deployment in production, such as MongoDB Atlas.

## Data model

- **User** stores normalized email, password hash, role, and active state. The password field is excluded from normal reads. Public registration assigns the `customer` role.
- **Product** stores name, unique SKU, category, price, image URLs, stock, and active state. Deactivation is a soft delete so historical order items remain readable.
- **Cart** is unique per user and contains product references with positive integer quantities. Prices are read from current product records, not trusted from the cart request.
- **Order** belongs to a user and embeds a snapshot of each item’s name, SKU, price, and quantity along with the shipping address, totals, payment method/status, and lifecycle status. An index supports a user’s newest-first order history.

## API and errors

Endpoints are grouped under `/api/auth`, `/api/products`, `/api/cart`, `/api/orders`, and `/api/admin`. A successful response includes `success: true`; errors include `success: false` and a `message`. Invalid input is rejected with a 4xx response, while unexpected failures return a generic message and are logged by the API.

## Security

Passwords are hashed with bcrypt. JWTs contain the user ID and have a configurable lifetime. Authentication reloads the user and checks that the account is active; admin endpoints require the `admin` role on the server. Request-supplied prices and roles are not used to compute checkout totals or elevate privileges. Secrets and database credentials belong in environment variables, not source control. The current browser token storage is local storage; a production deployment should consider secure, HttpOnly cookies and CSRF protections.

## Checkout and inventory consistency

Checkout loads the user’s cart and current active product records inside a MongoDB transaction. It calculates line items and totals using database prices, then validates the optional `WELCOME10` coupon (10% discount, minimum ₹500 subtotal, maximum ₹500 discount) and decrements each stock count with a conditional update (`stock >= requested quantity`). The order is inserted and the cart cleared in the same transaction. If coupon validation, a conditional decrement, or order creation fails, the transaction aborts and no partial order/stock update is committed. Concurrent attempts for the last unit cannot both commit: one transaction wins the conditional stock update, and the other conflicts or observes insufficient stock and rolls back. The transaction requirement means MongoDB must run as a replica set.

Customer and admin cancellation both run in a transaction: they validate the allowed lifecycle transition, change status conditionally, and restore each item’s stock. Order status transitions are constrained by the server’s lifecycle rules.

COD revenue is recognized when delivery confirms the order or an authenticated administrator completes payment. Mock payments are clearly labelled simulations. Cancelled and refunded orders are excluded from dashboard revenue, and the aggregate matches a payment once through `paymentStatus`.

Checkout optionally accepts a client idempotency key. The order stores a customer-scoped key with a sparse compound unique index. A repeated request returns the original order when it has already committed; concurrent duplicate writes are handled by the same unique constraint. Unkeyed requests remain subject to normal stock and cart checks.

## Scale considerations

The current application is designed for an assessment-sized deployment. At 100,000+ products and 10,000 concurrent users, add measured indexes for search/filter/sort fields, use a dedicated search service for text search, cache stable catalog reads, and serve product images through object storage/CDN. Scale stateless API instances behind a load balancer, tune MongoDB connection pools and query plans, and move email/fulfillment work to background queues. Add request tracing, metrics, rate-limit tuning, load tests, and payment-provider idempotency keys before production traffic.

## Current gaps

The remaining integration gap is a production replica-set concurrency suite. Coupon and order/cart unit tests are automated; full MongoDB checkout concurrency and browser automation require a test database and explicit test credentials and should not run against production data.
