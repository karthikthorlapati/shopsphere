# ShopSphere API Documentation

Base URL: `https://shopsphere-api-in95.onrender.com/api`

Responses use `{"success": true, ...}` or `{"success": false, "message": "..."}`. Protected endpoints require `Authorization: Bearer <JWT>`. Admin endpoints require an admin account.

## Authentication

| Method | Endpoint | Access | Parameters/body | Success |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | Public | `{ "name", "email", "password" }` | `201`, created customer |
| POST | `/auth/login` | Public | `{ "email", "password" }` | `200`, `{ token, user }` |
| GET | `/auth/me` | Protected | None | `200`, current user |

Registration accepts only the customer role. Invalid input returns `400`; duplicate email returns `409`.

## Products

| Method | Endpoint | Access | Parameters/body | Success |
| --- | --- | --- | --- | --- |
| GET | `/products` | Public | `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit` | `200`, active products |
| GET | `/products/categories` | Public | None | `200`, active categories |
| GET | `/products/:id` | Public | Valid product ID | `200`, active product |
| GET | `/products/admin/all` | Admin | `status=active|inactive|all`, `page`, `limit` | `200`, all matching products |
| POST | `/products` | Admin | Product fields | `201`, created product |
| PATCH | `/products/:id` | Admin | Product fields, stock, or `isActive` | `200`, updated product |
| DELETE | `/products/:id` | Admin | Valid product ID | `200`, product deactivated |

Public listing returns no inactive products. Sort choices are `newest`, `price_asc`, `price_desc`, `name_asc`, and `name_desc`.

## Cart

| Method | Endpoint | Access | Body/parameters | Success |
| --- | --- | --- | --- | --- |
| GET | `/cart` | Protected | None | `200`, cart with item subtotals and subtotal |
| POST | `/cart` | Protected | `{ "productId", "quantity" }` | `200`, updated cart |
| PATCH | `/cart/:productId` | Protected | `{ "quantity" }` | `200`, updated cart |
| DELETE | `/cart/:productId` | Protected | Product ID | `200`, updated cart |
| DELETE | `/cart/clear` | Protected | None | `200`, empty cart |

Invalid quantity or unavailable stock returns `400`; unavailable/missing products return `404` or `409` where stock changed.

## Orders

| Method | Endpoint | Access | Body/parameters | Success |
| --- | --- | --- | --- | --- |
| POST | `/orders/checkout` | Protected | `shippingAddress`, `paymentMethod`, optional `couponCode`, optional `idempotencyKey` | `201`, created order |
| GET | `/orders/my-orders` | Protected | `page`, `limit` | `200`, owned orders |
| GET | `/orders/:id` | Protected | Valid order ID | `200`, owned order |
| PATCH | `/orders/:id/cancel` | Protected | Valid order ID | `200`, cancelled order and restored stock |
| GET | `/orders/admin/all` | Admin | `status`, `page`, `limit` | `200`, all orders |
| PATCH | `/orders/admin/:id/status` | Admin | `{ "orderStatus" }` | `200`, updated order |
| PATCH | `/orders/admin/:id/payment` | Admin | None | `200`, payment marked paid |

Checkout is a mock/COD simulation. COD starts `paymentStatus=pending`; an admin marking it delivered or explicitly completing payment sets it `paid`. Cancelled and refunded orders are excluded from retained revenue.

## Common errors

| Status | Meaning |
| --- | --- |
| `400` | Invalid request or business validation failure |
| `401` | Missing, invalid, or expired JWT |
| `403` | Authenticated but not authorized, or disallowed CORS origin |
| `404` | Route or owned resource not found |
| `409` | Stock conflict or duplicate resource |
| `500` | Unexpected server failure |
