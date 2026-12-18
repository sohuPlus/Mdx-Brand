(() => {
  const ADMIN_TOKEN_KEY = "mdx_brand_admin_token_v1";
  const ORDER_STATUSES = [
    "Pending Admin Confirmation",
    "Confirmed — Preparing Atelier Dispatch",
    "Packed & Pressed",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];

  const loginView = document.getElementById("admin-login-view");
  const dashboardView = document.getElementById("admin-dashboard-view");
  const loginForm = document.getElementById("admin-login-form");
  const passcodeInput = document.getElementById("admin-passcode-input");
  const togglePasscodeBtn = document.getElementById("toggle-admin-passcode");
  const loginError = document.getElementById("admin-login-error");
  const logoutBtn = document.getElementById("admin-logout-btn");
  const statsGridEl = document.getElementById("admin-stats-grid");
  const ordersListEl = document.getElementById("admin-orders-list");
  const filterTabsEl = document.getElementById("admin-filter-tabs");
  const searchInputEl = document.getElementById("admin-search-input");
  const toastEl = document.getElementById("admin-toast");

  let adminOrders = [];
  let activeFilter = "ALL";
  let searchQuery = "";
  let toastTimer = null;

  function getToken() {
    try {
      return localStorage.getItem(ADMIN_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
      else localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // Ignore
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInr(val) {
    return `\u20B9${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function statusBadgeClass(status) {
    if (status === "Pending Admin Confirmation") return "badge-pending";
    if (status === "Cancelled") return "badge-cancelled";
    if (status === "Delivered") return "badge-delivered";
    return "badge-confirmed";
  }

  function renderStats() {
    const total = adminOrders.length;
    const pending = adminOrders.filter((o) => o.status === "Pending Admin Confirmation").length;
    const active = adminOrders.filter(
      (o) =>
        o.status !== "Pending Admin Confirmation" &&
        o.status !== "Cancelled" &&
        o.status !== "Delivered"
    ).length;
    const revenue = adminOrders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + (Number(o.totalInr) || 0), 0);

    statsGridEl.innerHTML = `
      <div class="stat-card">
        <span>TOTAL ORDERS</span>
        <strong>${total}</strong>
      </div>
      <div class="stat-card stat-pending">
        <span>PENDING CONFIRMATION</span>
        <strong>${pending}</strong>
      </div>
      <div class="stat-card">
        <span>CONFIRMED / IN PROGRESS</span>
        <strong>${active}</strong>
      </div>
      <div class="stat-card">
        <span>GROSS REVENUE</span>
        <strong>${formatInr(revenue)}</strong>
      </div>
    `;
  }

  function renderOrders() {
    let list = adminOrders;
    if (activeFilter !== "ALL") {
      list = list.filter((o) => o.status === activeFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter((o) => {
        const hay = [
          o.orderId,
          o.customer?.fullName,
          o.customer?.phone,
          o.customer?.email,
          o.customer?.city,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    if (list.length === 0) {
      ordersListEl.innerHTML = `
        <div class="admin-empty-box">
          <p>No orders match this filter yet.</p>
        </div>
      `;
      return;
    }

    ordersListEl.innerHTML = list
      .map((order) => {
        const isPending = order.status === "Pending Admin Confirmation";
        const dateStr = new Date(order.createdAt).toLocaleString();
        const paymentUpper = String(order.paymentMethod || "").toUpperCase();

        return `
          <article class="admin-order-card ${isPending ? "is-pending" : ""}" data-order-id="${escapeHtml(order.orderId)}">
            <div class="admin-order-head">
              <div>
                <div class="admin-id-row">
                  <strong class="mono">${escapeHtml(order.orderId)}</strong>
                  <span class="admin-status-badge ${statusBadgeClass(order.status)}">${escapeHtml(order.status)}</span>
                </div>
                <small class="admin-meta">${escapeHtml(dateStr)} &middot; Prepaid via <strong>${escapeHtml(
          paymentUpper
        )}</strong> &middot; ${escapeHtml(String(order.shippingMethod || "").toUpperCase())} Shipping</small>
              </div>
              <div class="admin-total-box">
                <span>TOTAL PAID</span>
                <strong>${formatInr(order.totalInr)}</strong>
              </div>
            </div>

            <div class="admin-order-body">
              <div class="admin-customer-col">
                <h4>Customer &amp; Shipping</h4>
                <p><strong>${escapeHtml(order.customer?.fullName)}</strong></p>
                <p>${escapeHtml(order.customer?.phone)} &middot; ${escapeHtml(order.customer?.email)}</p>
                <p>${escapeHtml(order.customer?.address)}, ${escapeHtml(order.customer?.city)}${
          order.customer?.state ? `, ${escapeHtml(order.customer.state)}` : ""
        } ${escapeHtml(order.customer?.postalCode)}, ${escapeHtml(order.customer?.country)}</p>
              </div>

              <div class="admin-items-col">
                <h4>Ordered Garments</h4>
                ${(order.items || [])
                  .map(
                    (it) => `
                  <div class="admin-item-line">
                    <span>${escapeHtml(it.title)} &middot; ${escapeHtml(it.variant)} &middot; Size <strong>${escapeHtml(
                      it.size
                    )}</strong> &times; ${it.quantity}</span>
                    <span>${formatInr(it.unitPriceInr * it.quantity)}</span>
                  </div>`
                  )
                  .join("")}
                ${
                  order.promoCode
                    ? `<div class="admin-item-line admin-discount-line"><span>Coupon (${escapeHtml(
                        order.promoCode
                      )})</span><span>-${formatInr(order.discountInr)}</span></div>`
                    : ""
                }
              </div>
            </div>

            <div class="admin-order-actions">
              ${
                isPending
                  ? `<button type="button" class="btn btn-primary btn-sm" data-quick-confirm="${escapeHtml(
                      order.orderId
                    )}">Confirm Order &check;</button>`
                  : ""
              }

              <select class="admin-select" data-status-select="${escapeHtml(order.orderId)}" aria-label="Order status">
                ${ORDER_STATUSES.map(
                  (st) =>
                    `<option value="${escapeHtml(st)}" ${st === order.status ? "selected" : ""}>${escapeHtml(
                      st
                    )}</option>`
                ).join("")}
              </select>

              <input
                type="text"
                class="admin-inline-input"
                data-tracking-input="${escapeHtml(order.orderId)}"
                value="${escapeHtml(order.trackingNumber || "")}"
                placeholder="Courier / Tracking ID (optional)"
              />

              <input
                type="text"
                class="admin-inline-input"
                data-note-input="${escapeHtml(order.orderId)}"
                value="${escapeHtml(order.adminNote || "")}"
                placeholder="Internal / Payment note"
              />

              <button type="button" class="btn-outline-sm" data-save-order="${escapeHtml(order.orderId)}">
                Save Update
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  async function fetchOrders() {
    const token = getToken();
    const res = await fetch("/api/admin/orders", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      setToken("");
      showLogin();
      return;
    }
    const data = await res.json();
    adminOrders = Array.isArray(data.orders) ? data.orders : [];
    renderStats();
    renderOrders();
  }

  async function updateOrder(orderId, payload) {
    const token = getToken();
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "Failed to update order.");
      return;
    }
    const idx = adminOrders.findIndex((o) => o.orderId === orderId);
    if (idx !== -1 && data.order) {
      adminOrders[idx] = data.order;
    }
    renderStats();
    renderOrders();
    showToast(`Updated ${orderId}: ${data.order.status}`);
  }

  function showDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    logoutBtn.hidden = false;
    fetchOrders();
  }

  function showLogin() {
    dashboardView.hidden = true;
    logoutBtn.hidden = true;
    loginView.hidden = false;
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const passcode = String(new FormData(loginForm).get("passcode") || "");
    const btn = document.getElementById("admin-login-submit");
    btn.disabled = true;
    btn.textContent = "Verifying...";

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        throw new Error(data.error || "Incorrect admin passcode.");
      }
      setToken(data.token);
      loginForm.reset();
      if (passcodeInput && togglePasscodeBtn) {
        passcodeInput.type = "password";
        togglePasscodeBtn.textContent = "Show";
        togglePasscodeBtn.setAttribute("aria-pressed", "false");
        togglePasscodeBtn.setAttribute("aria-label", "Show passcode");
      }
      showDashboard();
    } catch (err) {
      loginError.textContent = err.message || "Unable to unlock admin dashboard.";
      loginError.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = "Unlock Admin Dashboard →";
    }
  });

  if (togglePasscodeBtn && passcodeInput) {
    togglePasscodeBtn.addEventListener("click", () => {
      const showing = passcodeInput.type === "text";
      passcodeInput.type = showing ? "password" : "text";
      togglePasscodeBtn.textContent = showing ? "Show" : "Hide";
      togglePasscodeBtn.setAttribute("aria-pressed", String(!showing));
      togglePasscodeBtn.setAttribute("aria-label", showing ? "Show passcode" : "Hide passcode");
    });
  }

  logoutBtn.addEventListener("click", async () => {
    const token = getToken();
    if (token) {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken("");
    showLogin();
  });

  document.getElementById("admin-refresh-btn").addEventListener("click", () => {
    fetchOrders();
    showToast("Orders refreshed");
  });

  filterTabsEl.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-filter]");
    if (!tab) return;
    activeFilter = tab.dataset.filter;
    filterTabsEl.querySelectorAll(".filter-tab").forEach((el) => {
      el.classList.toggle("active", el === tab);
    });
    renderOrders();
  });

  searchInputEl.addEventListener("input", () => {
    searchQuery = searchInputEl.value.trim();
    renderOrders();
  });

  ordersListEl.addEventListener("click", (e) => {
    const confirmBtn = e.target.closest("[data-quick-confirm]");
    if (confirmBtn) {
      const orderId = confirmBtn.dataset.quickConfirm;
      const trackingInput = ordersListEl.querySelector(`[data-tracking-input="${orderId}"]`);
      const noteInput = ordersListEl.querySelector(`[data-note-input="${orderId}"]`);
      updateOrder(orderId, {
        status: "Confirmed — Preparing Atelier Dispatch",
        trackingNumber: trackingInput ? trackingInput.value : "",
        adminNote: noteInput ? noteInput.value : "",
      });
      return;
    }

    const saveBtn = e.target.closest("[data-save-order]");
    if (saveBtn) {
      const orderId = saveBtn.dataset.saveOrder;
      const statusSel = ordersListEl.querySelector(`[data-status-select="${orderId}"]`);
      const trackingInput = ordersListEl.querySelector(`[data-tracking-input="${orderId}"]`);
      const noteInput = ordersListEl.querySelector(`[data-note-input="${orderId}"]`);
      updateOrder(orderId, {
        status: statusSel ? statusSel.value : undefined,
        trackingNumber: trackingInput ? trackingInput.value : "",
        adminNote: noteInput ? noteInput.value : "",
      });
    }
  });

  // Boot check
  (async function init() {
    const token = getToken();
    if (!token) {
      showLogin();
      return;
    }
    try {
      const res = await fetch("/api/admin/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showDashboard();
      } else {
        setToken("");
        showLogin();
      }
    } catch {
      showLogin();
    }
  })();
})();
