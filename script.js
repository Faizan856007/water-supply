/* =========================================================
   AquaPure Water Supply – script.js
   Pure JavaScript (no backend, no database).
   - Product catalogue, search / filter / sort
   - Cart (saved in localStorage)
   - Order form + Geolocation + WhatsApp order message
   - Reviews (saved in localStorage), enquiry form, UI effects
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     1. SETTINGS  (edit these to change business details)
     --------------------------------------------------------- */
  const CONFIG = {
    businessName: 'AquaPure Water Supply',
    whatsappNumber: '918800475359',          // country code + number, digits only
    displayPhone: '+91 88004 75359',
    cartKey: 'aquapure_cart_v1',
    customerKey: 'aquapure_customer_v1',
    reviewsKey: 'aquapure_reviews_v1',
    lastOrderKey: 'aquapure_lastorder_v1'
  };

  /* ---------------------------------------------------------
     2. PRODUCTS  (edit names / prices here)
     --------------------------------------------------------- */
  const PRODUCTS = [
    { id: 'bottle-250', name: '250ml Water Bottle', size: '250 ml', ml: 250, price: 10, unit: 'per bottle', category: 'bottle',
      image: 'images/bottle-250ml.svg', tag: 'Handy', desc: 'Pocket-size pack for kids, travel, meetings and small events.' },
    { id: 'bottle-500', name: '500ml Water Bottle', size: '500 ml', ml: 500, price: 15, unit: 'per bottle', category: 'bottle',
      image: 'images/bottle-500ml.svg', tag: 'Popular', desc: 'Everyday favourite for the office, gym, school bag and car.' },
    { id: 'bottle-1000', name: '1 Litre Water Bottle', size: '1 Litre', ml: 1000, price: 20, unit: 'per bottle', category: 'bottle',
      image: 'images/bottle-1l.svg', tag: 'Best Seller', desc: 'The perfect size for a day at work, travel and family tables.' },
    { id: 'bottle-2000', name: '2 Litre Water Bottle', size: '2 Litre', ml: 2000, price: 35, unit: 'per bottle', category: 'bottle',
      image: 'images/bottle-2l.svg', tag: 'Family Pack', desc: 'Large bottle for the whole family, guests and picnics.' },
    { id: 'can-5', name: '5 Litre Water Can', size: '5 Litre', ml: 5000, price: 60, unit: 'per can', category: 'can',
      image: 'images/can-5l.svg', tag: 'Value', desc: 'Sealed 5 litre can with easy-pour handle for small homes and shops.' },
    { id: 'jar-20', name: '20 Litre Water Jar', size: '20 Litre', ml: 20000, price: 80, unit: 'per jar', category: 'jar',
      image: 'images/jar-20l.svg', tag: 'Bulk', desc: 'Sealed 20 litre jar for homes, offices and dispensers. Doorstep delivery.' }
  ];

  const CATEGORY_LABELS = { bottle: 'Bottles', can: 'Water Cans', jar: 'Water Jars' };

  const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
    'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
    'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];

  /* SAMPLE reviews – replace with your real customer reviews */
  const DEFAULT_REVIEWS = [
    { name: 'Neha Verma', role: 'Home customer', rating: 5, text: 'Delivery is always on time and the 20 litre jar is sealed properly. Ordering on WhatsApp is so easy!' },
    { name: 'Rajesh Kumar', role: 'Shop owner', rating: 5, text: 'We order jars every week for our shop. Clean water, fair price and the delivery team is very polite.' },
    { name: 'Anita Singh', role: 'Family of five', rating: 4, text: 'Fresh taste and neatly packed bottles. Sharing my location helped the delivery boy find our house quickly.' },
    { name: 'Imran Qureshi', role: 'Event organiser', rating: 5, text: 'Ordered 100 bottles of 500 ml for a function. Everything arrived right on time. Highly recommended.' }
  ];

  /* ---------------------------------------------------------
     3. SMALL HELPERS
     --------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (n) => '₹' + Number(n).toLocaleString('en-IN');
  const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
  const clampQty = (q) => Math.min(99, Math.max(1, parseInt(q, 10) || 1));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const itemsTotal = (items) => items.reduce((sum, i) => sum + getProduct(i.id).price * i.qty, 0);
  const itemsCount = (items) => items.reduce((sum, i) => sum + i.qty, 0);

  /* Fancy WhatsApp font: converts A-Z a-z 0-9 to Unicode "Sans-Serif Bold".
     WhatsApp shows these as bold-looking text on every phone (no formatting codes needed). */
  function bold(text) {
    return Array.from(String(text)).map((ch) => {
      const c = ch.codePointAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(0x1D5D4 + (c - 65));
      if (c >= 97 && c <= 122) return String.fromCodePoint(0x1D5EE + (c - 97));
      if (c >= 48 && c <= 57) return String.fromCodePoint(0x1D7EC + (c - 48));
      return ch;
    }).join('');
  }
  const LINE = '━━━━━━━━━━━━━━━━━━';

  /* Delivery preferences shown in the order form and added to the WhatsApp message */
  const DELIVERY_SLOTS = {
    asap: { icon: '⚡', label: 'ASAP', note: 'Within 1 hour' },
    morning: { icon: '🌅', label: 'Morning', note: '7 AM – 10 AM' },
    afternoon: { icon: '☀️', label: 'Afternoon', note: '12 PM – 3 PM' },
    evening: { icon: '🌇', label: 'Evening', note: '5 PM – 8 PM' }
  };
  const PAYMENTS = {
    cod: { icon: '💵', label: 'Cash on Delivery' },
    upi: { icon: '📲', label: 'UPI on Delivery' }
  };
  function dayInfo(which) {
    const d = new Date();
    if (which === 'tomorrow') d.setDate(d.getDate() + 1);
    return { name: which === 'tomorrow' ? 'Tomorrow' : 'Today', date: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) };
  }
  const checkedVal = (name, fallback) => { const el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : fallback; };

  function storageGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function storageSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage may be blocked */ }
  }

  function normalizePhone(value) {
    let d = String(value).replace(/\D/g, '');
    if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d.slice(0, 10);
  }

  function hasBootstrap() {
    if (window.bootstrap) return true;
    alert('Some page components could not load. Please check your internet connection and refresh the page.');
    return false;
  }

  /* ---------------------------------------------------------
     4. TOASTS
     --------------------------------------------------------- */
  function showToast(message, opts = {}) {
    const box = $('#toastBox');
    if (!box || !window.bootstrap) { return; }
    const type = opts.type || 'primary';
    const icons = { primary: 'fa-circle-info', success: 'fa-circle-check', danger: 'fa-circle-exclamation', warning: 'fa-triangle-exclamation' };
    const el = document.createElement('div');
    el.className = 'toast align-items-center text-bg-' + type + ' border-0';
    el.setAttribute('role', 'alert');
    el.innerHTML =
      '<div class="d-flex"><div class="toast-body"><i class="fa-solid ' + (icons[type] || icons.primary) + ' me-2"></i>' + esc(message) +
      (opts.actionLabel ? ' <button type="button" class="btn btn-sm btn-light ms-2 py-0 px-2 rounded-pill toast-action">' + esc(opts.actionLabel) + '</button>' : '') +
      '</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>';
    box.appendChild(el);
    const toast = new bootstrap.Toast(el, { delay: opts.delay || 3200 });
    if (opts.actionLabel && opts.onAction) {
      $('.toast-action', el).addEventListener('click', () => { toast.hide(); opts.onAction(); });
    }
    el.addEventListener('hidden.bs.toast', () => el.remove());
    toast.show();
  }

  /* ---------------------------------------------------------
     5. CART  (localStorage)
     --------------------------------------------------------- */
  function sanitizeCart(list) {
    if (!Array.isArray(list)) return [];
    return list.filter((i) => i && getProduct(i.id)).map((i) => ({ id: i.id, qty: clampQty(i.qty) }));
  }
  let cart = sanitizeCart(storageGet(CONFIG.cartKey, []));

  function saveCart(bump) {
    storageSet(CONFIG.cartKey, cart);
    renderCart();
    if (bump) {
      $$('.cart-badge').forEach((b) => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    }
  }
  function addToCart(id, qty) {
    const found = cart.find((i) => i.id === id);
    if (found) found.qty = clampQty(found.qty + qty);
    else cart.push({ id, qty: clampQty(qty) });
    saveCart(true);
  }
  function setCartQty(id, qty) {
    if (qty < 1) { removeFromCart(id); return; }
    const found = cart.find((i) => i.id === id);
    if (found) { found.qty = clampQty(qty); saveCart(); }
  }
  function removeFromCart(id) {
    cart = cart.filter((i) => i.id !== id);
    saveCart();
  }
  function clearCart() {
    cart = [];
    saveCart();
  }

  function renderCart() {
    const count = itemsCount(cart);
    $$('.cart-badge').forEach((b) => { b.textContent = count; b.classList.toggle('d-none', count === 0); });
    const body = $('#cartBody');
    if (!body) return;
    $('#cartCountText').textContent = count;
    $('#cartTotal').textContent = money(itemsTotal(cart));
    $('#cartCheckoutBtn').disabled = count === 0;
    $('#cartClearBtn').disabled = count === 0;
    if (!cart.length) {
      body.innerHTML = '<div class="cart-empty"><i class="fa-solid fa-cart-shopping d-block"></i><h6 class="fw-bold">Your cart is empty</h6>' +
        '<p class="small mb-3">Add some fresh water to get started.</p><a href="products.html" class="btn btn-primary btn-sm">Browse Products</a></div>';
      return;
    }
    body.innerHTML = cart.map((i) => {
      const p = getProduct(i.id);
      return '<div class="cart-item"><img src="' + p.image + '" alt="' + esc(p.name) + '">' +
        '<div class="flex-grow-1"><h6>' + esc(p.name) + '</h6><div class="unit">' + money(p.price) + ' ' + p.unit + '</div>' +
        '<div class="d-flex align-items-center justify-content-between mt-2"><div class="mini-qty">' +
        '<button type="button" data-cart-action="dec" data-id="' + p.id + '" aria-label="Decrease quantity"><i class="fa-solid fa-minus"></i></button>' +
        '<span>' + i.qty + '</span>' +
        '<button type="button" data-cart-action="inc" data-id="' + p.id + '" aria-label="Increase quantity"><i class="fa-solid fa-plus"></i></button></div>' +
        '<span class="cart-line-total">' + money(p.price * i.qty) + '</span></div></div>' +
        '<button type="button" class="cart-remove" data-cart-action="remove" data-id="' + p.id + '" title="Remove" aria-label="Remove item"><i class="fa-solid fa-trash-can"></i></button></div>';
    }).join('');
  }

  function openCart() {
    const el = $('#cartCanvas');
    if (el && hasBootstrap()) bootstrap.Offcanvas.getOrCreateInstance(el).show();
  }

  /* ---------------------------------------------------------
     6. PRODUCT CARDS, SEARCH & FILTER
     --------------------------------------------------------- */
  function productCardHTML(p) {
    return '<div class="col-sm-6 col-lg-4 reveal"><article class="product-card" data-id="' + p.id + '">' +
      '<div class="product-img-wrap"><span class="product-tag">' + esc(p.tag) + '</span>' +
      '<img src="' + p.image + '" alt="' + esc(p.name) + '" loading="lazy" width="300" height="300"></div>' +
      '<div class="product-body"><h3 class="product-title">' + esc(p.name) + '</h3>' +
      '<p class="product-desc">' + esc(p.desc) + '</p>' +
      '<div class="d-flex justify-content-between align-items-center mb-3">' +
      '<span class="product-price">' + money(p.price) + ' <small>' + p.unit + '</small></span>' +
      '<span class="size-badge small">' + esc(p.size) + '</span></div>' +
      '<div class="qty-group" role="group" aria-label="Quantity">' +
      '<button type="button" data-action="dec" aria-label="Decrease quantity"><i class="fa-solid fa-minus"></i></button>' +
      '<input type="number" class="qty-input" value="1" min="1" max="99" inputmode="numeric" aria-label="Quantity">' +
      '<button type="button" data-action="inc" aria-label="Increase quantity"><i class="fa-solid fa-plus"></i></button></div>' +
      '<div class="card-actions">' +
      '<button type="button" class="btn btn-outline-primary" data-action="add"><i class="fa-solid fa-cart-plus me-1"></i>Add to Cart</button>' +
      '<button type="button" class="btn btn-primary" data-action="order"><i class="fa-brands fa-whatsapp me-1"></i>Order Now</button>' +
      '</div></div></article></div>';
  }

  function renderProductGrid(container, list) {
    container.innerHTML = list.map(productCardHTML).join('');
    observeReveal(container);
  }

  function initProductCards() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.product-card [data-action]');
      if (!btn) return;
      const card = btn.closest('.product-card');
      const id = card.dataset.id;
      const input = $('.qty-input', card);
      const action = btn.dataset.action;
      if (action === 'inc') { input.value = clampQty(input.value) + 1 > 99 ? 99 : clampQty(input.value) + 1; }
      else if (action === 'dec') { input.value = Math.max(1, clampQty(input.value) - 1); }
      else if (action === 'add') {
        const qty = clampQty(input.value);
        addToCart(id, qty);
        const original = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check me-1"></i>Added';
        btn.disabled = true;
        setTimeout(() => { btn.innerHTML = original; btn.disabled = false; }, 1100);
        showToast(qty + ' × ' + getProduct(id).name + ' added to cart', { type: 'success', actionLabel: 'View Cart', onAction: openCart });
      } else if (action === 'order') {
        openOrder('direct', [{ id, qty: clampQty(input.value) }]);
      }
    });
    document.addEventListener('change', (e) => {
      if (e.target.matches('.product-card .qty-input')) e.target.value = clampQty(e.target.value);
    });
  }

  function initProductsPage() {
    const grid = $('#productGrid');
    if (!grid) return;
    const params = new URLSearchParams(window.location.search);
    const state = {
      q: (params.get('q') || '').trim().toLowerCase(),
      cat: ['bottle', 'can', 'jar'].includes(params.get('cat')) ? params.get('cat') : 'all',
      sort: 'featured'
    };
    const search = $('#searchInput');
    const sortSel = $('#sortSelect');
    const chips = $$('.chip[data-filter]');
    if (search) search.value = params.get('q') || '';

    function apply() {
      let list = PRODUCTS.filter((p) => {
        const hay = (p.name + ' ' + p.size + ' ' + p.desc + ' ' + CATEGORY_LABELS[p.category] + ' ' + p.tag).toLowerCase();
        return (state.cat === 'all' || p.category === state.cat) && (!state.q || hay.includes(state.q));
      });
      if (state.sort === 'price-asc') list = list.slice().sort((a, b) => a.price - b.price);
      if (state.sort === 'price-desc') list = list.slice().sort((a, b) => b.price - a.price);
      if (state.sort === 'size-asc') list = list.slice().sort((a, b) => a.ml - b.ml);
      if (state.sort === 'size-desc') list = list.slice().sort((a, b) => b.ml - a.ml);
      chips.forEach((c) => c.classList.toggle('active', c.dataset.filter === state.cat));
      renderProductGrid(grid, list);
      $('#noResults').classList.toggle('d-none', list.length > 0);
      $('#resultCount').textContent = 'Showing ' + list.length + ' of ' + PRODUCTS.length + ' products';
    }

    chips.forEach((c) => c.addEventListener('click', () => { state.cat = c.dataset.filter; apply(); }));
    if (search) search.addEventListener('input', () => { state.q = search.value.trim().toLowerCase(); apply(); });
    if (sortSel) sortSel.addEventListener('change', () => { state.sort = sortSel.value; apply(); });
    const clearSearch = $('#clearSearch');
    if (clearSearch) clearSearch.addEventListener('click', () => { search.value = ''; state.q = ''; search.focus(); apply(); });
    const reset = $('#resetFilters');
    if (reset) reset.addEventListener('click', () => {
      state.q = ''; state.cat = 'all'; state.sort = 'featured';
      search.value = ''; sortSel.value = 'featured'; apply();
    });
    apply();
  }

  function initFeaturedProducts() {
    const grid = $('#featuredGrid');
    if (grid) renderProductGrid(grid, PRODUCTS);
  }

  /* ---------------------------------------------------------
     7. COMPONENTS INJECTED ON EVERY PAGE
        (cart drawer, order form modal, toasts, floating buttons)
     --------------------------------------------------------- */
  function injectComponents() {
    const stateOptions = STATES.map((s) => '<option value="' + s + '">' + s + '</option>').join('');
    const productOptions = PRODUCTS.map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' – ' + money(p.price) + '</option>').join('');
    const quickTiles = PRODUCTS.map((p) =>
      '<button type="button" class="q-tile" data-quick="' + p.id + '"><img src="' + p.image + '" alt=""><b>' + esc(p.size) + '</b><small>' + money(p.price) + '</small><span class="q-plus"><i class="fa-solid fa-plus"></i></span></button>'
    ).join('');
    const chip = (name, value, icon, title, sub, checked) =>
      '<label class="opt-chip"><input type="radio" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') + '><span><em class="emo3d">' + icon + '</em><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></label>';
    const dayChips = ['today', 'tomorrow'].map((k, i) => { const d = dayInfo(k); return chip('dDay', k, k === 'today' ? '📅' : '🗓️', d.name, d.date, i === 0); }).join('');
    const slotChips = Object.keys(DELIVERY_SLOTS).map((k, i) => { const s = DELIVERY_SLOTS[k]; return chip('dSlot', k, s.icon, s.label, s.note, i === 0); }).join('');
    const payChips = Object.keys(PAYMENTS).map((k, i) => chip('dPay', k, PAYMENTS[k].icon, PAYMENTS[k].label, '', i === 0)).join('');
    const waHello = 'https://wa.me/' + CONFIG.whatsappNumber + '?text=' + encodeURIComponent('Hello ' + CONFIG.businessName + ', I would like to order water.');

    const html =
      '<div class="toast-container position-fixed bottom-0 start-50 translate-middle-x p-3" id="toastBox"></div>' +

      /* ---- Cart drawer ---- */
      '<div class="offcanvas offcanvas-end offcanvas-cart" tabindex="-1" id="cartCanvas" aria-labelledby="cartTitle">' +
      '<div class="offcanvas-header"><h5 class="offcanvas-title fw-bold" id="cartTitle"><i class="fa-solid fa-cart-shopping me-2"></i>Your Cart ' +
      '<span class="badge bg-light text-primary ms-1" id="cartCountText">0</span></h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div>' +
      '<div class="offcanvas-body p-3" id="cartBody"></div>' +
      '<div class="cart-footer">' +
      '<div class="d-flex justify-content-between align-items-center mb-1"><span class="fw-semibold text-muted">Subtotal</span><span class="fw-bold fs-4 text-primary" id="cartTotal">₹0</span></div>' +
      '<div class="small text-muted mb-3"><i class="fa-solid fa-truck-fast text-primary me-1"></i>Delivery details are confirmed with you on WhatsApp.</div>' +
      '<div id="lastOrderStrip" class="last-order d-none"><div class="lo-text"><small>Last order sent</small><b id="loText"></b></div>' +
      '<button type="button" class="btn btn-sm btn-outline-danger" data-cancel-last><i class="fa-solid fa-ban me-1"></i>Cancel Order</button>' +
      '<button type="button" class="lo-close" data-dismiss-last aria-label="Hide"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<button type="button" class="btn btn-whatsapp w-100 mb-2" id="cartCheckoutBtn"><i class="fa-brands fa-whatsapp me-2"></i>Place Order on WhatsApp</button>' +
      '<div class="d-flex gap-2"><a href="products.html" class="btn btn-outline-primary btn-sm flex-fill">Continue Shopping</a>' +
      '<button type="button" class="btn btn-outline-danger btn-sm flex-fill" id="cartClearBtn"><i class="fa-solid fa-trash-can me-1"></i>Clear Cart</button></div>' +
      '</div></div>' +

      /* ---- Order modal ---- */
      '<div class="modal fade order-modal" id="orderModal" tabindex="-1" aria-labelledby="orderTitle" aria-hidden="true">' +
      '<div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable modal-fullscreen-lg-down"><div class="modal-content">' +
      '<div class="modal-header"><div><h5 class="modal-title fw-bold" id="orderTitle"><i class="fa-solid fa-droplet me-2"></i><span id="orderTitleText">Place Your Water Order</span></h5>' +
      '<div class="small opacity-75" id="orderSub">Fill in your details – your order opens in WhatsApp and you press Send.</div></div>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>' +
      '<div class="modal-body" id="orderBody">' +

      /* success panel */
      '<div id="orderSuccess" class="d-none">' +
      '<div class="order-steps" aria-label="Order progress">' +
      '<div class="o-step done"><span><i class="fa-solid fa-check"></i></span><small>Details</small></div><div class="o-line done"></div>' +
      '<div class="o-step active"><span><i class="fa-brands fa-whatsapp"></i></span><small>Send</small></div><div class="o-line"></div>' +
      '<div class="o-step"><span><i class="fa-solid fa-truck-fast"></i></span><small>Confirmed</small></div></div>' +
      '<div class="row g-4 align-items-start">' +
      '<div class="col-lg-6 order-2 order-lg-1">' +
      '<div class="ready-head"><div class="check"><i class="fa-solid fa-check"></i></div><div><h4>Your order message is ready!</h4>' +
      '<p>WhatsApp opens with the message shown here. <strong>Press the Send button</strong> inside WhatsApp to place your order.</p></div></div>' +
      '<div class="order-id-chip"><i class="fa-solid fa-hashtag"></i><span>Order ID</span><b id="orderIdText">-</b></div>' +
      '<div class="sum-card" id="sumCard"></div>' +
      '<a id="waOpenLink" href="#" target="_blank" rel="noopener" class="btn btn-whatsapp btn-lg w-100 btn-send-wa"><i class="fa-brands fa-whatsapp me-2"></i>Send on WhatsApp</a>' +
      '<div class="small text-muted text-center mt-2 mb-3">WhatsApp did not open? Tap the green button above.</div>' +
      '<div class="row g-2">' +
      '<div class="col-6"><button type="button" class="btn btn-outline-primary w-100 btn-sm" id="copyMsgBtn"><i class="fa-regular fa-copy me-2"></i>Copy Message</button></div>' +
      '<div class="col-6"><button type="button" class="btn btn-outline-secondary w-100 btn-sm" id="editOrderBtn"><i class="fa-solid fa-pen me-2"></i>Edit Order</button></div>' +
      '<div class="col-6"><button type="button" class="btn btn-outline-danger w-100 btn-sm" id="cancelSentBtn"><i class="fa-solid fa-ban me-2"></i>Cancel Order</button></div>' +
      '<div class="col-6"><button type="button" class="btn btn-primary w-100 btn-sm" id="doneOrderBtn"><i class="fa-solid fa-circle-check me-2"></i>Done</button></div>' +
      '</div></div>' +
      '<div class="col-lg-6 order-1 order-lg-2"><div class="wa-phone">' +
      '<div class="wa-bar"><img src="images/logo.svg" alt=""><div class="flex-grow-1"><b>AquaPure Water Supply</b><small>' + CONFIG.displayPhone + ' &middot; Business</small></div><i class="fa-solid fa-phone"></i></div>' +
      '<div class="wa-chat"><div class="wa-day">Today</div>' +
      '<div class="wa-bubble"><div class="wa-msg" id="msgPreview"></div><div class="wa-meta"><span id="msgTime"></span><i class="fa-solid fa-check-double"></i></div></div></div>' +
      '<div class="wa-input"><span>Press Send in WhatsApp</span><i class="fa-solid fa-paper-plane"></i></div>' +
      '</div></div>' +
      '</div></div>' +

      /* cancel panel */
      '<div id="cancelPanel" class="cancel-panel d-none">' +
      '<div class="cancel-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>' +
      '<h4 class="fw-bold">Cancel this order?</h4>' +
      '<p class="text-muted">A cancellation request opens in WhatsApp. <strong>Press Send there</strong> and we will cancel your order.</p>' +
      '<div class="order-id-chip mx-auto"><i class="fa-solid fa-hashtag"></i><span>Order ID</span><b id="cancelIdText">-</b></div>' +
      '<div class="sum-card text-start" id="cancelSum"></div>' +
      '<div class="text-start"><label class="form-label req" for="cancelReason">Reason for cancellation</label>' +
      '<select class="form-select mb-3" id="cancelReason"><option value="">Select a reason</option><option>Ordered by mistake</option><option>Want to change products / quantity</option>' +
      '<option>Wrong delivery address</option><option>Need delivery at another time</option><option>Found another option</option><option>Other reason</option></select>' +
      '<label class="form-label" for="cancelNote">Extra note (optional)</label><textarea class="form-control mb-3" id="cancelNote" rows="2" maxlength="200" placeholder="Anything you want to tell us"></textarea></div>' +
      '<div class="d-grid gap-2"><button type="button" class="btn btn-danger btn-lg" id="confirmCancelBtn"><i class="fa-brands fa-whatsapp me-2"></i>Yes, Send Cancellation on WhatsApp</button>' +
      '<button type="button" class="btn btn-light" id="keepOrderBtn"><i class="fa-solid fa-arrow-left me-2"></i>No, Keep My Order</button></div></div>' +

      /* cancelled panel */
      '<div id="cancelledPanel" class="cancel-panel d-none">' +
      '<div class="cancel-icon done"><i class="fa-solid fa-ban"></i></div>' +
      '<h4 class="fw-bold">Cancellation message ready</h4>' +
      '<p class="text-muted">Order <strong id="cancelledId"></strong> &ndash; press <strong>Send</strong> in WhatsApp to confirm the cancellation.</p>' +
      '<div class="wa-phone mb-3 text-start"><div class="wa-chat"><div class="wa-bubble"><div class="wa-msg" id="cancelMsgPreview"></div>' +
      '<div class="wa-meta"><span id="cancelMsgTime"></span><i class="fa-solid fa-check-double"></i></div></div></div></div>' +
      '<div class="d-grid gap-2"><a id="cancelOpenLink" href="#" target="_blank" rel="noopener" class="btn btn-whatsapp btn-lg"><i class="fa-brands fa-whatsapp me-2"></i>Send Cancellation on WhatsApp</a>' +
      '<div class="row g-2"><div class="col-6"><button type="button" class="btn btn-outline-primary w-100" id="newOrderBtn"><i class="fa-solid fa-plus me-2"></i>New Order</button></div>' +
      '<div class="col-6"><button type="button" class="btn btn-light w-100" data-bs-dismiss="modal">Close</button></div></div></div></div>' +

      /* form */
      '<form id="orderForm" novalidate autocomplete="on"><div class="row g-3">' +

      '<div class="col-lg-7">' +
      '<div class="form-section"><div class="form-section-title"><i class="fa-solid fa-user"></i>Customer Details</div><div class="row g-3">' +
      '<div class="col-12"><label class="form-label req" for="custName">Customer Name</label><input type="text" class="form-control" id="custName" name="name" autocomplete="name" placeholder="Enter your full name" required></div>' +
      '<div class="col-sm-6"><label class="form-label req" for="custPhone">Mobile Number</label><input type="tel" class="form-control" id="custPhone" name="tel" autocomplete="tel-national" inputmode="numeric" maxlength="14" placeholder="10-digit mobile number" required></div>' +
      '<div class="col-sm-6"><label class="form-label req" for="custWhatsapp">WhatsApp Number</label><input type="tel" class="form-control" id="custWhatsapp" name="whatsapp" inputmode="numeric" maxlength="14" placeholder="10-digit WhatsApp number" required></div>' +
      '<div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="sameAsPhone" checked><label class="form-check-label small" for="sameAsPhone">WhatsApp number is same as mobile number</label></div></div>' +
      '</div></div>' +

      '<div class="form-section"><div class="form-section-title"><i class="fa-solid fa-house"></i>Delivery Address</div><div class="row g-3">' +
      '<div class="col-sm-4"><label class="form-label req" for="houseNo">House Number</label><input type="text" class="form-control" id="houseNo" autocomplete="address-line2" placeholder="e.g. 24-B" required></div>' +
      '<div class="col-sm-8"><label class="form-label req" for="area">Area / Locality</label><input type="text" class="form-control" id="area" placeholder="Colony, society or locality" required></div>' +
      '<div class="col-12"><label class="form-label req" for="fullAddress">Full Address</label><textarea class="form-control" id="fullAddress" rows="2" autocomplete="street-address" placeholder="Street, landmark, floor, nearby shop..." required></textarea></div>' +
      '<div class="col-sm-4"><label class="form-label req" for="city">City</label><input type="text" class="form-control" id="city" autocomplete="address-level2" placeholder="City" required></div>' +
      '<div class="col-sm-5"><label class="form-label req" for="custState">State</label><select class="form-select" id="custState" autocomplete="address-level1" required><option value="">Select state</option>' + stateOptions + '</select></div>' +
      '<div class="col-sm-3"><label class="form-label req" for="pinCode">PIN Code</label><input type="text" class="form-control" id="pinCode" autocomplete="postal-code" inputmode="numeric" maxlength="6" placeholder="6 digits" required></div>' +
      '</div></div>' +

      '<div class="form-section mb-0"><div class="form-section-title"><i class="fa-solid fa-location-dot"></i>Customer Location <span class="badge text-bg-light ms-1 fw-semibold">Recommended</span></div>' +
      '<div class="loc-box"><div class="d-flex flex-wrap gap-2 mb-3">' +
      '<button type="button" class="btn btn-primary btn-sm" id="getLocBtn"><i class="fa-solid fa-crosshairs me-2"></i>Get My Current Location</button>' +
      '<a class="btn btn-outline-primary btn-sm disabled" id="openMapBtn" href="#" target="_blank" rel="noopener" aria-disabled="true"><i class="fa-solid fa-map-location-dot me-2"></i>View on Google Maps</a>' +
      '<button type="button" class="btn btn-outline-secondary btn-sm" id="clearLocBtn"><i class="fa-solid fa-xmark me-2"></i>Clear</button></div>' +
      '<label class="form-label" for="locLink">Customer Current Location</label>' +
      '<input type="text" class="form-control mb-2" id="locLink" placeholder="Tap the button above, or paste a Google Maps link / landmark manually">' +
      '<div class="row g-2"><div class="col-6"><label class="form-label small mb-1" for="latitude">Latitude</label><input type="text" class="form-control form-control-sm" id="latitude" readonly placeholder="Not captured"></div>' +
      '<div class="col-6"><label class="form-label small mb-1" for="longitude">Longitude</label><input type="text" class="form-control form-control-sm" id="longitude" readonly placeholder="Not captured"></div></div>' +
      '<div id="locStatus" class="small mt-2" role="status" aria-live="polite"></div>' +
      '<div class="small text-muted mt-2"><i class="fa-solid fa-circle-info me-1"></i>No GPS? No problem – just type your full address above.</div>' +
      '</div></div>' +
      '</div>' +

      '<div class="col-lg-5">' +
      '<div class="form-section"><div class="form-section-title"><i class="fa-solid fa-bottle-water"></i>Product Details</div>' +
      '<div class="quick-label">Tap a product to add it</div><div class="quick-tiles" id="quickTiles">' + quickTiles + '</div><div class="row g-3">' +
      '<div class="col-12"><label class="form-label" for="prodName">Product Name</label><select class="form-select" id="prodName"><option value="">Choose a product to add</option>' + productOptions + '</select></div>' +
      '<div class="col-6"><label class="form-label" for="prodSize">Product Size</label><input type="text" class="form-control" id="prodSize" readonly placeholder="Size"></div>' +
      '<div class="col-6"><label class="form-label" for="prodPrice">Product Price</label><input type="text" class="form-control" id="prodPrice" readonly placeholder="Price"></div>' +
      '<div class="col-6"><label class="form-label" for="prodQty">Quantity</label><input type="number" class="form-control" id="prodQty" value="1" inputmode="numeric"></div>' +
      '<div class="col-6 d-flex align-items-end"><button type="button" class="btn btn-primary w-100" id="addProdBtn"><i class="fa-solid fa-plus me-2"></i>Add to Order</button></div>' +
      '</div>' +
      '<hr class="my-3"><div class="fw-bold small text-uppercase text-muted mb-1" style="letter-spacing:1px">Items in this order</div>' +
      '<div id="orderItems"></div>' +
      '<div class="alert alert-danger py-2 small d-none mt-2 mb-0" id="itemsError"><i class="fa-solid fa-circle-exclamation me-1"></i>Please add at least one product to your order.</div>' +
      '<div class="total-bar"><span class="fw-semibold">Total Amount</span><input type="text" id="totalAmount" class="total-input amt" readonly value="₹0" aria-label="Total amount"></div>' +
      '</div>' +
      '<div class="form-section"><div class="form-section-title"><i class="fa-solid fa-truck-fast"></i>Delivery &amp; Payment</div>' +
      '<div class="pref-label">Delivery day</div><div class="opt-group">' + dayChips + '</div>' +
      '<div class="pref-label">Delivery time</div><div class="opt-group">' + slotChips + '</div>' +
      '<div class="pref-label">Payment method</div><div class="opt-group">' + payChips + '</div></div>' +
      '<div class="form-section"><div class="form-section-title"><i class="fa-solid fa-message"></i>Special Instructions</div>' +
      '<textarea class="form-control" id="instructions" rows="3" maxlength="300" placeholder="Preferred delivery time, floor / gate details, call before arriving..."></textarea></div>' +
      '<button type="submit" class="btn btn-whatsapp btn-lg w-100" id="submitOrderBtn"><i class="fa-brands fa-whatsapp me-2"></i>Order Now – Place Order on WhatsApp</button>' +
      '<button type="button" class="btn btn-outline-danger w-100 mt-2" id="cancelFormBtn"><i class="fa-solid fa-ban me-2"></i>Cancel Order</button>' +
      '<div class="small text-muted text-center mt-2"><i class="fa-solid fa-lock me-1"></i>Nothing is sent automatically. You review the message in WhatsApp and press Send.</div>' +
      '</div>' +

      '</div></form>' +
      '</div></div></div></div>' +

      /* ---- Floating buttons ---- */
      '<a href="' + waHello + '" target="_blank" rel="noopener" class="wa-float" aria-label="Chat on WhatsApp"><span class="wa-tip">Chat on WhatsApp</span><i class="fa-brands fa-whatsapp"></i></a>' +
      '<button type="button" class="to-top" id="toTopBtn" aria-label="Back to top"><i class="fa-solid fa-arrow-up"></i></button>';

    document.body.insertAdjacentHTML('beforeend', html);
  }

  /* ---------------------------------------------------------
     8. ORDER FLOW
     --------------------------------------------------------- */
  const order = { source: 'cart', items: [] };
  const geo = { lat: null, lng: null };

  const FIELD_RULES = [
    { id: 'custName', test: (v) => v.trim().length >= 2, msg: 'Please enter your full name.' },
    { id: 'custPhone', test: (v) => /^[6-9]\d{9}$/.test(v), msg: 'Enter a valid 10-digit mobile number.' },
    { id: 'custWhatsapp', test: (v) => /^[6-9]\d{9}$/.test(v), msg: 'Enter a valid 10-digit WhatsApp number.' },
    { id: 'houseNo', test: (v) => v.trim().length >= 1, msg: 'Please enter your house number.' },
    { id: 'area', test: (v) => v.trim().length >= 2, msg: 'Please enter your area / locality.' },
    { id: 'fullAddress', test: (v) => v.trim().length >= 8, msg: 'Please enter your full delivery address.' },
    { id: 'city', test: (v) => v.trim().length >= 2, msg: 'Please enter your city.' },
    { id: 'custState', test: (v) => v !== '', msg: 'Please select your state.' },
    { id: 'pinCode', test: (v) => /^[1-9]\d{5}$/.test(v), msg: 'Enter a valid 6-digit PIN code.' }
  ];

  function setFieldState(el, ok, msg) {
    el.classList.toggle('is-invalid', !ok);
    el.classList.toggle('is-valid', ok);
    let fb = el.nextElementSibling;
    if (!fb || !fb.classList.contains('invalid-feedback')) {
      fb = document.createElement('div');
      fb.className = 'invalid-feedback';
      el.insertAdjacentElement('afterend', fb);
    }
    if (!ok) fb.textContent = msg;
  }
  function validateField(rule) {
    const el = $('#' + rule.id);
    const ok = rule.test(el.value);
    setFieldState(el, ok, rule.msg);
    return ok;
  }

  function validateOrder() {
    let firstBad = null;
    FIELD_RULES.forEach((rule) => {
      if (!validateField(rule) && !firstBad) firstBad = $('#' + rule.id);
    });
    const noItems = order.items.length === 0;
    $('#itemsError').classList.toggle('d-none', !noItems);
    if (noItems && !firstBad) firstBad = $('#prodName');
    if (firstBad) {
      firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => firstBad.focus({ preventScroll: true }), 300);
      showToast(noItems && !$('.is-invalid') ? 'Please add a product to your order.' : 'Please fix the highlighted fields.', { type: 'danger' });
      return false;
    }
    return true;
  }

  function openOrder(source, items) {
    if (!hasBootstrap()) return;
    if (source === 'cart' && cart.length === 0) {
      showToast('Your cart is empty – you can add products inside the form.', { type: 'primary' });
    }
    order.source = source;
    order.items = (source === 'cart' ? cart : (items || [])).map((i) => ({ id: i.id, qty: i.qty }));
    showOrderForm();
    restoreCustomer();
    renderOrder();
    showOrderModal();
  }

  function showOrderModal() {
    const modal = bootstrap.Modal.getOrCreateInstance($('#orderModal'));
    const canvasEl = $('#cartCanvas');
    if (canvasEl.classList.contains('show')) {
      canvasEl.addEventListener('hidden.bs.offcanvas', () => modal.show(), { once: true });
      bootstrap.Offcanvas.getOrCreateInstance(canvasEl).hide();
    } else {
      modal.show();
    }
  }

  function showOrderForm() { showPanel('form'); }

  function commitOrderChange() {
    if (order.source === 'cart') { cart = order.items.map((i) => ({ id: i.id, qty: i.qty })); saveCart(); }
    renderOrder();
  }

  function renderOrder() {
    const box = $('#orderItems');
    if (!order.items.length) {
      box.innerHTML = '<div class="text-center text-muted small py-3"><i class="fa-solid fa-cart-arrow-down fs-3 d-block mb-2" style="color:#b9d4f5"></i>No products yet. Choose a product above and tap <strong>Add to Order</strong>.</div>';
    } else {
      box.innerHTML = order.items.map((i) => {
        const p = getProduct(i.id);
        return '<div class="order-line"><img src="' + p.image + '" alt="">' +
          '<div class="flex-grow-1"><div class="name">' + esc(p.name) + '</div><div class="meta">' + esc(p.size) + ' · ' + money(p.price) + ' ' + p.unit + '</div>' +
          '<div class="mini-qty mt-1"><button type="button" data-order-action="dec" data-id="' + p.id + '" aria-label="Decrease"><i class="fa-solid fa-minus"></i></button>' +
          '<span>' + i.qty + '</span>' +
          '<button type="button" data-order-action="inc" data-id="' + p.id + '" aria-label="Increase"><i class="fa-solid fa-plus"></i></button></div></div>' +
          '<div class="text-end"><div class="cart-line-total">' + money(p.price * i.qty) + '</div>' +
          '<button type="button" class="cart-remove" data-order-action="remove" data-id="' + p.id + '" aria-label="Remove item"><i class="fa-solid fa-trash-can"></i></button></div></div>';
      }).join('');
    }
    $('#totalAmount').value = money(itemsTotal(order.items));
    if (order.items.length) $('#itemsError').classList.add('d-none');
  }

  function updateProductPicker() {
    const p = getProduct($('#prodName').value);
    $('#prodSize').value = p ? p.size : '';
    $('#prodPrice').value = p ? money(p.price) + ' ' + p.unit : '';
  }

  /* ---- customer details saved on this device for next time ---- */
  function restoreCustomer() {
    const saved = storageGet(CONFIG.customerKey, null);
    if (!saved) return;
    const map = { custName: 'name', custPhone: 'phone', custWhatsapp: 'whatsapp', houseNo: 'house', fullAddress: 'address', area: 'area', city: 'city', custState: 'state', pinCode: 'pin' };
    Object.keys(map).forEach((id) => {
      const el = $('#' + id);
      if (el && !el.value && saved[map[id]]) el.value = saved[map[id]];
    });
    const same = $('#sameAsPhone');
    if (saved.phone && saved.whatsapp && saved.phone !== saved.whatsapp) same.checked = false;
    syncWhatsapp();
  }
  function saveCustomer(d) {
    storageSet(CONFIG.customerKey, { name: d.name, phone: d.phone, whatsapp: d.whatsapp, house: d.house, address: d.address, area: d.area, city: d.city, state: d.state, pin: d.pin });
  }
  function syncWhatsapp() {
    const same = $('#sameAsPhone').checked;
    const wa = $('#custWhatsapp');
    wa.readOnly = same;
    if (same) wa.value = $('#custPhone').value;
  }

  function collectOrderData() {
    const v = (id) => ($('#' + id).value || '').trim();
    return {
      name: v('custName'), phone: v('custPhone'), whatsapp: v('custWhatsapp'), house: v('houseNo'), address: v('fullAddress'),
      area: v('area'), city: v('city'), state: v('custState'), pin: v('pinCode'),
      locLink: v('locLink'), lat: v('latitude'), lng: v('longitude'), notes: v('instructions'),
      day: checkedVal('dDay', 'today'), slot: checkedVal('dSlot', 'asap'), pay: checkedVal('dPay', 'cod')
    };
  }

  /* ---- WhatsApp message ---- */
  function buildOrderMessage(d, items, total, id) {
    const day = dayInfo(d.day), slot = DELIVERY_SLOTS[d.slot] || DELIVERY_SLOTS.asap, pay = PAYMENTS[d.pay] || PAYMENTS.cod;
    const L = [];
    L.push('💧🛒 ' + bold('NEW WATER ORDER') + ' 🛒💧');
    L.push(LINE);
    if (id) L.push('🆔 ' + bold('Order ID') + ': ' + id);
    L.push('📅 ' + bold('Delivery Day') + ': ' + day.name + ' (' + day.date + ')');
    L.push('⏰ ' + bold('Delivery Time') + ': ' + slot.label + ' – ' + slot.note);
    L.push(pay.icon + ' ' + bold('Payment') + ': ' + pay.label);
    L.push('');
    L.push('👤 ' + bold('CUSTOMER DETAILS'));
    L.push(LINE);
    L.push('🙋 ' + bold('Name') + ': ' + d.name);
    L.push('📞 ' + bold('Phone') + ': +91 ' + d.phone);
    L.push('🟢 ' + bold('WhatsApp') + ': +91 ' + d.whatsapp);
    L.push('');
    L.push('🏠 ' + bold('DELIVERY ADDRESS'));
    L.push(LINE);
    L.push('📍 ' + bold('Address') + ': ' + d.address);
    L.push('🚪 ' + bold('House No') + ': ' + d.house);
    L.push('🏘️ ' + bold('Area') + ': ' + d.area);
    L.push('🏙️ ' + bold('City') + ': ' + d.city);
    L.push('🗺️ ' + bold('State') + ': ' + d.state);
    L.push('📮 ' + bold('PIN Code') + ': ' + d.pin);
    L.push('🧭 ' + bold('Location') + ': ' + (d.locLink || 'Not shared'));
    L.push('🌐 ' + bold('Latitude') + ': ' + (d.lat || 'Not shared'));
    L.push('🌐 ' + bold('Longitude') + ': ' + (d.lng || 'Not shared'));
    L.push('');
    L.push('🧾 ' + bold('ORDER SUMMARY'));
    L.push(LINE);
    items.forEach((it) => {
      const p = getProduct(it.id);
      L.push('🥤 ' + bold(p.name) + ' (' + p.size + ')');
      L.push('     ₹' + p.price + ' × ' + it.qty + ' = ₹' + (p.price * it.qty));
    });
    L.push(LINE);
    L.push('💰 ' + bold('TOTAL AMOUNT') + ': ₹' + total.toLocaleString('en-IN'));
    L.push('📝 ' + bold('Instructions') + ': ' + (d.notes || 'None'));
    L.push('');
    L.push('🙏 ' + bold('Thank you for ordering with AquaPure!') + ' 💦');
    return L.join('\n');
  }

  function whatsappUrl(message) {
    return 'https://wa.me/' + CONFIG.whatsappNumber + '?text=' + encodeURIComponent(message);
  }

  /* ---- order id, preview and panels ---- */
  const PANELS = { form: '#orderForm', success: '#orderSuccess', cancel: '#cancelPanel', cancelled: '#cancelledPanel' };
  const PANEL_TEXT = {
    form: ['Place Your Water Order', 'Fill in your details – your order opens in WhatsApp and you press Send.'],
    success: ['Send Your Order', 'Last step – press Send inside WhatsApp.'],
    cancel: ['Cancel Order', 'Tell us why, then send the cancellation on WhatsApp.'],
    cancelled: ['Cancellation Request', 'Press Send in WhatsApp to confirm.']
  };

  function showPanel(name) {
    Object.keys(PANELS).forEach((k) => $(PANELS[k]).classList.toggle('d-none', k !== name));
    $('#orderTitleText').textContent = PANEL_TEXT[name][0];
    $('#orderSub').textContent = PANEL_TEXT[name][1];
    $('#orderBody').scrollTop = 0;
  }

  function genOrderId() {
    const n = new Date();
    const p = (x) => String(x).padStart(2, '0');
    return 'AP' + String(n.getFullYear()).slice(2) + p(n.getMonth() + 1) + p(n.getDate()) + '-' + Math.floor(1000 + Math.random() * 9000);
  }

  /* Emoji in the preview get a glossy "3D" look; on the real WhatsApp they show as your phone's own emoji. */
  const emo = (html) => html.replace(/(\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu, '<span class="emo3d">$1</span>');

  function formatPreview(msg) {
    return msg.split('\n').map((line, idx) => {
      if (idx === 0) return '<div class="wa-line wa-title">' + emo(esc(line)) + '</div>';
      if (line === '') return '<div class="wa-gap"></div>';
      if (/^━+$/.test(line)) return '<div class="wa-rule"></div>';
      const m = line.match(/^(\S+)\s([^:]{2,60}):\s?(.*)$/u);
      if (m) {
        const val = /^https?:\/\//.test(m[3]) ? '<span class="wa-link">' + esc(m[3]) + '</span>' : esc(m[3]);
        return '<div class="wa-line">' + emo(esc(m[1])) + ' <span class="wa-lbl">' + esc(m[2]) + ':</span> ' + val + '</div>';
      }
      if (/^\S+\s[^a-z]*$/.test(line) && /[\u{1D5D4}-\u{1D7FF}]/u.test(line)) return '<div class="wa-line wa-sec">' + emo(esc(line)) + '</div>';
      return '<div class="wa-line' + (/^\s/.test(line) ? ' wa-indent' : '') + '">' + emo(esc(line.trim())) + '</div>';
    }).join('');
  }

  function sumHTML(rec) {
    return rec.items.map((i) => '<div class="sum-row"><span>' + i.qty + ' × ' + esc(i.name) + '</span><b>' + money(i.amount) + '</b></div>').join('') +
      '<div class="sum-row total"><span>Total Amount</span><b>' + money(rec.total) + '</b></div>' +
      (rec.place ? '<div class="sum-place"><i class="fa-solid fa-location-dot"></i><span>' + esc(rec.place) + '</span></div>' : '');
  }

  const nowTime = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  function openWhatsApp(url) {
    const win = window.open(url, '_blank');
    if (win) { try { win.opener = null; } catch (err) { /* ignore */ } return true; }
    showToast('Pop-up blocked – tap the green WhatsApp button.', { type: 'warning', delay: 5000 });
    return false;
  }

  function fillSuccess() {
    const rec = order.current;
    $('#orderIdText').textContent = rec.id;
    $('#sumCard').innerHTML = sumHTML(rec);
    $('#msgPreview').innerHTML = formatPreview(order.message);
    $('#msgTime').textContent = nowTime();
    $('#waOpenLink').href = order.url;
    $('#doneOrderBtn').innerHTML = '<i class="fa-solid fa-circle-check me-2"></i>' + (order.source === 'cart' ? 'Done – Clear Cart' : 'Done');
  }

  function submitOrder(e) {
    e.preventDefault();
    if (!validateOrder()) return;
    const data = collectOrderData();
    const total = itemsTotal(order.items);
    const id = genOrderId();
    const message = buildOrderMessage(data, order.items, total, id);
    const url = whatsappUrl(message);
    saveCustomer(data);

    const record = {
      id, name: data.name, phone: data.phone, total, time: Date.now(), status: 'sent',
      place: [data.house, data.area, data.city].filter(Boolean).join(', ') + ' - ' + data.pin,
      items: order.items.map((i) => ({ name: getProduct(i.id).name, qty: i.qty, amount: getProduct(i.id).price * i.qty }))
    };
    order.current = record; order.message = message; order.url = url;
    storageSet(CONFIG.lastOrderKey, record);
    renderLastOrder();

    openWhatsApp(url);
    fillSuccess();
    showPanel('success');
  }

  /* ---- cancel order ---- */
  function renderLastOrder() {
    const strip = $('#lastOrderStrip');
    if (!strip) return;
    const rec = storageGet(CONFIG.lastOrderKey, null);
    const show = !!(rec && rec.status === 'sent');
    strip.classList.toggle('d-none', !show);
    if (show) $('#loText').textContent = rec.id + ' · ' + money(rec.total);
  }

  function openCancelPanel(rec, from) {
    order.cancelling = rec;
    order.cancelFrom = from;
    $('#cancelIdText').textContent = rec.id;
    $('#cancelSum').innerHTML = sumHTML(rec);
    $('#cancelReason').value = '';
    $('#cancelReason').classList.remove('is-invalid');
    $('#cancelNote').value = '';
    showPanel('cancel');
  }

  function sendCancellation() {
    const rec = order.cancelling;
    if (!rec) return;
    const reasonEl = $('#cancelReason');
    if (!reasonEl.value) {
      reasonEl.classList.add('is-invalid');
      reasonEl.focus();
      showToast('Please select a reason for cancellation.', { type: 'danger' });
      return;
    }
    const note = $('#cancelNote').value.trim();
    const msg = [
      '⚠️❌ ' + bold('ORDER CANCELLATION REQUEST') + ' ❌⚠️',
      LINE,
      '🆔 ' + bold('Order ID') + ': ' + rec.id,
      '🙋 ' + bold('Name') + ': ' + rec.name,
      '📞 ' + bold('Phone') + ': +91 ' + rec.phone,
      '💰 ' + bold('Order Total') + ': ₹' + Number(rec.total).toLocaleString('en-IN'),
      '❓ ' + bold('Reason') + ': ' + reasonEl.value,
      '📝 ' + bold('Note') + ': ' + (note || 'None'),
      LINE,
      '🙏 ' + bold('Please cancel this order.')
    ].join('\n');
    const url = whatsappUrl(msg);
    openWhatsApp(url);
    rec.status = 'cancelled';
    storageSet(CONFIG.lastOrderKey, rec);
    renderLastOrder();
    $('#cancelledId').textContent = rec.id;
    $('#cancelMsgPreview').innerHTML = formatPreview(msg);
    $('#cancelMsgTime').textContent = nowTime();
    $('#cancelOpenLink').href = url;
    showPanel('cancelled');
  }

  function initCancelFlow() {
    if (!$('#cancelPanel')) return;
    // before sending: just discard the order form
    $('#cancelFormBtn').addEventListener('click', () => {
      if (!window.confirm('Cancel this order? Nothing has been sent to WhatsApp yet.')) return;
      if (order.source === 'direct') order.items = [];
      bootstrap.Modal.getOrCreateInstance($('#orderModal')).hide();
      showToast('Order cancelled. Nothing was sent.' + (order.source === 'cart' && cart.length ? ' Your cart items are still saved.' : ''), { type: 'warning', delay: 3500 });
    });
    // after sending: send a cancellation request on WhatsApp
    $('#cancelSentBtn').addEventListener('click', () => { if (order.current) openCancelPanel(order.current, 'success'); });
    $('#confirmCancelBtn').addEventListener('click', sendCancellation);
    $('#cancelReason').addEventListener('change', (e) => e.target.classList.remove('is-invalid'));
    $('#keepOrderBtn').addEventListener('click', () => {
      if (order.cancelFrom === 'success') showPanel('success');
      else bootstrap.Modal.getOrCreateInstance($('#orderModal')).hide();
    });
    $('#newOrderBtn').addEventListener('click', () => {
      order.source = 'cart';
      order.items = cart.map((i) => ({ id: i.id, qty: i.qty }));
      renderOrder();
      showPanel('form');
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-cancel-last]')) {
        const rec = storageGet(CONFIG.lastOrderKey, null);
        if (!rec || rec.status !== 'sent') { showToast('No active order to cancel.', { type: 'primary' }); renderLastOrder(); return; }
        openCancelPanel(rec, 'strip');
        showOrderModal();
      } else if (e.target.closest('[data-dismiss-last]')) {
        const rec = storageGet(CONFIG.lastOrderKey, null);
        if (rec) { rec.status = 'closed'; storageSet(CONFIG.lastOrderKey, rec); }
        renderLastOrder();
      }
    });
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /* ---- Geolocation ---- */
  const mapsLink = (lat, lng) => 'https://www.google.com/maps?q=' + lat + ',' + lng;

  function setLocStatus(type, html) {
    const box = $('#locStatus');
    if (!type) { box.className = 'small mt-2'; box.innerHTML = ''; return; }
    box.className = 'alert alert-' + type + ' py-2 px-3 small mt-2 mb-0';
    box.innerHTML = html;
  }
  function setMapButton(enabled, href) {
    const a = $('#openMapBtn');
    a.classList.toggle('disabled', !enabled);
    a.setAttribute('aria-disabled', enabled ? 'false' : 'true');
    a.href = enabled ? href : '#';
  }
  function clearLocation(silent) {
    geo.lat = geo.lng = null;
    $('#locLink').value = '';
    $('#latitude').value = '';
    $('#longitude').value = '';
    setMapButton(false);
    if (!silent) setLocStatus(null);
  }

  function getMyLocation() {
    const btn = $('#getLocBtn');
    if (!('geolocation' in navigator)) {
      setLocStatus('danger', '<i class="fa-solid fa-circle-exclamation me-1"></i>Your browser does not support location access. Please type your full address manually.');
      return;
    }
    if (window.isSecureContext === false) {
      setLocStatus('warning', '<i class="fa-solid fa-triangle-exclamation me-1"></i>Location only works on a secure page (<b>https://</b> or <b>localhost</b>). Please open the website over https, or enter your address manually.');
      return;
    }
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Getting location...';
    setLocStatus('info', '<i class="fa-solid fa-spinner fa-spin me-1"></i>Fetching your location. If your browser asks, please tap <b>Allow</b>.');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        geo.lat = lat; geo.lng = lng;
        const link = mapsLink(lat, lng);
        $('#locLink').value = link;
        $('#latitude').value = lat;
        $('#longitude').value = lng;
        setMapButton(true, link);
        setLocStatus('success', '<i class="fa-solid fa-circle-check me-1"></i>Location captured' +
          (pos.coords.accuracy ? ' (accuracy about ' + Math.round(pos.coords.accuracy) + ' m)' : '') + '. The Google Maps link will be added to your WhatsApp order.');
        btn.disabled = false; btn.innerHTML = original;
      },
      (err) => {
        let msg;
        switch (err.code) {
          case 1: // PERMISSION_DENIED
            msg = '<b>Location permission denied.</b> Please allow location access: tap the lock / site-settings icon next to the web address, set <b>Location</b> to <b>Allow</b>, then press the button again. Or simply type your address manually.';
            break;
          case 2: // POSITION_UNAVAILABLE
            msg = '<b>Location unavailable.</b> Please turn on GPS / internet and try again, or enter your address manually.';
            break;
          case 3: // TIMEOUT
            msg = '<b>Location request timed out.</b> Please try again, or enter your address manually.';
            break;
          default:
            msg = '<b>Could not get your location.</b> Please enter your address manually.';
        }
        setLocStatus('danger', '<i class="fa-solid fa-circle-exclamation me-1"></i>' + msg);
        btn.disabled = false; btn.innerHTML = original;
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  function initOrderForm() {
    const form = $('#orderForm');
    if (!form) return;

    form.addEventListener('submit', submitOrder);

    $('#custPhone').addEventListener('input', (e) => { e.target.value = normalizePhone(e.target.value); syncWhatsapp(); });
    $('#custWhatsapp').addEventListener('input', (e) => { e.target.value = normalizePhone(e.target.value); });
    $('#pinCode').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
    $('#sameAsPhone').addEventListener('change', syncWhatsapp);

    // live re-validation after a field has been checked once
    FIELD_RULES.forEach((rule) => {
      const el = $('#' + rule.id);
      ['input', 'change'].forEach((evt) => el.addEventListener(evt, () => {
        if (el.classList.contains('is-invalid') || el.classList.contains('is-valid')) validateField(rule);
      }));
    });
    $('#custPhone').addEventListener('input', () => {
      const wa = $('#custWhatsapp');
      if (wa.classList.contains('is-invalid') || wa.classList.contains('is-valid')) validateField(FIELD_RULES[2]);
    });

    // product picker
    $('#prodName').addEventListener('change', updateProductPicker);
    $('#prodQty').addEventListener('change', (e) => { e.target.value = clampQty(e.target.value); });
    $('#addProdBtn').addEventListener('click', () => {
      const id = $('#prodName').value;
      if (!id) { showToast('Please choose a product first.', { type: 'danger' }); $('#prodName').focus(); return; }
      const qty = clampQty($('#prodQty').value);
      const found = order.items.find((i) => i.id === id);
      if (found) found.qty = clampQty(found.qty + qty); else order.items.push({ id, qty });
      commitOrderChange();
      $('#prodName').value = ''; $('#prodQty').value = 1; updateProductPicker();
      showToast('Added to your order.', { type: 'success', delay: 1500 });
    });
    $('#quickTiles').addEventListener('click', (e) => {
      const t = e.target.closest('[data-quick]');
      if (!t) return;
      const found = order.items.find((i) => i.id === t.dataset.quick);
      if (found) found.qty = clampQty(found.qty + 1); else order.items.push({ id: t.dataset.quick, qty: 1 });
      t.classList.add('pulse'); setTimeout(() => t.classList.remove('pulse'), 350);
      commitOrderChange();
    });
    $('#orderItems').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-order-action]');
      if (!btn) return;
      const item = order.items.find((i) => i.id === btn.dataset.id);
      if (!item) return;
      const act = btn.dataset.orderAction;
      if (act === 'inc') item.qty = clampQty(item.qty + 1);
      if (act === 'dec') item.qty -= 1;
      if (act === 'remove' || item.qty < 1) order.items = order.items.filter((i) => i.id !== item.id);
      commitOrderChange();
    });

    // location
    $('#getLocBtn').addEventListener('click', getMyLocation);
    $('#clearLocBtn').addEventListener('click', () => { clearLocation(); showToast('Location cleared.', { type: 'primary', delay: 1500 }); });
    $('#openMapBtn').addEventListener('click', (e) => { if ($('#openMapBtn').classList.contains('disabled')) e.preventDefault(); });
    $('#locLink').addEventListener('input', () => {
      // if the person edits the link by hand, GPS values no longer match
      if (geo.lat && $('#locLink').value.trim() !== mapsLink(geo.lat, geo.lng)) {
        geo.lat = geo.lng = null;
        $('#latitude').value = ''; $('#longitude').value = '';
        setMapButton(false);
        setLocStatus('info', '<i class="fa-solid fa-pen me-1"></i>Using your manually entered location text.');
      }
    });

    // success panel buttons
    $('#copyMsgBtn').addEventListener('click', async () => {
      const ok = await copyText(order.message || '');
      showToast(ok ? 'Order message copied.' : 'Could not copy – please select the text manually.', { type: ok ? 'success' : 'danger', delay: 1800 });
    });
    $('#editOrderBtn').addEventListener('click', showOrderForm);
    $('#doneOrderBtn').addEventListener('click', () => {
      if (order.source === 'cart') clearCart();
      bootstrap.Modal.getOrCreateInstance($('#orderModal')).hide();
      showToast('Thank you! Don’t forget to press Send in WhatsApp.', { type: 'success', delay: 4000 });
    });
  }

  /* ---------------------------------------------------------
     9. GLOBAL CLICK HANDLERS (cart drawer + buttons with data attributes)
     --------------------------------------------------------- */
  function initGlobalEvents() {
    document.addEventListener('click', (e) => {
      const openOrderBtn = e.target.closest('[data-open-order]');
      if (openOrderBtn) { e.preventDefault(); openOrder('cart'); return; }
      const openCartBtn = e.target.closest('[data-open-cart]');
      if (openCartBtn) { e.preventDefault(); openCart(); return; }

      const cartBtn = e.target.closest('[data-cart-action]');
      if (cartBtn) {
        const item = cart.find((i) => i.id === cartBtn.dataset.id);
        if (!item) return;
        const act = cartBtn.dataset.cartAction;
        if (act === 'inc') setCartQty(item.id, item.qty + 1);
        else if (act === 'dec') setCartQty(item.id, item.qty - 1);
        else if (act === 'remove') { removeFromCart(item.id); showToast('Item removed from cart.', { type: 'primary', delay: 1500 }); }
      }
    });

    const checkout = $('#cartCheckoutBtn');
    if (checkout) checkout.addEventListener('click', () => {
      if (!cart.length) { showToast('Your cart is empty.', { type: 'danger' }); return; }
      openOrder('cart');
    });
    const clearBtn = $('#cartClearBtn');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (cart.length && window.confirm('Remove all items from your cart?')) { clearCart(); showToast('Cart cleared.', { type: 'primary', delay: 1500 }); }
    });
  }

  /* ---------------------------------------------------------
     10. REVIEWS
     --------------------------------------------------------- */
  function starsHTML(n) {
    let s = '';
    for (let i = 1; i <= 5; i++) s += '<i class="fa-solid fa-star' + (i <= n ? '' : ' off') + '"></i>';
    return '<span class="stars" aria-label="' + n + ' out of 5 stars">' + s + '</span>';
  }

  function renderReviews() {
    const box = $('#reviewsList');
    if (!box) return;
    const userReviews = storageGet(CONFIG.reviewsKey, []);
    const all = (Array.isArray(userReviews) ? userReviews : []).concat(DEFAULT_REVIEWS);
    const avg = all.reduce((s, r) => s + r.rating, 0) / all.length;
    const avgEl = $('#avgRating'); if (avgEl) avgEl.textContent = avg.toFixed(1);
    const cntEl = $('#reviewCount'); if (cntEl) cntEl.textContent = all.length;
    const starsEl = $('#avgStars'); if (starsEl) starsEl.innerHTML = starsHTML(Math.round(avg));
    box.innerHTML = all.slice(0, 6).map((r, i) =>
      '<div class="col-md-6 col-lg-4 reveal d' + (i % 3) + '"><div class="review-card"><i class="fa-solid fa-quote-right quote"></i>' +
      starsHTML(r.rating) + '<p class="mt-3 mb-4">“' + esc(r.text) + '”</p>' +
      '<div class="d-flex align-items-center gap-3"><div class="avatar">' + esc(r.name.trim().charAt(0).toUpperCase()) + '</div>' +
      '<div><div class="fw-bold text-dark">' + esc(r.name) + '</div><div class="small text-muted">' + esc(r.role || 'Customer') + '</div></div></div></div></div>'
    ).join('');
    observeReveal(box);
  }

  function initReviews() {
    renderReviews();
    const form = $('#reviewForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) return;
      const reviews = storageGet(CONFIG.reviewsKey, []);
      reviews.unshift({
        name: $('#rvName').value.trim(),
        role: $('#rvRole').value.trim() || 'Customer',
        rating: parseInt($('#rvRating').value, 10),
        text: $('#rvText').value.trim()
      });
      storageSet(CONFIG.reviewsKey, reviews.slice(0, 20));
      form.reset();
      form.classList.remove('was-validated');
      renderReviews();
      const modalEl = $('#reviewModal');
      if (modalEl && window.bootstrap) bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      showToast('Thank you for your review!', { type: 'success' });
    });
  }

  /* ---------------------------------------------------------
     11. CONTACT / ENQUIRY FORM  -> WhatsApp
     --------------------------------------------------------- */
  function initEnquiry() {
    const form = $('#enquiryForm');
    if (!form) return;
    const phone = $('#enqPhone');
    phone.addEventListener('input', () => { phone.value = normalizePhone(phone.value); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) { showToast('Please fill in all required fields correctly.', { type: 'danger' }); return; }
      const msg = [
        'NEW ENQUIRY',
        'Name: ' + $('#enqName').value.trim(),
        'Phone Number: +91 ' + phone.value,
        'Enquiry Type: ' + $('#enqType').value,
        'Message: ' + $('#enqMsg').value.trim()
      ].join('\n');
      const win = window.open(whatsappUrl(msg), '_blank');
      if (win) { try { win.opener = null; } catch (err) { /* ignore */ } }
      else window.location.href = whatsappUrl(msg);
      showToast('WhatsApp opened – press Send to deliver your message.', { type: 'success', delay: 4000 });
      form.reset();
      form.classList.remove('was-validated');
    });
  }

  /* ---------------------------------------------------------
     12. UI EFFECTS
     --------------------------------------------------------- */
  let revealObserver = null;
  function observeReveal(root) {
    const scope = root || document;
    const els = $$('.reveal:not(.in-view)', scope);
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in-view')); return; }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add('in-view'); revealObserver.unobserve(entry.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }
    els.forEach((el) => revealObserver.observe(el));
  }

  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;
    const run = (el) => {
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || '';
      const duration = 1400;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) { counters.forEach(run); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach((c) => io.observe(c));
  }

  function initScrollEffects() {
    const nav = $('.site-nav');
    const toTop = $('#toTopBtn');
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (nav) nav.classList.toggle('scrolled', y > 20);
      if (toTop) toTop.classList.toggle('show', y > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ---------------------------------------------------------
     13. START
     --------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    injectComponents();
    initGlobalEvents();
    renderCart();
    initProductCards();
    initFeaturedProducts();
    initProductsPage();
    initOrderForm();
    initCancelFlow();
    renderLastOrder();
    initReviews();
    initEnquiry();
    initCounters();
    initScrollEffects();
    observeReveal();
    $$('.js-year').forEach((el) => { el.textContent = new Date().getFullYear(); });
  });
})();
