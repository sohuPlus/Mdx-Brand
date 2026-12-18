(() => {
  const STORAGE_CART_KEY = "mdx_brand_cart_v1";
  const STORAGE_ORDERS_KEY = "mdx_brand_orders_v1";
  const STORAGE_CURRENCY_KEY = "mdx_brand_currency_v1";
  const AUTH_TOKEN_KEY = "mdx_brand_auth_token_v1";
  const AUTH_USER_KEY = "mdx_brand_auth_user_v1";
  const FREE_SHIPPING_INR = 2999;
  const STANDARD_SHIPPING_INR = 199;
  const EXPRESS_SHIPPING_INR = 249;
  const USD_RATE = 84;
  const PROMO_CODES = {
    MDX1989: {
      code: "MDX1989",
      badge: "10% OFF",
      title: "Heritage Welcome",
      label: "10% off your order",
      type: "percent",
      value: 0.1,
      minInr: 0,
    },
    ATELIER500: {
      code: "ATELIER500",
      badge: "FLAT \u20B9500 OFF",
      title: "Atelier Credit",
      label: "Flat \u20B9500 off on orders \u20B94,000+",
      type: "flat",
      value: 500,
      minInr: 4000,
    },
    COUPLE15: {
      code: "COUPLE15",
      badge: "15% OFF",
      title: "Signature Pair",
      label: "15% off on orders \u20B98,000+",
      type: "percent",
      value: 0.15,
      minInr: 8000,
    },
    EXPRESSFREE: {
      code: "EXPRESSFREE",
      badge: "FREE EXPRESS",
      title: "Priority Air",
      label: "Free Express Air Dispatch",
      type: "free_express",
      value: EXPRESS_SHIPPING_INR,
      minInr: 0,
    },
  };

  const PRODUCTS = [
    {
      id: "design-1",
      code: "MDX-D01 · STUDIO EDITION",
      title: "Obsidian Botanical Longline Kurta Set",
      description:
        "A fluid knee-length obsidian kurta shirt featuring a collared button placket, side-slit hem, and bold raised white botanical artwork—paired with crisp ivory wide-leg trousers.",
      specs: [
        "100% Breathable Cotton-Linen",
        "Raised White Floral Relief Print",
        "Relaxed Longline Drape",
        "Ivory Wide-Leg Trousers Included in Full Set",
      ],
      images: [
        {
          src: "assets/images/design1-front.jpg",
          label: "01 · FRONT STUDIO",
          caption: "Design 01 — Full front silhouette with ivory wide-leg trousers",
        },
        {
          src: "assets/images/design1-side.jpg",
          label: "02 · SIDE DRAPE",
          caption: "Design 01 — Side profile showing rolled sleeves and hem floral placement",
        },
        {
          src: "assets/images/design1-detail.jpg",
          label: "03 · TEXTILE DETAIL",
          caption: "Design 01 — Close-up of the textured white floral artwork on obsidian weave",
        },
      ],
      variants: [
        { id: "full-set", name: "Complete 2-Piece Set", subtitle: "Kurta + Ivory Trousers", priceInr: 4499 },
        { id: "top-only", name: "Longline Kurta Only", subtitle: "Signature Floral Top", priceInr: 3199 },
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
    },
    {
      id: "design-2",
      code: "MDX-D02 · GOLDEN HOUR EDITION",
      title: "Solstice Charcoal Tailored Co-Ord",
      description:
        "Monochrome precision in deep matte charcoal. Designed with a relaxed Cuban camp collar, single chest welt pocket, tonal buttons, and matching pleated slim-tailored trousers.",
      specs: [
        "Matte Tropical Suiting Blend",
        "Open Cuban Camp Collar",
        "Structured Back Shoulder Yoke",
        "Matching Tailored Trousers",
      ],
      images: [
        {
          src: "assets/images/design2-front.jpg",
          label: "01 · FULL LOOK",
          caption: "Design 02 — Full tailored co-ord silhouette in golden-hour light",
        },
        {
          src: "assets/images/design2-pose.jpg",
          label: "02 · EDITORIAL DRAPE",
          caption: "Design 02 — Relaxed camp collar and sleeve proportion",
        },
        {
          src: "assets/images/design2-back.jpg",
          label: "03 · BACK YOKE",
          caption: "Design 02 — Clean back shoulder seam and matte charcoal drape",
        },
      ],
      variants: [
        { id: "full-set", name: "Complete 2-Piece Co-Ord", subtitle: "Shirt + Tailored Trousers", priceInr: 5299 },
        { id: "top-only", name: "Camp Collar Shirt Only", subtitle: "Charcoal Tailored Top", priceInr: 3299 },
      ],
      sizes: ["S", "M", "L", "XL", "XXL"],
    },
  ];

  // Per-product UI selection state
  const productState = {};
  PRODUCTS.forEach((p) => {
    productState[p.id] = {
      imageIndex: 0,
      variantId: p.variants[0].id,
      size: "M",
      quantity: 1,
    };
  });

  let currency = loadCurrency();
  let cart = loadCart();
  let activePromo = "";

  // DOM refs
  const productsContainer = document.getElementById("products-container");
  const bagCountEl = document.getElementById("bag-count");
  const cartDrawer = document.getElementById("cart-drawer");
  const cartBackdrop = document.getElementById("cart-backdrop");
  const cartItemsEl = document.getElementById("cart-items");
  const shippingProgressEl = document.getElementById("shipping-progress");
  const cartFooterEl = document.getElementById("cart-footer");
  const cartSubtotalEl = document.getElementById("cart-subtotal");
  const cartDiscountRowEl = document.getElementById("cart-discount-row");
  const appliedPromoLabelEl = document.getElementById("applied-promo-label");
  const cartDiscountEl = document.getElementById("cart-discount");
  const cartShippingEl = document.getElementById("cart-shipping");
  const cartTotalEl = document.getElementById("cart-total");
  const promoInputEl = document.getElementById("promo-input");
  const promoFeedbackEl = document.getElementById("promo-feedback");
  const couponsGridEl = document.getElementById("coupons-grid");
  const bagCouponChipsEl = document.getElementById("bag-coupon-chips");
  const checkoutCouponChipsEl = document.getElementById("checkout-coupon-chips");
  const checkoutPromoInputEl = document.getElementById("checkout-promo-input");
  const checkoutPromoFeedbackEl = document.getElementById("checkout-promo-feedback");

  const checkoutModal = document.getElementById("checkout-modal");
  const checkoutForm = document.getElementById("checkout-form");
  const checkoutItemsListEl = document.getElementById("checkout-items-list");
  const checkoutSubtotalEl = document.getElementById("checkout-subtotal");
  const checkoutDiscountRowEl = document.getElementById("checkout-discount-row");
  const checkoutDiscountEl = document.getElementById("checkout-discount");
  const checkoutShippingEl = document.getElementById("checkout-shipping");
  const checkoutTotalEl = document.getElementById("checkout-total");
  const checkoutErrorEl = document.getElementById("checkout-error");
  const placeOrderBtn = document.getElementById("place-order-btn");
  const orderConfirmationView = document.getElementById("order-confirmation-view");
  const confirmedOrderIdEl = document.getElementById("confirmed-order-id");
  const confirmedReceiptEl = document.getElementById("confirmed-receipt");

  const ordersModal = document.getElementById("orders-modal");
  const ordersListEl = document.getElementById("orders-list");
  const trackOrderForm = document.getElementById("track-order-form");
  const trackOrderInput = document.getElementById("track-order-input");
  const trackFeedbackEl = document.getElementById("track-feedback");

  const sizeModal = document.getElementById("size-modal");
  const lightboxModal = document.getElementById("lightbox-modal");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function loadCurrency() {
    try {
      const saved = localStorage.getItem(STORAGE_CURRENCY_KEY);
      return saved === "USD" ? "USD" : "INR";
    } catch {
      return "INR";
    }
  }

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_CART_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadLocalOrders() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_ORDERS_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalOrder(order) {
    try {
      const existing = loadLocalOrders().filter((o) => o.orderId !== order.orderId);
      existing.unshift(order);
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(existing));
    } catch {
      // Ignore storage errors
    }
  }

  function formatMoney(inrAmount, targetCurrency = currency) {
    const val = Number(inrAmount) || 0;
    if (targetCurrency === "USD") {
      const usd = Math.round(val / USD_RATE);
      return `$${usd.toLocaleString("en-US")}`;
    }
    return `\u20B9${Math.round(val).toLocaleString("en-IN")}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function updateStaticPrices() {
    document.querySelectorAll("[data-price-inr]").forEach((el) => {
      const inr = Number(el.getAttribute("data-price-inr")) || 0;
      el.textContent = formatMoney(inr);
    });
    document.querySelectorAll(".currency-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.currency === currency);
    });
  }

  function renderProducts() {
    productsContainer.innerHTML = PRODUCTS.map((product) => {
      const state = productState[product.id];
      const activeImage = product.images[state.imageIndex];
      const activeVariant = product.variants.find((v) => v.id === state.variantId) || product.variants[0];

      return `
        <article class="product-card" id="product-${product.id}">
          <div class="product-gallery">
            <div class="gallery-thumbs" role="tablist" aria-label="${escapeHtml(product.title)} views">
              ${product.images
                .map(
                  (img, idx) => `
                <button
                  type="button"
                  class="thumb-btn ${idx === state.imageIndex ? "active" : ""}"
                  data-product="${product.id}"
                  data-thumb-index="${idx}"
                  aria-label="View ${escapeHtml(img.label)}"
                >
                  <img src="${img.src}" alt="${escapeHtml(img.caption)}" />
                </button>`
                )
                .join("")}
            </div>

            <div
              class="gallery-stage"
              data-open-lightbox="${activeImage.src}"
              data-lightbox-caption="${escapeHtml(activeImage.caption)}"
              title="Click to zoom"
            >
              <span class="angle-badge">${escapeHtml(activeImage.label)}</span>
              <img src="${activeImage.src}" alt="${escapeHtml(activeImage.caption)}" />
              <span class="zoom-badge">Click to Zoom</span>
            </div>
          </div>

          <div class="product-info">
            <div class="product-top-row">
              <span class="product-code">${escapeHtml(product.code)}</span>
              <span class="stock-pill">In Stock &middot; Ready to Ship</span>
            </div>

            <h3>${escapeHtml(product.title)}</h3>

            <div class="product-price-row">
              <span class="product-price">${formatMoney(activeVariant.priceInr)}</span>
              <span class="product-tax-note">Inclusive of all taxes &middot; ${escapeHtml(activeVariant.subtitle)}</span>
            </div>

            <p class="product-desc">${escapeHtml(product.description)}</p>

            <div class="spec-chips">
              ${product.specs.map((spec) => `<span class="spec-chip">${escapeHtml(spec)}</span>`).join("")}
            </div>

            <div class="control-group">
              <div class="control-header">
                <span class="control-label">Configuration</span>
              </div>
              <div class="variant-pills">
                ${product.variants
                  .map(
                    (variant) => `
                  <button
                    type="button"
                    class="variant-btn ${variant.id === state.variantId ? "active" : ""}"
                    data-product="${product.id}"
                    data-variant="${variant.id}"
                  >
                    <strong>${escapeHtml(variant.name)}</strong>
                    <span>${formatMoney(variant.priceInr)} &middot; ${escapeHtml(variant.subtitle)}</span>
                  </button>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="control-group">
              <div class="control-header">
                <span class="control-label">Select Size (${escapeHtml(state.size)})</span>
                <button type="button" class="text-link-btn" data-open-size-guide>Size Guide</button>
              </div>
              <div class="size-pills">
                ${product.sizes
                  .map(
                    (sz) => `
                  <button
                    type="button"
                    class="size-btn ${sz === state.size ? "active" : ""}"
                    data-product="${product.id}"
                    data-size="${sz}"
                  >
                    ${sz}
                  </button>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="order-actions-row">
              <div class="qty-stepper" aria-label="Quantity selector">
                <button type="button" data-qty-delta="-1" data-product="${product.id}" aria-label="Decrease quantity">&minus;</button>
                <span>${state.quantity}</span>
                <button type="button" data-qty-delta="1" data-product="${product.id}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="btn btn-outline" data-add-to-bag="${product.id}">
                Add to Bag
              </button>
              <button type="button" class="btn btn-primary" data-order-now="${product.id}">
                Order Now &rarr;
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function addProductToCart(productId, openCheckoutImmediately = false) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const state = productState[productId];
    const variant = product.variants.find((v) => v.id === state.variantId) || product.variants[0];
    const key = `${product.id}__${variant.id}__${state.size}`;

    const existing = cart.find((item) => item.key === key);
    if (existing) {
      existing.quantity += state.quantity;
    } else {
      cart.push({
        key,
        productId: product.id,
        title: product.title,
        variantId: variant.id,
        variant: variant.name,
        size: state.size,
        quantity: state.quantity,
        unitPriceInr: variant.priceInr,
        image: product.images[0].src,
      });
    }

    saveCart();
    renderCart();

    if (openCheckoutImmediately) {
      openCheckoutModal();
    } else {
      openCartDrawer();
      showToast(`Added ${product.title} (${state.size}) to your bag`);
    }
  }

  function calculateTotals(shippingMethod = "standard") {
    const subtotalInr = cart.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
    const promo = activePromo ? PROMO_CODES[activePromo] : null;

    let discountInr = 0;
    let freeExpressApplied = false;
    let promoMinShortfallInr = 0;

    if (promo && subtotalInr > 0) {
      if (subtotalInr < promo.minInr) {
        promoMinShortfallInr = promo.minInr - subtotalInr;
      } else if (promo.type === "percent") {
        discountInr = Math.round(subtotalInr * promo.value);
      } else if (promo.type === "flat") {
        discountInr = Math.min(subtotalInr, promo.value);
      } else if (promo.type === "free_express") {
        freeExpressApplied = true;
      }
    }

    const discountedSubtotal = Math.max(0, subtotalInr - discountInr);

    let shippingInr = 0;
    if (cart.length > 0) {
      if (shippingMethod === "express") {
        shippingInr = freeExpressApplied ? 0 : EXPRESS_SHIPPING_INR;
      } else {
        shippingInr = discountedSubtotal >= FREE_SHIPPING_INR ? 0 : STANDARD_SHIPPING_INR;
      }
    }

    const totalInr = discountedSubtotal + shippingInr;
    return { subtotalInr, discountInr, shippingInr, totalInr, freeExpressApplied, promoMinShortfallInr };
  }

  function renderCoupons() {
    const couponList = Object.values(PROMO_CODES);
    if (couponsGridEl) {
      couponsGridEl.innerHTML = couponList
        .map((c) => {
          const isActive = activePromo === c.code;
          const minNote = c.minInr > 0 ? `Min. order ${formatMoney(c.minInr)}` : "No minimum order";
          const desc =
            c.type === "flat"
              ? `Flat ${formatMoney(c.value)} off orders ${formatMoney(c.minInr)}+`
              : c.type === "free_express"
              ? `Free Express Air Dispatch (saves ${formatMoney(c.value)})`
              : c.label;
          return `
            <div class="coupon-ticket ${isActive ? "active" : ""}">
              <div class="coupon-ticket-top">
                <span class="coupon-badge">${escapeHtml(c.badge)}</span>
                <span class="coupon-min">${escapeHtml(minNote)}</span>
              </div>
              <strong class="coupon-title">${escapeHtml(c.title)}</strong>
              <p class="coupon-desc">${escapeHtml(desc)}</p>
              <div class="coupon-ticket-foot">
                <code class="coupon-code">${escapeHtml(c.code)}</code>
                <button type="button" class="coupon-apply-btn" data-select-coupon="${escapeHtml(c.code)}">
                  ${isActive ? "Applied \u2713" : "Apply"}
                </button>
              </div>
            </div>`;
        })
        .join("");
    }

    const chipsMarkup = couponList
      .map((c) => {
        const isActive = activePromo === c.code;
        return `<button type="button" class="coupon-chip ${isActive ? "active" : ""}" data-select-coupon="${escapeHtml(
          c.code
        )}">${escapeHtml(c.code)} &middot; ${escapeHtml(c.badge)}</button>`;
      })
      .join("");

    if (bagCouponChipsEl) bagCouponChipsEl.innerHTML = chipsMarkup;
    if (checkoutCouponChipsEl) checkoutCouponChipsEl.innerHTML = chipsMarkup;
  }

  function applyPromoCode(rawCode, { toggleIfSame = false } = {}) {
    const code = String(rawCode || "").trim().toUpperCase();
    if (!code || (toggleIfSame && activePromo === code)) {
      activePromo = "";
      if (promoInputEl) promoInputEl.value = "";
      if (checkoutPromoInputEl) checkoutPromoInputEl.value = "";
      const msg = "Coupon removed.";
      if (promoFeedbackEl) promoFeedbackEl.textContent = msg;
      if (checkoutPromoFeedbackEl) checkoutPromoFeedbackEl.textContent = msg;
      renderCoupons();
      renderCart();
      if (!checkoutModal.hidden) renderCheckoutSummary();
      return;
    }

    const promo = PROMO_CODES[code];
    if (!promo) {
      const errMsg = "Invalid coupon. Valid codes: MDX1989, ATELIER500, COUPLE15, EXPRESSFREE.";
      if (promoFeedbackEl) promoFeedbackEl.textContent = errMsg;
      if (checkoutPromoFeedbackEl) checkoutPromoFeedbackEl.textContent = errMsg;
      return;
    }

    activePromo = code;
    if (promoInputEl) promoInputEl.value = code;
    if (checkoutPromoInputEl) checkoutPromoInputEl.value = code;

    const subtotalInr = cart.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
    let msg = `Coupon ${code} applied (${promo.label}).`;
    if (subtotalInr === 0) {
      msg = `Coupon ${code} selected — it will apply when you add items to your bag.`;
    } else if (subtotalInr < promo.minInr) {
      msg = `Coupon ${code} selected — add ${formatMoney(promo.minInr - subtotalInr)} more to unlock it.`;
    }

    if (promoFeedbackEl) promoFeedbackEl.textContent = msg;
    if (checkoutPromoFeedbackEl) checkoutPromoFeedbackEl.textContent = msg;
    showToast(msg);
    renderCoupons();
    renderCart();
    if (!checkoutModal.hidden) renderCheckoutSummary();
  }

  function renderCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    bagCountEl.textContent = String(totalCount);

    const { subtotalInr, discountInr, shippingInr, totalInr } = calculateTotals("standard");

    // Free shipping bar
    if (cart.length === 0) {
      shippingProgressEl.innerHTML = `Free standard shipping on orders over <strong>${formatMoney(FREE_SHIPPING_INR)}</strong>.`;
    } else if (subtotalInr - discountInr >= FREE_SHIPPING_INR) {
      shippingProgressEl.innerHTML = `
        <span>You unlocked <strong>FREE Atelier Delivery</strong>!</span>
        <div class="progress-track"><div class="progress-fill" style="width:100%"></div></div>
      `;
    } else {
      const remaining = FREE_SHIPPING_INR - (subtotalInr - discountInr);
      const pct = Math.min(100, Math.round(((subtotalInr - discountInr) / FREE_SHIPPING_INR) * 100));
      shippingProgressEl.innerHTML = `
        <span>Add <strong>${formatMoney(remaining)}</strong> more for free standard shipping.</span>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      `;
    }

    if (cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <p>Your shopping bag is currently empty.</p>
          <a href="#collection" class="btn btn-primary" id="empty-shop-btn">Explore Collection</a>
        </div>
      `;
      cartFooterEl.hidden = true;
      return;
    }

    cartFooterEl.hidden = false;
    cartItemsEl.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${escapeHtml(item.title)}" />
        <div class="cart-item-body">
          <div>
            <div class="cart-item-head">
              <strong>${escapeHtml(item.title)}</strong>
              <strong>${formatMoney(item.unitPriceInr * item.quantity)}</strong>
            </div>
            <div class="cart-item-meta">${escapeHtml(item.variant)} &middot; Size ${escapeHtml(item.size)}</div>
          </div>
          <div class="cart-item-foot">
            <div class="mini-stepper">
              <button type="button" data-cart-delta="-1" data-cart-key="${escapeHtml(item.key)}" aria-label="Decrease">&minus;</button>
              <span>${item.quantity}</span>
              <button type="button" data-cart-delta="1" data-cart-key="${escapeHtml(item.key)}" aria-label="Increase">+</button>
            </div>
            <button type="button" class="remove-item-btn" data-cart-remove="${escapeHtml(item.key)}">Remove</button>
          </div>
        </div>
      </div>`
      )
      .join("");

    cartSubtotalEl.textContent = formatMoney(subtotalInr);
    if (discountInr > 0) {
      cartDiscountRowEl.hidden = false;
      appliedPromoLabelEl.textContent = activePromo;
      cartDiscountEl.textContent = `-${formatMoney(discountInr)}`;
    } else {
      cartDiscountRowEl.hidden = true;
    }
    cartShippingEl.textContent = shippingInr === 0 ? "Free" : formatMoney(shippingInr);
    cartTotalEl.textContent = formatMoney(totalInr);
  }

  function renderCheckoutSummary() {
    const selectedMethod =
      checkoutForm.querySelector('input[name="shippingMethod"]:checked')?.value || "standard";
    const { subtotalInr, discountInr, shippingInr, totalInr, freeExpressApplied, promoMinShortfallInr } =
      calculateTotals(selectedMethod);

    checkoutItemsListEl.innerHTML = cart
      .map(
        (item) => `
      <div class="checkout-item-row">
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <small>${escapeHtml(item.variant)} &middot; Size ${escapeHtml(item.size)} &times; ${item.quantity}</small>
        </div>
        <strong>${formatMoney(item.unitPriceInr * item.quantity)}</strong>
      </div>`
      )
      .join("");

    checkoutSubtotalEl.textContent = formatMoney(subtotalInr);
    if (discountInr > 0) {
      checkoutDiscountRowEl.hidden = false;
      checkoutDiscountEl.textContent = `-${formatMoney(discountInr)} (${activePromo})`;
    } else if (freeExpressApplied && selectedMethod === "express") {
      checkoutDiscountRowEl.hidden = false;
      checkoutDiscountEl.textContent = `Free Express (${activePromo})`;
    } else {
      checkoutDiscountRowEl.hidden = true;
    }

    if (activePromo && promoMinShortfallInr > 0 && checkoutPromoFeedbackEl) {
      checkoutPromoFeedbackEl.textContent = `Add ${formatMoney(promoMinShortfallInr)} more to activate ${activePromo}.`;
    } else if (activePromo && PROMO_CODES[activePromo] && checkoutPromoFeedbackEl) {
      checkoutPromoFeedbackEl.textContent = `Applied ${activePromo}: ${PROMO_CODES[activePromo].label}`;
    }

    checkoutShippingEl.textContent = shippingInr === 0 ? "Free" : formatMoney(shippingInr);
    checkoutTotalEl.textContent = formatMoney(totalInr);
  }

  function openCartDrawer() {
    cartBackdrop.hidden = false;
    cartDrawer.hidden = false;
  }

  function closeCartDrawer() {
    cartBackdrop.hidden = true;
    cartDrawer.hidden = true;
  }

  function getStoredCustomerAuth() {
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY) || "";
      const user = JSON.parse(localStorage.getItem(AUTH_USER_KEY) || "null");
      return { token, user };
    } catch {
      return { token: "", user: null };
    }
  }

  function updateCustomerUi(user) {
    const navLink = document.getElementById("account-nav-link");
    const mobileLink = document.getElementById("account-mobile-link");
    const checkoutBar = document.getElementById("checkout-account-bar");
    if (user && user.fullName) {
      const firstName = user.fullName.trim().split(/\s+/)[0];
      if (navLink) navLink.textContent = `${firstName} · Account`;
      if (mobileLink) mobileLink.textContent = `${firstName} · Account`;
      if (checkoutBar) {
        checkoutBar.innerHTML = `<span>Signed in as <strong>${escapeHtml(user.fullName)}</strong> &middot; <a href="login.html">Manage Account</a></span>`;
      }
    } else {
      if (navLink) navLink.textContent = "Sign In";
      if (mobileLink) mobileLink.textContent = "Customer Sign In";
      if (checkoutBar) {
        checkoutBar.innerHTML = `<span>Have an MDX Client Account? <a href="login.html?redirect=checkout">Sign in to auto-fill</a></span>`;
      }
    }
  }

  function prefillCheckoutFromCustomer(user) {
    if (!user) return;
    const setIfEmpty = (name, val) => {
      const input = checkoutForm.elements[name];
      if (input && !input.value && val) input.value = val;
    };
    setIfEmpty("fullName", user.fullName);
    setIfEmpty("phone", user.phone);
    setIfEmpty("email", user.email);
    setIfEmpty("city", user.city);
    setIfEmpty("address", user.address);
  }

  function openCheckoutModal() {
    if (cart.length === 0) {
      showToast("Add at least one design to your bag before ordering.");
      return;
    }
    closeCartDrawer();
    checkoutForm.hidden = false;
    orderConfirmationView.hidden = true;
    checkoutErrorEl.hidden = true;
    const { user } = getStoredCustomerAuth();
    updateCustomerUi(user);
    prefillCheckoutFromCustomer(user);
    renderCheckoutSummary();
    checkoutModal.hidden = false;
  }

  function closeCheckoutModal() {
    checkoutModal.hidden = true;
  }

  function openLightbox(src, caption) {
    lightboxImg.src = src;
    lightboxCaption.textContent = caption || "";
    lightboxModal.hidden = false;
  }

  function closeAllModals() {
    closeCartDrawer();
    checkoutModal.hidden = true;
    ordersModal.hidden = true;
    sizeModal.hidden = true;
    lightboxModal.hidden = true;
  }

  function createClientOrderId() {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    const stamp = String(Date.now()).slice(-4);
    return `MDX-89-${stamp}${rand}`;
  }

  async function submitOrder(payload) {
    const { token } = getStoredCustomerAuth();
    const headers = { "Content-Type": "application/json" };
    if (token && !token.startsWith("local-")) {
      headers.Authorization = `Bearer ${token}`;
    }
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Order server error");
      }
      const data = await res.json();
      if (data && data.order) {
        saveLocalOrder(data.order);
        return data.order;
      }
    } catch (err) {
      // If opened statically without the Node backend, persist locally so online ordering still works
      if (window.location.protocol === "file:" || err.name === "TypeError") {
        const offlineOrder = {
          ...payload,
          orderId: createClientOrderId(),
          createdAt: new Date().toISOString(),
          status: "Confirmed — Atelier Order Registered",
        };
        saveLocalOrder(offlineOrder);
        return offlineOrder;
      }
      throw err;
    }
  }

  function renderReceipt(order) {
    const orderCurrency = order.currency || currency;
    const paymentLabels = {
      upi: "UPI / QR Instant Pay",
      card: "Credit / Debit Card",
      netbanking: "Net Banking",
    };

    confirmedOrderIdEl.textContent = order.orderId;
    confirmedReceiptEl.innerHTML = `
      <div class="order-history-head">
        <div>
          <strong>${escapeHtml(order.customer.fullName)}</strong>
          <div class="cart-item-meta">${escapeHtml(order.customer.email)} &middot; ${escapeHtml(order.customer.phone)}</div>
        </div>
        <span class="status-chip">${escapeHtml(order.status)}</span>
      </div>
      <div class="cart-item-meta" style="margin-bottom:0.8rem;">
        Ship to: ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}${
      order.customer.state ? `, ${escapeHtml(order.customer.state)}` : ""
    } ${escapeHtml(order.customer.postalCode)}, ${escapeHtml(order.customer.country)}
      </div>
      ${order.items
        .map(
          (item) => `
        <div class="checkout-item-row">
          <span>${escapeHtml(item.title)} (${escapeHtml(item.variant)}, Size ${escapeHtml(item.size)}) &times; ${item.quantity}</span>
          <strong>${formatMoney(item.unitPriceInr * item.quantity, orderCurrency)}</strong>
        </div>`
        )
        .join("")}
      ${
        order.discountInr > 0
          ? `<div class="total-row discount-row"><span>Coupon (${escapeHtml(order.promoCode || "PROMO")})</span><span>-${formatMoney(
              order.discountInr,
              orderCurrency
            )}</span></div>`
          : ""
      }
      <div class="total-row grand-total">
        <span>Total Paid (${escapeHtml(paymentLabels[order.paymentMethod] || order.paymentMethod)})</span>
        <span>${formatMoney(order.totalInr, orderCurrency)}</span>
      </div>
    `;
  }

  async function fetchAllOrders() {
    const localOrders = loadLocalOrders();
    try {
      const res = await fetch("/api/orders");
      if (!res.ok) return localOrders;
      const data = await res.json();
      const serverOrders = Array.isArray(data.orders) ? data.orders : [];
      const seen = new Set(serverOrders.map((o) => o.orderId));
      const merged = [...serverOrders, ...localOrders.filter((o) => !seen.has(o.orderId))];
      return merged;
    } catch {
      return localOrders;
    }
  }

  async function renderOrdersModal(filterOrderId = "") {
    trackFeedbackEl.textContent = "";
    ordersListEl.innerHTML = `<p style="color:var(--text-muted)">Loading orders...</p>`;
    const allOrders = await fetchAllOrders();

    let displayOrders = allOrders;
    if (filterOrderId) {
      const needle = filterOrderId.trim().toUpperCase();
      displayOrders = allOrders.filter((o) => o.orderId.toUpperCase() === needle);
      if (displayOrders.length === 0) {
        trackFeedbackEl.textContent = `No order found matching "${needle}".`;
      } else {
        trackFeedbackEl.textContent = `Showing order ${needle}.`;
      }
    }

    if (displayOrders.length === 0) {
      ordersListEl.innerHTML = `
        <div class="cart-empty" style="padding:2rem 0;">
          <p>No orders placed yet in this browser or store session.</p>
        </div>`;
      return;
    }

    ordersListEl.innerHTML = displayOrders
      .map((order) => {
        const dateStr = new Date(order.createdAt).toLocaleString();
        const cur = order.currency || currency;
        return `
          <div class="order-history-card">
            <div class="order-history-head">
              <div>
                <strong class="mono">${escapeHtml(order.orderId)}</strong>
                <div class="cart-item-meta">${escapeHtml(dateStr)} &middot; ${escapeHtml(order.customer.fullName)}</div>
              </div>
              <span class="status-chip">${escapeHtml(order.status)}</span>
            </div>
            ${
              order.trackingNumber
                ? `<div class="cart-item-meta" style="margin-bottom:0.55rem;">Tracking ID: <strong class="mono">${escapeHtml(
                    order.trackingNumber
                  )}</strong></div>`
                : ""
            }
            ${order.items
              .map(
                (it) => `
              <div class="checkout-item-row">
                <span>${escapeHtml(it.title)} &middot; ${escapeHtml(it.variant)} &middot; Size ${escapeHtml(it.size)} &times; ${it.quantity}</span>
                <strong>${formatMoney(it.unitPriceInr * it.quantity, cur)}</strong>
              </div>`
              )
              .join("")}
            <div class="total-row grand-total">
              <span>Order Total (${escapeHtml(order.shippingMethod.toUpperCase())})</span>
              <span>${formatMoney(order.totalInr, cur)}</span>
            </div>
          </div>`;
      })
      .join("");
  }

  // Event delegation on products
  productsContainer.addEventListener("click", (e) => {
    const thumbBtn = e.target.closest("[data-thumb-index]");
    if (thumbBtn) {
      const pid = thumbBtn.dataset.product;
      productState[pid].imageIndex = Number(thumbBtn.dataset.thumbIndex);
      renderProducts();
      return;
    }

    const lightboxEl = e.target.closest("[data-open-lightbox]");
    if (lightboxEl) {
      openLightbox(lightboxEl.dataset.openLightbox, lightboxEl.dataset.lightboxCaption);
      return;
    }

    const variantBtn = e.target.closest("[data-variant]");
    if (variantBtn) {
      const pid = variantBtn.dataset.product;
      productState[pid].variantId = variantBtn.dataset.variant;
      renderProducts();
      return;
    }

    const sizeBtn = e.target.closest("[data-size]");
    if (sizeBtn) {
      const pid = sizeBtn.dataset.product;
      productState[pid].size = sizeBtn.dataset.size;
      renderProducts();
      return;
    }

    const qtyBtn = e.target.closest("[data-qty-delta]");
    if (qtyBtn) {
      const pid = qtyBtn.dataset.product;
      const delta = Number(qtyBtn.dataset.qtyDelta);
      productState[pid].quantity = Math.max(1, Math.min(10, productState[pid].quantity + delta));
      renderProducts();
      return;
    }

    const addBtn = e.target.closest("[data-add-to-bag]");
    if (addBtn) {
      addProductToCart(addBtn.dataset.addToBag, false);
      return;
    }

    const orderNowBtn = e.target.closest("[data-order-now]");
    if (orderNowBtn) {
      addProductToCart(orderNowBtn.dataset.orderNow, true);
      return;
    }

    if (e.target.closest("[data-open-size-guide]")) {
      sizeModal.hidden = false;
    }
  });

  // Cart item interactions
  cartItemsEl.addEventListener("click", (e) => {
    if (e.target.closest("#empty-shop-btn")) {
      closeCartDrawer();
      return;
    }

    const deltaBtn = e.target.closest("[data-cart-delta]");
    if (deltaBtn) {
      const key = deltaBtn.dataset.cartKey;
      const delta = Number(deltaBtn.dataset.cartDelta);
      const item = cart.find((c) => c.key === key);
      if (!item) return;
      item.quantity += delta;
      if (item.quantity <= 0) {
        cart = cart.filter((c) => c.key !== key);
      }
      saveCart();
      renderCart();
      return;
    }

    const removeBtn = e.target.closest("[data-cart-remove]");
    if (removeBtn) {
      const key = removeBtn.dataset.cartRemove;
      cart = cart.filter((c) => c.key !== key);
      saveCart();
      renderCart();
    }
  });

  // Promo code inputs & coupon click delegation
  document.getElementById("apply-promo-btn").addEventListener("click", () => {
    applyPromoCode(promoInputEl.value);
  });

  if (document.getElementById("checkout-apply-promo-btn")) {
    document.getElementById("checkout-apply-promo-btn").addEventListener("click", () => {
      applyPromoCode(checkoutPromoInputEl.value);
    });
  }

  document.addEventListener("click", (e) => {
    const couponBtn = e.target.closest("[data-select-coupon]");
    if (couponBtn) {
      applyPromoCode(couponBtn.dataset.selectCoupon, { toggleIfSame: true });
    }
  });

  // Currency switcher
  document.querySelectorAll(".currency-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currency = btn.dataset.currency;
      try {
        localStorage.setItem(STORAGE_CURRENCY_KEY, currency);
      } catch {
        // Ignore
      }
      updateStaticPrices();
      renderCoupons();
      renderProducts();
      renderCart();
      if (!checkoutModal.hidden) renderCheckoutSummary();
    });
  });

  // Lookbook quick actions
  document.querySelectorAll("[data-jump-product]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(`product-${btn.dataset.jumpProduct}`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });

  document.querySelectorAll("[data-lightbox]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLightbox(btn.dataset.lightbox, btn.dataset.lightboxCaption);
    });
  });

  // Checkout interactions
  checkoutForm.addEventListener("change", (e) => {
    if (e.target.name === "shippingMethod") {
      renderCheckoutSummary();
    }
  });

  checkoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    checkoutErrorEl.hidden = true;

    const formData = new FormData(checkoutForm);
    const shippingMethod = formData.get("shippingMethod") === "express" ? "express" : "standard";
    const paymentMethod = String(formData.get("paymentMethod") || "upi");
    const totals = calculateTotals(shippingMethod);

    const payload = {
      currency,
      items: cart.map((item) => ({
        productId: item.productId,
        title: item.title,
        variant: item.variant,
        size: item.size,
        quantity: item.quantity,
        unitPriceInr: item.unitPriceInr,
      })),
      customer: {
        fullName: String(formData.get("fullName") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        address: String(formData.get("address") || "").trim(),
        city: String(formData.get("city") || "").trim(),
        state: String(formData.get("state") || "").trim(),
        postalCode: String(formData.get("postalCode") || "").trim(),
        country: String(formData.get("country") || "India").trim(),
      },
      shippingMethod,
      paymentMethod,
      promoCode: activePromo,
      subtotalInr: totals.subtotalInr,
      discountInr: totals.discountInr,
      shippingInr: totals.shippingInr,
      totalInr: totals.totalInr,
    };

    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = "Placing Order...";

    try {
      const confirmedOrder = await submitOrder(payload);
      cart = [];
      activePromo = "";
      promoInputEl.value = "";
      promoFeedbackEl.textContent = "";
      if (checkoutPromoInputEl) checkoutPromoInputEl.value = "";
      if (checkoutPromoFeedbackEl) checkoutPromoFeedbackEl.textContent = "";
      saveCart();
      renderCoupons();
      renderCart();

      checkoutForm.hidden = true;
      orderConfirmationView.hidden = false;
      renderReceipt(confirmedOrder);
      checkoutForm.reset();
    } catch (err) {
      checkoutErrorEl.textContent = err.message || "Could not complete order. Please check your details.";
      checkoutErrorEl.hidden = false;
    } finally {
      placeOrderBtn.disabled = false;
      placeOrderBtn.textContent = "Confirm & Place Order";
    }
  });

  // Track order form
  trackOrderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    renderOrdersModal(trackOrderInput.value);
  });

  // Modal & Drawer Triggers
  document.getElementById("open-bag-btn").addEventListener("click", openCartDrawer);
  document.getElementById("open-bag-footer").addEventListener("click", openCartDrawer);
  document.getElementById("close-bag-btn").addEventListener("click", closeCartDrawer);
  cartBackdrop.addEventListener("click", closeCartDrawer);

  document.getElementById("proceed-checkout-btn").addEventListener("click", openCheckoutModal);
  document.getElementById("close-checkout-btn").addEventListener("click", closeCheckoutModal);

  document.getElementById("continue-shopping-btn").addEventListener("click", closeCheckoutModal);
  document.getElementById("view-orders-after-confirm-btn").addEventListener("click", () => {
    closeCheckoutModal();
    ordersModal.hidden = false;
    renderOrdersModal();
  });

  ["open-orders-nav", "open-orders-mobile", "open-orders-footer"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () => {
      mobileNav.hidden = true;
      ordersModal.hidden = false;
      renderOrdersModal();
    });
  });
  document.getElementById("close-orders-btn").addEventListener("click", () => {
    ordersModal.hidden = true;
  });

  ["open-size-guide-nav", "open-size-guide-mobile", "open-size-guide-footer"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () => {
      mobileNav.hidden = true;
      sizeModal.hidden = false;
    });
  });
  document.getElementById("close-size-btn").addEventListener("click", () => {
    sizeModal.hidden = true;
  });

  document.getElementById("close-lightbox-btn").addEventListener("click", () => {
    lightboxModal.hidden = true;
  });

  // Backdrop clicks to close modals
  [checkoutModal, ordersModal, sizeModal, lightboxModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.hidden = true;
    });
  });

  // Mobile menu
  mobileMenuBtn.addEventListener("click", () => {
    const nextHidden = !mobileNav.hidden;
    mobileNav.hidden = nextHidden;
    mobileMenuBtn.setAttribute("aria-expanded", String(!nextHidden));
  });

  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.hidden = true;
    });
  });

  // Escape key handler
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });

  // Initial render
  updateStaticPrices();
  renderCoupons();
  renderProducts();
  renderCart();

  // Sync customer session UI & auto-open checkout if redirected from login
  (async function syncCustomerSession() {
    const { token, user } = getStoredCustomerAuth();
    updateCustomerUi(user);
    if (token && !token.startsWith("local-")) {
      try {
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
          updateCustomerUi(data.user);
        } else if (res.status === 401) {
          localStorage.removeItem(AUTH_USER_KEY);
          localStorage.removeItem(AUTH_TOKEN_KEY);
          updateCustomerUi(null);
        }
      } catch {
        // Keep stored state if offline
      }
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "1" && cart.length > 0) {
      openCheckoutModal();
    }
  })();
})();
