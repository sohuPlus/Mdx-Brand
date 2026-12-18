# MDX BRAND — Official Online Storefront

Zero-dependency Node.js online storefront, customer account portal, discount coupon engine, and admin order confirmation portal for **MDX BRAND (Since 1989)**.

## URLs & Routes
- `/` — Online Storefront & Checkout (`index.html`)
- `/login` — Customer Sign In, Registration & Order History (`login.html`)
- `/admin` — Admin Order Verification & Confirmation Portal (`admin.html`)

## Run Locally
```powershell
npm start
```
Open `http://127.0.0.1:3000/` in your browser.

## Environment Variables
- `PORT` — Listening port (defaults to `3000`)
- `HOST` — Listening host (defaults to `0.0.0.0`)
- `PUBLIC_DOMAIN` — Canonical public domain (defaults to `www.mdxbrand.com`)
- `MDX_ADMIN_PASSCODE` — Admin portal passcode (defaults to `MDX123`)

## Deploy to `www.mdxbrand.com`
1. Register `mdxbrand.com` (domain names cannot contain spaces).
2. Deploy this directory to a Node.js host (such as Render, Railway, Fly.io, or a Linux VPS) with start command `node server.js` and a persistent disk mounted at `./data` so `orders.json`, `users.json`, and `sessions.json` persist across restarts.
3. Set `MDX_ADMIN_PASSCODE` to your private production passcode in the host's environment variables.
4. In your domain registrar's DNS settings, point `www` (`CNAME`) to your host's domain and enable SSL/HTTPS so the site serves on `https://www.mdxbrand.com`.
