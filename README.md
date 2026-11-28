# KOVA — Minimal Streetwear Demo Store

> **Non-Commercial Personal Learning Project**: This project is **not** for commercial use. All brand names, products, prices, SVG images, user accounts, and Cash on Delivery orders are fictional placeholders. No real products are sold and no real payments are processed.

## Overview
**KOVA** is a static single-page React + Vite clothing storefront designed with a minimal monochrome streetwear aesthetic. It works seamlessly on both **Vercel** (root `/`) and **GitHub Pages** (`/<repo-name>/`) with zero server-side code, zero external database, and zero hotlinked images.

### Key Features
- **Dual-Host Static Deployment (Vercel + GitHub Pages)**:
  - `vite.config.js` reads `VITE_BASE`: defaults to `/` for Vercel and local dev, and uses `/<repo-name>/` when `VITE_BASE` is set (automatically passed by `.github/workflows/deploy.yml`).
  - Uses React Router `HashRouter` so page refreshes and deep links work on any static host.
  - All local images, `seed.json`, and `favicon.svg` resolve through Vite imports or `import.meta.env.BASE_URL`.
- **Decoupled Browser "Backend" (`src/api/`)**:
  - Rest-style async methods (`getProducts`, `getProduct`, `login`, `signup`, `placeOrder`, `getOrders`, `adminCreateProduct`, `adminUpdateProduct`, `adminDeleteProduct`, `updateOrderStatus`, `resetDemoData`) with simulated latency and structured `ApiError` responses.
  - Persisted in `localStorage` and seeded on first visit from [`src/data/seed.json`](src/data/seed.json).
  - UI components and contexts never access `localStorage` database tables directly, so `src/api/` can later be swapped for a real backend (such as Supabase) by editing only that folder.
- **Catalog & Shopping**:
  - 22 seeded garments (12 T-shirts in `S–XL` and 10 trousers in `28–36`) with 67 locally stored SVG illustrations.
  - Home page (hero banner, new arrivals, featured categories, sale section), Shop filters (category, size, price range, sorting, search), Product Detail gallery & variant stock checks, persisted Shopping Bag, Cash on Delivery Checkout with validation, and Order Confirmation.
- **Accounts & Admin Dashboard**:
  - Customer signup/login/logout and order history.
  - Role-protected Admin Dashboard to add/edit/delete products, update per-size stock, update order statuses (`pending`, `shipped`, `delivered`, `cancelled`), and reset demo data.

---

## Demo Accounts & Security Notice

- **Admin Account**:
  - **Email**: `admin@kova-demo.local`
  - **Password**: `AdminPass123!`
- **Customer Account**:
  - **Email**: `customer@kova-demo.local`
  - **Password**: `Customer123!`

> **Demo-Grade Security Note**: Passwords are hashed in the browser using Web Crypto `SHA-256` (`src/api/crypto.js`) and all user, product, and order records live in `localStorage`. Because static storefronts have no server-side secret enforcement, this authentication and admin guard is **for learning/demo purposes only** and must never be used to protect real user data or production commerce.

---

## Project Structure
```text
.
├── .github/workflows/deploy.yml   # Automated GitHub Pages build & deploy (sets VITE_BASE)
├── public/
│   ├── 404.html                   # Static fallback redirecting to HashRouter
│   ├── favicon.svg                # Minimal KOVA favicon
│   └── images/                    # Locally stored SVG hero & garment illustrations
├── src/
│   ├── api/                       # Decoupled browser "backend" (localStorage + Web Crypto)
│   ├── components/                # Header (with mobile menu), Footer, ProductCard
│   ├── context/                   # AuthContext & persisted CartContext
│   ├── data/seed.json             # Initial 22 products, 2 users, 2 sample orders
│   ├── pages/                     # Home, Shop, ProductDetail, Cart, Checkout, Auth, Account, Admin
│   ├── styles/global.css          # Minimal monochrome streetwear responsive CSS
│   ├── utils/                     # Base-aware assetUrl helper & PKR/date formatters
│   ├── App.jsx                    # HashRouter routes
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js                 # Reads VITE_BASE (defaults to '/')
```

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
   *(On Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd install`.)*

2. **Start the local development server** (uses default `/` base):
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/`.

3. **Build and preview the production bundle locally**:
   - **Default (Vercel `/` base)**:
     ```bash
     npm run build
     npm run preview
     ```
     Open `http://localhost:4173/`.
   - **GitHub Pages subpath simulation** (e.g. repository `barki`):
     - macOS/Linux: `VITE_BASE=/barki/ npm run build && VITE_BASE=/barki/ npm run preview`
     - Windows PowerShell: `$env:VITE_BASE='/barki/'; npm.cmd run build; npm.cmd run preview`
     Open `http://localhost:4173/barki/`.

---

## Deploy on Vercel

1. **Push your code** to a GitHub repository.
2. **Import the repository in Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new) and select your repository.
3. **Configure Project Settings**:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: Leave `VITE_BASE` unset so Vite uses the default `/` base path.
4. Click **Deploy**. Every push to your default branch will build `dist` and publish at `https://<your-project>.vercel.app/`.

---

## Deploy on GitHub Pages

1. **Push your code to `main`**:
   ```bash
   git init
   git add .
   git commit -m "Initial static KOVA demo store"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```

2. **Enable GitHub Pages in Repository Settings**:
   - Open your repository on GitHub.
   - Go to **Settings** → **Pages**.
   - Under **Build and deployment** → **Source**, select **GitHub Actions**.
   - Every push to `main` automatically runs `.github/workflows/deploy.yml`, which sets `VITE_BASE=/${{ github.event.repository.name }}/`, builds `dist/`, and deploys to `https://<your-username>.github.io/<your-repo-name>/`.
