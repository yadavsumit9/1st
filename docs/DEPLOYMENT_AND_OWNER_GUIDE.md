# HappiMe Super Admin Command Centre & Headless WooCommerce Deployment Guide

## 1. Architecture Overview (Zero Mandatory Integration Barrier)
HappiMe runs as a single full-stack Node.js + Express + Vite application (`server.ts`, port `3000`) backed by Node 22's built-in **SQLite WAL database** (`node:sqlite`) and an encrypted Integration Centre:
- **Customer Storefront (`/`)**: Preserves 100% of HappiMe's Deep Teal (`#0B6477`) & Peach Pink (`#F7B5AD`) visual identity, official 6 product variants, 4 curated combinations, rounded buttons, and customer bag/order tracking. Includes a single discreet muted `Admin Login` link in Footer Zone D (`/admin/login`). Never displays admin links in the header or mobile bottom bar.
- **Super Admin Command Centre (`/admin`, `/admin/login`)**: Starts cleanly with **zero external integration environment variables**. Protected by scrypt password hashing, `HttpOnly` session cookies + CSRF validation, login rate limiting, optional RFC 6238 TOTP MFA, mandatory first-login password rotation when provisioned via env var, and 6-role server-enforced RBAC across 20 operational modules.

## 2. Minimal Infrastructure Environment Variables (`.env.example`)
External service credentials (WooCommerce, Razorpay, Shiprocket, WhatsApp Business Cloud API) are **NOT** required at startup and are configured later inside `/admin/integrations` with AES-256-GCM encryption at rest.

Only essential infrastructure settings belong in `.env`:
- `HAPPIME_ENCRYPTION_KEY`: Required in production (`NODE_ENV=production`). 32+ byte high-entropy secret (`openssl rand -hex 32`) used to encrypt integration credentials at rest. In local development, if omitted, HappiMe generates and persists a random local key in `data/.happime-local-master.key` (mode `0600`).
- `HAPPIME_INITIAL_ADMIN_PASSWORD`: Optional one-time initial password (>= 10 characters) to auto-provision the initial `happime.admin` Super Admin account (`HappiMe Super Admin`) on a fresh database. Forces an immediate password change on first login before any admin module can be accessed. Never overwrites existing accounts on restart.
- `HAPPIME_ADMIN_BOOTSTRAP_TOKEN`: Optional extra installation token when provisioning via the one-time `/admin/login` First-Run Setup form instead of `HAPPIME_INITIAL_ADMIN_PASSWORD`.
- `HAPPIME_ALLOWED_ORIGINS`: Optional comma-separated list of allowed production origins.

## 3. Initial Super Admin (`happime.admin`) Provisioning & First Login
Choose either of two zero-hardcoded-secret provisioning flows:
1. **Recommended Server-Side One-Time Provisioning**:
   - Set `HAPPIME_INITIAL_ADMIN_PASSWORD` in your server environment before first boot.
   - HappiMe creates `happime.admin` (`HappiMe Super Admin`, role `super_admin`) with `must_change_password = 1`.
   - Open `/admin/login`, sign in with `happime.admin` and the temporary password, and complete the mandatory **Set Your Permanent Password** checkpoint.
   - Remove `HAPPIME_INITIAL_ADMIN_PASSWORD` from server config after first login.
2. **One-Time First-Run Web Setup**:
   - If `HAPPIME_INITIAL_ADMIN_PASSWORD` is unset on a fresh database, `/admin/login` displays the one-time **Initial Super Admin Provisioning** form pre-populated with login ID `happime.admin`.
   - Once created, bootstrap locks permanently and `/admin/login` switches to standard sign-in.

## 4. WordPress + WooCommerce Installation Guide (Separate PHP/MySQL Hosting)
WooCommerce is a PHP/MySQL WordPress plugin and runs on its own HTTPS WordPress host (e.g., `https://store.happime.in` or `https://shop.yourdomain.com`) connected headlessly to this Node.js storefront & Super Admin Panel via WooCommerce REST API v3:
1. Provision HTTPS hosting with **PHP 8.1+**, **MySQL 8 / MariaDB 10.4+**, and an SSL certificate.
2. Install **WordPress** and activate the free **WooCommerce** plugin.
3. Configure **Settings → Permalinks** to **Post name** (required for `/wp-json/wc/v3/` REST API routes).
4. Set **WooCommerce → Settings → General** currency to **Indian Rupee (₹ / INR)**.
5. Enable **High-Performance Order Storage (HPOS)** under **WooCommerce → Settings → Advanced → Features**.
6. Optional: Upload and activate `deploy/woocommerce-plugin/happime-commerce-companion.php` in `wp-content/plugins/happime-commerce-companion/` for HPOS-compatible combination component stock deduction.
7. Generate API credentials under **WooCommerce → Settings → Advanced → REST API → Add key** with **Read/Write** permissions.
8. Open HappiMe `/admin/integrations`, enter your HTTPS Store URL, Consumer Key (`ck_...`), and Consumer Secret (`cs_...`), reauthenticate with your Super Admin password, save, and click **Test Connection**.
9. Run **Preview & Sync Catalogue** to synchronize the 2 official HappiMe variable products, 6 pack variations, and 4 combinations idempotently by SKU.
10. Optionally configure WooCommerce webhooks pointing to `https://yourdomain.com/api/webhooks/woocommerce`.

## 5. Optional External Services (Integration Centre)
All credentials are encrypted with AES-256-GCM at rest, require Super Admin password reauthentication to modify or disconnect, and display their active configuration source (`Admin Panel (Encrypted)`, `Environment Variable`, or `Not Configured`):
- **01 — WooCommerce**: Primary commerce backend (REST API v3).
- **02 — Razorpay** (Optional): Key ID, Key Secret, Webhook Secret -> `/api/webhooks/razorpay`.
- **03 — Shiprocket** (Optional): API User email/password, pickup location, webhook token -> `/api/webhooks/shiprocket`.
- **04 — WhatsApp Business Cloud API** (Optional): Phone Number ID, WABA ID, Permanent System User Token, App Secret, Verify Token -> `/api/webhooks/whatsapp`.

## 6. Official Confirmed Catalogue & Backups
- **Happy Calm Bites**: 10 Bites Trial Pack (Pouch, ₹450) · 15 Bites Little Ritual Pack (Plastic Jar, ₹649) · 28 Bites Everyday Pack (Plastic Jar, ₹1,199).
- **Happy Period Bites**: 10 Bites Trial Pack (Pouch, ₹499) · 15 Bites Little Ritual Pack (Plastic Jar, ₹749) · 28 Bites Everyday Pack (Plastic Jar, ₹1,499).
- **Verified Backups**: Use `/admin/system-health` → **Create Verified Backup** to generate SHA-256 checksummed SQLite WAL snapshots under `data/backups/`.
