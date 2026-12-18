const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_DOMAIN = process.env.PUBLIC_DOMAIN || "www.mdxbrand.com";
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");
const ADMIN_PASSCODE = process.env.MDX_ADMIN_PASSCODE || "MDX123";

const ALLOWED_ORDER_STATUSES = [
  "Pending Admin Confirmation",
  "Confirmed — Preparing Atelier Dispatch",
  "Packed & Pressed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function ensureStoreFile(filePath) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, "[]", "utf8");
  }
}

function readJsonArray(filePath) {
  ensureStoreFile(filePath);
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonArray(filePath, items) {
  ensureStoreFile(filePath);
  fs.writeFileSync(filePath, JSON.stringify(items, null, 2), "utf8");
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sanitizeUser(user) {
  return {
    userId: user.userId,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    city: user.city || "",
    address: user.address || "",
    createdAt: user.createdAt,
  };
}

function getBearerToken(req) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}

function getSessionUser(req) {
  const token = getBearerToken(req);
  if (!token) return null;
  const sessions = readJsonArray(SESSIONS_FILE);
  const session = sessions.find((s) => s.token === token);
  if (!session) return null;
  const users = readJsonArray(USERS_FILE);
  const user = users.find((u) => u.userId === session.userId);
  return user ? { user, token } : null;
}

function createSession(userId, role = "customer") {
  const token = crypto.randomBytes(24).toString("hex");
  const sessions = readJsonArray(SESSIONS_FILE);
  sessions.unshift({
    token,
    userId,
    role,
    createdAt: new Date().toISOString(),
  });
  writeJsonArray(SESSIONS_FILE, sessions.slice(0, 500));
  return token;
}

function getAdminSession(req) {
  const token = getBearerToken(req);
  if (!token) return null;
  const sessions = readJsonArray(SESSIONS_FILE);
  const session = sessions.find((s) => s.token === token && s.role === "admin");
  return session ? { token } : null;
}

function verifyAdminPasscode(input) {
  const a = Buffer.from(String(input || ""), "utf8");
  const b = Buffer.from(ADMIN_PASSCODE, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const FREE_SHIPPING_INR = 2999;
const STANDARD_SHIPPING_INR = 199;
const EXPRESS_SHIPPING_INR = 249;

const SERVER_COUPONS = {
  MDX1989: { type: "percent", value: 0.1, minInr: 0 },
  ATELIER500: { type: "flat", value: 500, minInr: 4000 },
  COUPLE15: { type: "percent", value: 0.15, minInr: 8000 },
  EXPRESSFREE: { type: "free_express", value: EXPRESS_SHIPPING_INR, minInr: 0 },
};

function computeOrderTotals(items, shippingMethod, rawPromoCode) {
  const subtotalInr = items.reduce((sum, it) => sum + it.unitPriceInr * it.quantity, 0);
  const code = rawPromoCode ? String(rawPromoCode).trim().toUpperCase() : "";
  const coupon = SERVER_COUPONS[code] || null;

  let discountInr = 0;
  let freeExpress = false;
  let appliedCode = "";

  if (coupon && subtotalInr >= coupon.minInr) {
    appliedCode = code;
    if (coupon.type === "percent") {
      discountInr = Math.round(subtotalInr * coupon.value);
    } else if (coupon.type === "flat") {
      discountInr = Math.min(subtotalInr, coupon.value);
    } else if (coupon.type === "free_express") {
      freeExpress = true;
    }
  }

  const discountedSubtotal = Math.max(0, subtotalInr - discountInr);
  const shippingInr =
    shippingMethod === "express"
      ? freeExpress
        ? 0
        : EXPRESS_SHIPPING_INR
      : discountedSubtotal >= FREE_SHIPPING_INR
      ? 0
      : STANDARD_SHIPPING_INR;

  return {
    promoCode: appliedCode,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr: discountedSubtotal + shippingInr,
  };
}

function generateOrderId() {
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  const stamp = String(Date.now()).slice(-4);
  return `MDX-89-${stamp}${suffix}`;
}

function validateOrderPayload(data) {
  if (!data || typeof data !== "object") {
    return "Invalid order payload.";
  }
  if (!Array.isArray(data.items) || data.items.length === 0) {
    return "Your shopping bag is empty.";
  }
  const customer = data.customer || {};
  if (!customer.fullName || !customer.phone || !customer.email) {
    return "Customer name, phone number, and email are required.";
  }
  if (!customer.address || !customer.city || !customer.postalCode) {
    return "Complete shipping address, city, and postal code are required.";
  }
  const payment = String(data.paymentMethod || "upi").toLowerCase();
  if (payment === "cod") {
    return "Cash on Delivery is not available. Please select a prepaid online payment method.";
  }
  if (!["upi", "card", "netbanking"].includes(payment)) {
    return "Invalid payment method. Please select UPI / QR, Card, or Net Banking.";
  }
  return null;
}

function serveStaticFile(reqPath, res) {
  let cleanPath = reqPath;
  if (cleanPath === "/") cleanPath = "/index.html";
  if (cleanPath === "/login") cleanPath = "/login.html";
  if (cleanPath === "/admin") cleanPath = "/admin.html";

  const resolved = path.resolve(ROOT_DIR, `.${cleanPath}`);

  // Prevent directory traversal outside ROOT_DIR
  if (!resolved.startsWith(ROOT_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  // Do not expose server internals or data stores publicly as static files
  const rel = path.relative(ROOT_DIR, resolved);
  if (rel.startsWith("data") || rel === "server.js" || rel === "package.json") {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  fs.stat(resolved, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(resolved).pipe(res);
  });
}

async function handleAuthApi(req, res, pathname) {
  if (req.method === "POST" && pathname === "/api/auth/register") {
    try {
      const body = await parseJsonBody(req);
      const fullName = String(body.fullName || "").trim();
      const phone = String(body.phone || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const city = String(body.city || "").trim();
      const address = String(body.address || "").trim();

      if (!fullName || !phone || !email) {
        sendJson(res, 400, { error: "Full name, phone number, and email are required." });
        return;
      }
      if (!email.includes("@")) {
        sendJson(res, 400, { error: "Please enter a valid email address." });
        return;
      }
      if (password.length < 6) {
        sendJson(res, 400, { error: "Password must be at least 6 characters." });
        return;
      }

      const users = readJsonArray(USERS_FILE);
      if (users.some((u) => u.email === email)) {
        sendJson(res, 409, { error: "An account with this email already exists. Please sign in." });
        return;
      }

      const user = {
        userId: `USR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        fullName,
        phone,
        email,
        city,
        address,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      users.unshift(user);
      writeJsonArray(USERS_FILE, users);

      const token = createSession(user.userId);
      sendJson(res, 201, { user: sanitizeUser(user), token });
    } catch (err) {
      sendJson(res, 400, { error: err.message || "Unable to register account." });
    }
    return true;
  }

  if (req.method === "POST" && pathname === "/api/auth/login") {
    try {
      const body = await parseJsonBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (!email || !password) {
        sendJson(res, 400, { error: "Email and password are required." });
        return true;
      }

      const users = readJsonArray(USERS_FILE);
      const user = users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        sendJson(res, 401, { error: "Invalid email or password." });
        return true;
      }

      const token = createSession(user.userId);
      sendJson(res, 200, { user: sanitizeUser(user), token });
    } catch (err) {
      sendJson(res, 400, { error: err.message || "Unable to sign in." });
    }
    return true;
  }

  if (req.method === "GET" && pathname === "/api/auth/me") {
    const auth = getSessionUser(req);
    if (!auth) {
      sendJson(res, 401, { error: "Not signed in." });
      return true;
    }
    sendJson(res, 200, { user: sanitizeUser(auth.user) });
    return true;
  }

  if (req.method === "POST" && pathname === "/api/auth/logout") {
    const token = getBearerToken(req);
    if (token) {
      const sessions = readJsonArray(SESSIONS_FILE).filter((s) => s.token !== token);
      writeJsonArray(SESSIONS_FILE, sessions);
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  return false;
}

async function handleAdminApi(req, res, pathname) {
  if (req.method === "POST" && pathname === "/api/admin/login") {
    try {
      const body = await parseJsonBody(req);
      if (!verifyAdminPasscode(body.passcode)) {
        sendJson(res, 401, { error: "Incorrect admin passcode." });
        return true;
      }
      const token = createSession("ADMIN", "admin");
      sendJson(res, 200, { token });
    } catch (err) {
      sendJson(res, 400, { error: err.message || "Unable to sign in." });
    }
    return true;
  }

  if (req.method === "POST" && pathname === "/api/admin/logout") {
    const token = getBearerToken(req);
    if (token) {
      const sessions = readJsonArray(SESSIONS_FILE).filter((s) => s.token !== token);
      writeJsonArray(SESSIONS_FILE, sessions);
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  const admin = getAdminSession(req);
  if (!admin) {
    sendJson(res, 401, { error: "Admin authentication required." });
    return true;
  }

  if (req.method === "GET" && pathname === "/api/admin/me") {
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (req.method === "GET" && pathname === "/api/admin/orders") {
    const orders = readJsonArray(ORDERS_FILE);
    sendJson(res, 200, { orders });
    return true;
  }

  if (req.method === "PATCH" && pathname.startsWith("/api/admin/orders/")) {
    const orderId = decodeURIComponent(pathname.slice("/api/admin/orders/".length))
      .trim()
      .toUpperCase();
    try {
      const body = await parseJsonBody(req);
      const orders = readJsonArray(ORDERS_FILE);
      const idx = orders.findIndex((o) => o.orderId === orderId);
      if (idx === -1) {
        sendJson(res, 404, { error: "Order not found." });
        return true;
      }

      const order = orders[idx];
      if (body.status !== undefined) {
        const nextStatus = String(body.status).trim();
        if (!ALLOWED_ORDER_STATUSES.includes(nextStatus)) {
          sendJson(res, 400, { error: "Invalid order status." });
          return true;
        }
        order.status = nextStatus;
        if (nextStatus === "Confirmed — Preparing Atelier Dispatch" && !order.confirmedAt) {
          order.confirmedAt = new Date().toISOString();
        }
      }
      if (body.trackingNumber !== undefined) {
        order.trackingNumber = String(body.trackingNumber).trim();
      }
      if (body.adminNote !== undefined) {
        order.adminNote = String(body.adminNote).trim();
      }
      order.updatedAt = new Date().toISOString();

      orders[idx] = order;
      writeJsonArray(ORDERS_FILE, orders);
      sendJson(res, 200, { order });
    } catch (err) {
      sendJson(res, 400, { error: err.message || "Unable to update order." });
    }
    return true;
  }

  return false;
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;

  if (pathname.startsWith("/api/admin/")) {
    const handled = await handleAdminApi(req, res, pathname);
    if (handled) return;
  }

  if (pathname.startsWith("/api/auth/")) {
    const handled = await handleAuthApi(req, res, pathname);
    if (handled) return;
  }

  if (req.method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, { status: "ok", brand: "MDX BRAND", since: 1989, domain: PUBLIC_DOMAIN });
    return;
  }

  if (req.method === "GET" && pathname === "/api/orders") {
    const orders = readJsonArray(ORDERS_FILE);
    if (urlObj.searchParams.get("mine") === "1") {
      const auth = getSessionUser(req);
      if (!auth) {
        sendJson(res, 401, { error: "Sign in to view your account orders." });
        return;
      }
      const userOrders = orders.filter(
        (o) =>
          o.userId === auth.user.userId ||
          (o.customer && String(o.customer.email || "").toLowerCase() === auth.user.email)
      );
      sendJson(res, 200, { orders: userOrders });
      return;
    }
    sendJson(res, 200, { orders });
    return;
  }

  if (req.method === "GET" && pathname.startsWith("/api/orders/")) {
    const orderId = decodeURIComponent(pathname.slice("/api/orders/".length)).trim().toUpperCase();
    const orders = readJsonArray(ORDERS_FILE);
    const match = orders.find((o) => o.orderId === orderId);
    if (!match) {
      sendJson(res, 404, { error: "Order not found." });
      return;
    }
    sendJson(res, 200, { order: match });
    return;
  }

  if (req.method === "POST" && pathname === "/api/orders") {
    try {
      const body = await parseJsonBody(req);
      const validationError = validateOrderPayload(body);
      if (validationError) {
        sendJson(res, 400, { error: validationError });
        return;
      }

      const auth = getSessionUser(req);
      const cleanItems = body.items.map((item) => ({
        productId: String(item.productId || ""),
        title: String(item.title || ""),
        variant: String(item.variant || ""),
        size: String(item.size || "M"),
        quantity: Math.max(1, Number(item.quantity) || 1),
        unitPriceInr: Number(item.unitPriceInr) || 0,
      }));
      const shippingMethod = body.shippingMethod === "express" ? "express" : "standard";
      const totals = computeOrderTotals(cleanItems, shippingMethod, body.promoCode);

      const order = {
        orderId: generateOrderId(),
        userId: auth ? auth.user.userId : null,
        createdAt: new Date().toISOString(),
        confirmedAt: null,
        status: "Pending Admin Confirmation",
        trackingNumber: "",
        adminNote: "",
        currency: body.currency === "USD" ? "USD" : "INR",
        items: cleanItems,
        customer: {
          fullName: String(body.customer.fullName).trim(),
          phone: String(body.customer.phone).trim(),
          email: String(body.customer.email).trim(),
          address: String(body.customer.address).trim(),
          city: String(body.customer.city).trim(),
          state: String(body.customer.state || "").trim(),
          postalCode: String(body.customer.postalCode).trim(),
          country: String(body.customer.country || "India").trim(),
        },
        shippingMethod,
        paymentMethod: String(body.paymentMethod || "upi").toLowerCase(),
        promoCode: totals.promoCode,
        subtotalInr: totals.subtotalInr,
        discountInr: totals.discountInr,
        shippingInr: totals.shippingInr,
        totalInr: totals.totalInr,
      };

      const orders = readJsonArray(ORDERS_FILE);
      orders.unshift(order);
      writeJsonArray(ORDERS_FILE, orders);

      sendJson(res, 201, { order });
    } catch (err) {
      sendJson(res, 400, { error: err.message || "Unable to place order." });
    }
    return;
  }

  sendJson(res, 404, { error: "API route not found." });
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;

  if (pathname.startsWith("/api/")) {
    handleApi(req, res, urlObj);
    return;
  }

  serveStaticFile(pathname, res);
});

server.listen(PORT, HOST, () => {
  ensureStoreFile(ORDERS_FILE);
  ensureStoreFile(USERS_FILE);
  ensureStoreFile(SESSIONS_FILE);
  console.log(`MDX Brand storefront listening on http://${HOST}:${PORT} (domain: https://${PUBLIC_DOMAIN})`);
});
