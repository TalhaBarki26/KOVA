# KOVA — Minimal Streetwear Demo Store (Static GitHub Pages Architecture)

> **Disclaimer**: Personal learning project. Non-commercial demo only. No real products or payments.

## 1. Visual & Brand Direction
- **Brand**: **KOVA** (original fictional minimal urban streetwear studio)
- **Aesthetic**: Monochrome palette (`#FFFFFF`, `#F5F5F3`, `#111111`, `#6C6C68`), generous whitespace, hairline borders, 4:5 garment cards, monospace technical metadata, mobile-first responsive layout with slide-out drawer.
- **Currency**: PKR (Pakistani Rupee).

## 2. Static Deployment Architecture (GitHub Pages)
- **Zero server-side code**: Pure client-side React + Vite SPA; no Express, Node server, or hosted database.
- **Routing**: `HashRouter` from `react-router-dom` so refreshes and deep links (e.g. `#/shop`, `#/product/heavyweight-boxy-tee-01`, `#/admin`) work directly on static GitHub Pages.
- **Base Path**: Configured via `base` in `vite.config.js` (default `'/barki/'`, extracted as a single top-level constant for easy repo renaming).
- **Assets**: Local colored SVG garments stored under `public/images/`, referenced using relative paths (`images/products/...`) and resolved via `import.meta.env.BASE_URL`.
- **Fallback & CI/CD**: `public/404.html` redirects non-hash deep URLs cleanly back to the HashRouter app; `.github/workflows/deploy.yml` builds `dist/` and deploys to GitHub Pages on push to `main`.

## 3. Data Model (`src/data/seed.json` & `localStorage`)

### `Product`
| Field | Type | Notes |
| --- | --- | --- |
| `id` | `number` | Positive integer ID |
| `name` | `string` | Garment title (2–120 chars) |
| `slug` | `string` | Unique URL slug |
| `description` | `string` | Garment fabric & fit details |
| `price` | `number` | Regular price in PKR (positive integer) |
| `salePrice` | `number \| null` | Optional discounted PKR price (`< price`) |
| `category` | `'t-shirts' \| 'trousers'` | Catalog category (12 tees, 10 trousers seeded) |
| `subcategory` | `string` | Silhouette label (`Boxy Tee`, `Cargo`, `Chino`, `Jogger`, `Denim`, etc.) |
| `sizes` | `string[]` | `['S','M','L','XL']` for tees; `['28','30','32','34','36']` for trousers |
| `colors` | `string[]` | Available colorways |
| `stockBySize` | `Record<string, number>` | Non-negative integer inventory per size |
| `totalStock` | `number` | Derived sum of `stockBySize` |
| `images` | `string[]` | 3 relative SVG paths (`images/products/<slug>-1..3.svg`) |
| `isNewArrival` | `boolean` | Featured on Home & filterable in Shop |
| `createdAt` | `string` | ISO timestamp |
| `updatedAt` | `string` | ISO timestamp |

### `User`
| Field | Type | Notes |
| --- | --- | --- |
| `id` | `number` | Positive integer ID |
| `name` | `string` | Full name |
| `email` | `string` | Lowercase unique email |
| `passwordHash` | `string` | Web Crypto SHA-256 hex digest (demo-grade only) |
| `role` | `'customer' \| 'admin'` | Access level (1 admin + 1 customer seeded) |
| `createdAt` | `string` | ISO timestamp |

### `Order` & `OrderItem`
| Field | Type | Notes |
| --- | --- | --- |
| `id` | `number` | Order ID |
| `orderNumber` | `string` | Unique reference (`KOVA-XXXXXX`) |
| `userId` | `number \| null` | Attached when placed while signed in |
| `customerName`, `customerEmail`, `customerPhone` | `string` | Validated recipient contact |
| `shippingAddress`, `city`, `postalCode`, `notes` | `string` | Delivery details |
| `paymentMethod` | `'COD'` | Cash on Delivery only |
| `status` | `'pending' \| 'shipped' \| 'delivered' \| 'cancelled'` | Admin-updatable fulfillment status |
| `subtotal`, `shippingFee`, `total` | `number` | PKR totals (Free shipping >= PKR 10,000, else PKR 250) |
| `items` | `OrderItem[]` | `productId`, `productName`, `productSlug`, `size`, `color`, `unitPrice`, `quantity`, `image` |
| `createdAt`, `updatedAt` | `string` | ISO timestamps |

### `localStorage` Keys
- `kova_db_products_v1`: Seeded & mutable product catalog
- `kova_db_users_v1`: Seeded & registered users (SHA-256 hashed passwords)
- `kova_db_orders_v1`: Seeded & placed COD orders
- `kova_auth_session_v1`: Current signed-in user session (`{ token, userId }`)
- `kova_demo_cart_v1`: Persisted customer shopping bag

## 4. Browser Backend API (`src/api/`)
All UI pages and contexts talk exclusively to async functions in `src/api/index.js` (with artificial network delay ~140–240ms and structured `ApiError` objects):
- **Catalog**: `getProducts(filters)`, `getProduct(slug)`
- **Auth**: `login({ email, password })`, `signup({ name, email, password })`, `logout()`, `getCurrentUser()`
- **Orders**: `placeOrder(payload)`, `getOrders()`, `getOrderByNumber(orderNumber)`
- **Admin (role-protected)**: `adminGetStats()`, `adminGetProducts()`, `adminCreateProduct(data)`, `adminUpdateProduct(id, data)`, `adminDeleteProduct(id)`, `adminGetOrders()`, `updateOrderStatus(orderId, status)`, `resetDemoData()`
