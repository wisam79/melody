# Melody Store: Comprehensive Application Definition & Rules

This document serves as the absolute Source of Truth for the "Melody Store" application. It defines the architectural decisions, design philosophy, business logic, and strict constraints. **Any AI assistant working on this project MUST adhere strictly to these rules.**

---

## 1. Design Philosophy & UI/UX (Strict Rules)

*   **Light Mode Exclusive:** The application relies entirely on a pastel, light, and pink-dominated aesthetic. **Dark mode has been explicitly removed and MUST NOT be reintroduced.** All UI components must use light-mode Tailwind classes (`bg-white`, `bg-pink-50`, `text-gray-900`, etc.). Dark mode classes (e.g., `dark:bg-gray-800`) left in the codebase are vestigial and should be ignored or eventually removed.
*   **Native App Feel (PWA):** The web app is configured as a Progressive Web App (PWA) to feel like a native mobile app.
    *   Text selection is disabled on UI elements (buttons, menus) to prevent accidental highlighting (`user-select: none`).
    *   Tap highlight is removed (`-webkit-tap-highlight-color: transparent`).
    *   Overscroll bounce is disabled to prevent the browser "rubber-band" effect (`overscroll-behavior: none`).
*   **Mobile-First Layout:** The UI is designed primarily for mobile phones. Elements like category chips use horizontal scrolling (`overflow-x-auto`) rather than wrapping and stacking.
*   **Hero Section:** The Hero section is a premium, compact, and centered banner to reduce visual clutter and maximize focus on products.
*   **Typography:** The application uses the `IBM Plex Sans Arabic` font, which is **self-hosted** locally (not loaded via Google Fonts) for performance and offline stability.
*   **Interactive Product Cards:** Products support **Full-Screen Image Zooming** and **Native OS Sharing** via `navigator.share` (or clipboard fallback).

---

## 2. Technical Stack

*   **Frontend Core:** React 19, TypeScript, Vite 6.
*   **Styling:** Tailwind CSS v4. Utility classes should be merged safely using `tailwind-merge` and `clsx` (e.g., in `cn()` utility).
*   **Animations:** Framer Motion (`motion/react`) for page transitions, micro-interactions, and presence animations.
*   **Icons:** Lucide React.
*   **Backend & Infrastructure:** Firebase.
    *   **Hosting:** Hosts the frontend Vite build.
    *   **Firestore:** Real-time NoSQL database for Products, Orders, and Settings.
    *   **Auth:** Used exclusively for Admin panel access.
*   **State Management:** Purely Context API (`CartContext`, `WishlistContext`, `AuthContext`, `SettingsContext`). **No Redux or Zustand.**
*   **Lean Dependencies:** The project was purged of unused packages (e.g., `express`, `@google/genai`). **Do not add heavy dependencies unless explicitly requested.**

---

## 3. Core Business Logic & Data Flow

*   **Shopping Cart & Wishlist:**
    *   State is managed locally in the browser via `localStorage`.
    *   **Cross-Tab Sync:** A `storage` event listener is implemented to ensure that if a user opens the app in two tabs, adding to the cart in Tab A instantly updates Tab B.
    *   Limits: Max 20 distinct items in the cart, max 99 quantity per item (or max stock). Max 100 items in the wishlist.
*   **Search & Data Normalization:**
    *   **Arabic Digits:** The application features a utility (`normalizeDigits` in `src/lib/utils.ts`) that converts Arabic (١٢٣) and Persian (۱۲۳) numerals to standard Western numerals (123).
    *   This normalization is strictly applied to the **search bar** and **phone number inputs** to prevent queries from failing.
*   **Order Checkout & Validation:**
    *   **Phone Validation:** Phone numbers are strictly validated as Iraqi mobile numbers (starting with `073, 074, 075, 077, 078, 079` and exactly 11 digits).
    *   **Store Open/Close:** The checkout process is blocked if the admin marks the store as "Closed" in the settings.
    *   **Rate Limiting:** A 60-second cooldown is enforced via `localStorage` to prevent spamming the checkout button.
    *   **Discounts & Delivery:** Delivery fees are dynamically calculated based on the governorate and order subtotal. Free delivery thresholds and promo codes are evaluated in real-time from the Firestore Settings document.

---

## 4. Security & Admin Panel

*   **Admin Authorization:** Admin access is restricted to a single, hardcoded email (`wisamsamir78@gmail.com`). This is a deliberate design choice for a single-owner store.
*   **Firestore Rules (`firestore.rules`):**
    *   `products` and `settings`: Public read, Admin-only write.
    *   `orders`: Public create (with strict schema validation), Admin-only read/update/delete.
    *   Users can create orders, but cannot read the `orders` collection to protect customer privacy. The "Track Order" feature uses a query (`where('phoneNumber', '==', phone)`). *Note: Depending on the rules, this might require explicit rule structuring to allow querying own orders while preventing listing.*
*   **Admin Features:** The admin dashboard includes Product CRUD, Order Status Management (New -> Packing -> Shipped -> Delivered -> Cancelled), Global Store Settings, and **Client-Side Pagination** for performance.

---

## 5. Development Guidelines & Roadmap

*   **Routing:** React Router v7. Critical routes are bundled together. Non-critical routes (Admin, Track Order, Cart, Checkout) are Lazy Loaded (`React.lazy`) with `<Suspense>` fallbacks.
*   **Error Handling:** The app includes a Catch-All `NotFound` route (`*`) to gracefully handle invalid URLs.
*   **Component Structure:** Keep components small. Reusable UI elements go in `src/components/`. Page-level components go in `src/pages/`.
*   **Images:** Product images are stored as URLs. The app includes placeholder logic and zoom capabilities. Do not introduce complex image processing libraries on the client.
*   **Future Roadmap:** Integration with the **Al-Waseet Shipping API** is planned for automated logistics, shipping label generation, and advanced order dispatch management.

## 6. Strict AI Enforcement Directives

*   **Zero-Tolerance for Architectural Drift:** Do not introduce new state management libraries, new styling frameworks (Tailwind only), or new complex libraries without explicit approval.
*   **Security Priority:** Any modifications to `firestore.rules` or authentication logic must undergo a strict security review against data leaks.
*   **Aesthetic Continuity:** Always refer to the existing color palette (`pink`, `rose`, `gray`) and avoid injecting unapproved primary colors (e.g., standard blue, green) unless explicitly defining a status indicator.
*   **Documentation Integrity:** When fixing bugs or modifying logic, do not remove code comments or JSDoc strings that explain business logic.

---
**END OF RULES.** If a user asks to change a core rule (e.g., adding dark mode, changing state management), you must warn them that this violates the GEMINI.md constitution and ask for explicit confirmation before proceeding.
