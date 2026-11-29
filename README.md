# AETHERIA 3D — Luxury Microservices E-Commerce UI

A 3D interactive frontend built with **React, TypeScript, Tailwind CSS, and Three.js** tailored for the Spring Cloud microservices backend (`ApiGateway`, `AuthService`, `ProductService`, `InventoryService`, `OrderService`, `PaymentService`, and `UserService`).

## Key Features

- **Silent Refresh-Token Architecture (`src/services/tokenManager.ts` & `apiClient.ts`)**:
  - Stores short-lived `accessToken` in memory only.
  - Uses the backend's `HttpOnly` `refreshToken` cookie (`withCredentials: true`, plus single-flight mutex & JTI-safe rotation).
  - Automatically restores your session on page reload via `POST /auth/refresh` (no repeated email/password prompts).
  - Proactively rotates the access token ~45 seconds before expiry and intercepts `401` responses to refresh and replay requests seamlessly.
  - Syncs sign-out and token rotation across browser tabs via `BroadcastChannel`.
- **Interactive 3D UI (Obsidian, Champagne Gold & Bioluminescent Cyan)**:
  - Interactive WebGL Three.js Hero centerpiece (`Hero3DCanvas`) with iridescent PBR materials and pointer parallax.
  - 3D perspective tilt product cards (`TiltCard3D`) with live colorway switching and specular glare.
  - Interactive drag-to-orbit 3D Product Studio (`Product3DViewer`) tinted dynamically to the selected product color.
- **Full Backend Integration**:
  - Auth: Login, Registration with Email OTP verification, Forgot/Reset Password, Silent Refresh, Logout.
  - Storefront: All Products, New Drops, Trending, On Sale, Categories, Gender filter, Search, Recently Viewed.
  - Orders & Payments: Cart drawer, Inventory-reserved Order Placement (`/order/place`), Razorpay Checkout (`/payment/initiate/{orderId}`), Order history & cancellation.
  - User Profile & Operations Studio: Profile updates (`/user/me`, `/user/update`), Product/Inventory management, Redis cache clear.

## Running Locally

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:3000` and proxies `/api/*` directly to your Spring Cloud API Gateway at `http://localhost:8080` (with `Set-Cookie` handling so `HttpOnly` refresh cookies work seamlessly).
