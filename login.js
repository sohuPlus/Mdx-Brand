(() => {
  const AUTH_TOKEN_KEY = "mdx_brand_auth_token_v1";
  const AUTH_USER_KEY = "mdx_brand_auth_user_v1";
  const LOCAL_USERS_KEY = "mdx_brand_local_users_v1";
  const LOCAL_ORDERS_KEY = "mdx_brand_orders_v1";

  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const loginError = document.getElementById("login-error");
  const registerError = document.getElementById("register-error");
  const authFormsView = document.getElementById("auth-forms-view");
  const dashboardView = document.getElementById("account-dashboard-view");
  const dashNameEl = document.getElementById("dash-name");
  const dashContactEl = document.getElementById("dash-contact");
  const dashOrdersListEl = document.getElementById("dash-orders-list");

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function saveAuth(user, token) {
    try {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } catch {
      // Ignore
    }
  }

  function clearAuth() {
    try {
      localStorage.removeItem(AUTH_USER_KEY);
      localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // Ignore
    }
  }

  function getStoredAuth() {
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY) || "";
      const user = JSON.parse(localStorage.getItem(AUTH_USER_KEY) || "null");
      return { token, user };
    } catch {
      return { token: "", user: null };
    }
  }

  function switchTab(mode) {
    const isLogin = mode === "login";
    tabLogin.classList.toggle("active", isLogin);
    tabRegister.classList.toggle("active", !isLogin);
    tabLogin.setAttribute("aria-selected", String(isLogin));
    tabRegister.setAttribute("aria-selected", String(!isLogin));
    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;
    loginError.hidden = true;
    registerError.hidden = true;
  }

  function formatInr(val) {
    return `\u20B9${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;
  }

  async function loadUserOrders(user, token) {
    let orders = [];
    try {
      const res = await fetch("/api/orders?mine=1", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        orders = Array.isArray(data.orders) ? data.orders : [];
      }
    } catch {
      // Fallback below
    }

    try {
      const localOrders = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || "[]");
      const seen = new Set(orders.map((o) => o.orderId));
      const matchingLocal = localOrders.filter(
        (o) =>
          !seen.has(o.orderId) &&
          (o.userId === user.userId ||
            (o.customer && String(o.customer.email || "").toLowerCase() === user.email.toLowerCase()))
      );
      orders = [...orders, ...matchingLocal];
    } catch {
      // Ignore
    }

    if (orders.length === 0) {
      dashOrdersListEl.innerHTML = `<p class="account-meta">You have not placed any orders with this account yet.</p>`;
      return;
    }

    dashOrdersListEl.innerHTML = orders
      .map(
        (order) => `
      <div class="dash-order-card">
        <div class="dash-order-head">
          <strong class="mono">${escapeHtml(order.orderId)}</strong>
          <span class="dash-status">${escapeHtml(order.status)}</span>
        </div>
        <div class="account-meta">${new Date(order.createdAt).toLocaleString()}</div>
        <div class="dash-order-items">
          ${order.items
            .map(
              (item) =>
                `<div>${escapeHtml(item.title)} (${escapeHtml(item.size)}) &times; ${item.quantity}</div>`
            )
            .join("")}
        </div>
        <div class="dash-order-total">Total: ${formatInr(order.totalInr)}</div>
      </div>`
      )
      .join("");
  }

  function showDashboard(user, token) {
    authFormsView.hidden = true;
    dashboardView.hidden = false;
    dashNameEl.textContent = user.fullName;
    const parts = [user.email, user.phone, user.city].filter(Boolean);
    dashContactEl.textContent = parts.join(" · ");
    loadUserOrders(user, token);
  }

  function showAuthForms() {
    dashboardView.hidden = true;
    authFormsView.hidden = false;
  }

  async function postAuth(endpoint, payload, offlineHandler) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }
      return data;
    } catch (err) {
      if (window.location.protocol === "file:" || err.name === "TypeError") {
        return offlineHandler(payload);
      }
      throw err;
    }
  }

  function offlineRegister(payload) {
    const users = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || "[]");
    const email = payload.email.trim().toLowerCase();
    if (users.some((u) => u.email === email)) {
      throw new Error("An account with this email already exists.");
    }
    const user = {
      userId: `USR-${Date.now()}`,
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      email,
      city: (payload.city || "").trim(),
      address: (payload.address || "").trim(),
      password: payload.password,
      createdAt: new Date().toISOString(),
    };
    users.unshift(user);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    const { password, ...safeUser } = user;
    return { user: safeUser, token: `local-${user.userId}` };
  }

  function offlineLogin(payload) {
    const users = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || "[]");
    const email = payload.email.trim().toLowerCase();
    const match = users.find((u) => u.email === email && u.password === payload.password);
    if (!match) {
      throw new Error("Invalid email or password.");
    }
    const { password, ...safeUser } = match;
    return { user: safeUser, token: `local-${match.userId}` };
  }

  function handleSuccessRedirectOrDashboard(user, token) {
    saveAuth(user, token);
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect");
    if (redirect === "checkout") {
      window.location.href = "index.html?checkout=1";
      return;
    }
    showDashboard(user, token);
  }

  tabLogin.addEventListener("click", () => switchTab("login"));
  tabRegister.addEventListener("click", () => switchTab("register"));
  document.getElementById("goto-register-btn").addEventListener("click", () => switchTab("register"));
  document.getElementById("goto-login-btn").addEventListener("click", () => switchTab("login"));

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const btn = document.getElementById("login-submit-btn");
    const formData = new FormData(loginForm);
    const payload = {
      email: String(formData.get("email") || "").trim(),
      password: String(formData.get("password") || ""),
    };

    btn.disabled = true;
    btn.textContent = "Signing In...";
    try {
      const data = await postAuth("/api/auth/login", payload, offlineLogin);
      handleSuccessRedirectOrDashboard(data.user, data.token);
    } catch (err) {
      loginError.textContent = err.message || "Invalid email or password.";
      loginError.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = "Sign In →";
    }
  });

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    registerError.hidden = true;
    const btn = document.getElementById("register-submit-btn");
    const formData = new FormData(registerForm);
    const payload = {
      fullName: String(formData.get("fullName") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      password: String(formData.get("password") || ""),
      city: String(formData.get("city") || "").trim(),
      address: String(formData.get("address") || "").trim(),
    };

    btn.disabled = true;
    btn.textContent = "Creating Account...";
    try {
      const data = await postAuth("/api/auth/register", payload, offlineRegister);
      handleSuccessRedirectOrDashboard(data.user, data.token);
    } catch (err) {
      registerError.textContent = err.message || "Could not create account.";
      registerError.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = "Create Account →";
    }
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    const { token } = getStoredAuth();
    if (token && !token.startsWith("local-")) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    clearAuth();
    showAuthForms();
    switchTab("login");
  });

  // Check initial session
  (async function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "register") {
      switchTab("register");
    }

    const { token, user } = getStoredAuth();
    if (!token || !user) {
      showAuthForms();
      return;
    }

    if (token.startsWith("local-")) {
      showDashboard(user, token);
      return;
    }

    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        saveAuth(data.user, token);
        showDashboard(data.user, token);
      } else {
        clearAuth();
        showAuthForms();
      }
    } catch {
      showDashboard(user, token);
    }
  })();
})();
