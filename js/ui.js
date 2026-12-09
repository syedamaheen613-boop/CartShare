/* =========================================================
   ui.js – DOM rendering helpers (no business logic here)
   ========================================================= */
const UI = (() => {
  const $ = sel => document.querySelector(sel);

  /** Escape user-provided text before putting it into HTML. */
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function show(view) {
    ["authView", "lobbyView", "roomView"].forEach(id => { $("#" + id).hidden = id !== view; });
    window.scrollTo({ top: 0 });
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  }

  function avatar(username, { size = "", online = false, title = true } = {}) {
    const u = Auth.getUser(username) || { name: username, color: "#94a3b8" };
    return `<span class="avatar ${size} ${online ? "online" : ""}" style="background:${u.color}" ${title ? `title="${esc(u.name)}${online ? " · online" : ""}"` : ""}>${esc(initials(u.name))}</span>`;
  }

  const displayName = username => (Auth.getUser(username) || { name: username }).name;

  function timeAgo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 10) return "just now";
    if (s < 60) return s + "s ago";
    const m = Math.floor(s / 60);
    if (m < 60) return m + " min ago";
    const h = Math.floor(m / 60);
    if (h < 24) return h + " h ago";
    return new Date(ts).toLocaleDateString();
  }

  // ---------- Toast notifications ----------
  const TOAST_ICONS = { success: "bi-check-circle-fill text-success", info: "bi-info-circle-fill text-primary", warning: "bi-exclamation-triangle-fill text-warning", danger: "bi-x-circle-fill text-danger", activity: "bi-lightning-charge-fill text-accent" };
  function toast(message, type = "info", { html = false, delay = 3200 } = {}) {
    const el = document.createElement("div");
    el.className = "toast align-items-center";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = `<div class="d-flex"><div class="toast-body"><i class="bi ${TOAST_ICONS[type] || TOAST_ICONS.info}"></i><span>${html ? message : esc(message)}</span></div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
    const area = $("#toastArea");
    area.appendChild(el);
    // Keep at most 3 toasts on screen
    while (area.children.length > 3) area.firstElementChild.remove();
    const t = new bootstrap.Toast(el, { delay });
    el.addEventListener("hidden.bs.toast", () => el.remove());
    t.show();
  }

  // ---------- Catalog ----------
  function renderChips(active) {
    $("#categoryChips").innerHTML = CATEGORIES.map(c =>
      `<button type="button" class="chip ${c.id === active ? "active" : ""}" data-category="${c.id}" aria-pressed="${c.id === active}">${esc(c.label)}</button>`
    ).join("");
  }

  function renderProducts({ category, search, sort }, room) {
    const q = search.trim().toLowerCase();
    let list = PRODUCTS.filter(p => (category === "all" || p.category === category) && (!q || p.name.toLowerCase().includes(q)));
    list.sort(sort === "low" ? (a, b) => a.price - b.price : sort === "high" ? (a, b) => b.price - a.price : (a, b) => a.name.localeCompare(b.name));

    const inCart = Object.fromEntries((room?.items || []).map(i => [i.productId, Cart.lineQty(i)]));
    $("#productGrid").innerHTML = list.map(p => `
      <div class="col-6 col-md-4 col-xl-3">
        <article class="product-card">
          <div class="product-thumb">
            <img src="${productImg(p)}" alt="${esc(p.name)}" width="198" height="198">
            ${inCart[p.id] ? `<span class="in-cart">In cart: ${inCart[p.id]}</span>` : ""}
          </div>
          <div class="product-body">
            <h3 class="product-name mb-0">${esc(p.name)}</h3>
            <div class="product-meta">${esc(p.unit)}</div>
            <div class="product-foot">
              <span class="price">${Cart.money(p.price)}</span>
              <button class="btn btn-primary btn-add" type="button" data-add="${p.id}" aria-label="Add ${esc(p.name)} to cart">Add</button>
            </div>
          </div>
        </article>
      </div>`).join("");
    $("#noResults").hidden = list.length > 0;
  }

  // ---------- Room header ----------
  function renderRoomHeader(room, onlineUsers) {
    $("#roomTitle").textContent = room.name;
    $("#roomCode").textContent = room.code;
    $("#memberAvatars").innerHTML = room.members.slice(0, 6).map(u => avatar(u, { size: "avatar-sm", online: onlineUsers.includes(u) })).join("")
      + (room.members.length > 6 ? `<span class="avatar avatar-sm" style="background:#64748b">+${room.members.length - 6}</span>` : "");
  }

  // ---------- Cart sidebar ----------
  function renderCart(room, me, flashId) {
    const s = Cart.summary(room);
    $("#cartCount").textContent = s.count;
    $("#mobileCartCount").textContent = s.count;

    $("#cartList").innerHTML = s.lines.map(l => {
      const contributors = Object.entries(l.qtyBy).map(([u, q]) =>
        `${avatar(u, { size: "avatar-xs" })}<span>${esc(u === me.username ? "You" : displayName(u))}${Object.keys(l.qtyBy).length > 1 ? " ×" + q : ""}</span>`).join(" ");
      return `
      <li class="cart-item ${flashId === l.productId ? "flash" : ""}" data-id="${l.productId}">
        <img class="thumb" src="${productImg(l.product)}" alt="" width="40" height="40">
        <div>
          <div class="title">${esc(l.product.name)}</div>
          <div class="by">${contributors}</div>
        </div>
        <div>
          <div class="qty">
            <button type="button" data-dec="${l.productId}" aria-label="Decrease ${esc(l.product.name)}"><i class="bi bi-dash"></i></button>
            <span class="n">${l.qty}</span>
            <button type="button" data-inc="${l.productId}" aria-label="Increase ${esc(l.product.name)}"><i class="bi bi-plus"></i></button>
            <button type="button" data-remove="${l.productId}" aria-label="Remove ${esc(l.product.name)}" class="text-danger"><i class="bi bi-trash3"></i></button>
          </div>
          <div class="line-total">${Cart.money(l.total)}</div>
        </div>
      </li>`;
    }).join("");

    $("#emptyCart").hidden = s.lines.length > 0;
    $("#cartTotals").hidden = s.lines.length === 0;
    $("#clearCartBtn").hidden = s.lines.length === 0;
    $("#receiptBtn").disabled = s.lines.length === 0;
    $("#subtotal").textContent = Cart.money(s.subtotal);
    $("#deliveryFee").textContent = s.deliveryFee ? Cart.money(s.deliveryFee) : (s.lines.length ? "FREE" : Cart.money(0));
    $("#grandTotal").textContent = Cart.money(s.total);

    // Delivery tracker
    const tracker = $("#deliveryTracker");
    const pct = Math.round(s.deliveryPct);
    $("#deliveryBar").style.width = pct + "%";
    $("#deliveryPct").textContent = pct + "%";
    tracker.classList.toggle("done", s.freeDelivery && s.lines.length > 0);
    $("#deliveryText").textContent = !s.lines.length
      ? `Free delivery at ${Cart.money(room.deliveryMin)}`
      : s.freeDelivery ? "Free delivery unlocked" : `${Cart.money(s.remaining)} more for free delivery`;

    // Budget
    const bp = Math.round(s.budgetPct);
    $("#budgetBar").style.width = Math.min(100, bp) + "%";
    $("#budgetBar").classList.toggle("over", bp > 100);
    $("#budgetPct").textContent = room.budget ? bp + "%" : "—";
    $("#budgetText").textContent = room.budget ? `${Cart.money(s.subtotal)} / ${Cart.money(room.budget)}` : "not set";
    return s;
  }

  // ---------- Activity feed ----------
  const ACT_ICONS = { add: "bi-plus-circle", remove: "bi-dash-circle", update: "bi-pencil", join: "bi-person-plus", leave: "bi-person-dash", create: "bi-stars", clear: "bi-trash3", print: "bi-printer" };
  function renderActivity(room, me, newIds = []) {
    const feed = $("#activityFeed");
    if (!room.activity.length) { feed.innerHTML = `<li class="text-muted small">No activity yet.</li>`; return; }
    feed.innerHTML = room.activity.slice(0, 30).map(a => `
      <li class="activity-item ${newIds.includes(a.id) ? "new" : ""}">
        ${avatar(a.user, { size: "avatar-xs" })}
        <div class="text"><b>${esc(a.user === me.username ? "You" : displayName(a.user))}</b> ${esc(a.text)} <i class="bi ${ACT_ICONS[a.type] || "bi-dot"} text-muted"></i>
          <time datetime="${new Date(a.ts).toISOString()}">${timeAgo(a.ts)}</time></div>
      </li>`).join("");
  }

  // ---------- Lobby ----------
  function renderLobby(me, rooms) {
    $("#lobbyName").textContent = me.name;
    $("#myRooms").innerHTML = rooms.length ? rooms.map(r => {
      const s = Cart.summary(r);
      return `
      <div class="col-sm-6 col-lg-4">
        <button type="button" class="room-card" data-open-room="${r.code}">
          <div class="d-flex justify-content-between align-items-center w-100">
            <span class="code">#${r.code}</span>
            <span class="badge text-bg-light">${s.count} item${s.count === 1 ? "" : "s"}</span>
          </div>
          <div class="fw-bold text-dark fs-6">${esc(r.name)}</div>
          <div class="d-flex justify-content-between align-items-center w-100">
            <div class="avatar-stack">${r.members.slice(0, 5).map(u => avatar(u, { size: "avatar-xs" })).join("")}</div>
            <span class="small text-muted">${Cart.money(s.subtotal)}</span>
          </div>
        </button>
      </div>`;
    }).join("") : `<div class="col-12"><div class="text-muted border rounded-3 p-4 text-center bg-white">No rooms yet.</div></div>`;
  }

  // ---------- Receipt ----------
  function receiptHTML(room, me) {
    const s = Cart.summary(room);
    const now = new Date();
    const receiptNo = room.code + "-" + now.getTime().toString(36).toUpperCase().slice(-5);
    const rows = s.lines.map((l, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${esc(l.product.name)} <span class="text-muted small">(${esc(l.product.unit)})</span></td>
        <td class="small">${Object.entries(l.qtyBy).map(([u, q]) => esc(displayName(u)) + (Object.keys(l.qtyBy).length > 1 ? " ×" + q : "")).join(", ")}</td>
        <td class="num">${l.qty}</td>
        <td class="num">${Cart.money(l.product.price)}</td>
        <td class="num">${Cart.money(l.total)}</td>
      </tr>`).join("");
    const split = Object.entries(s.perPerson).sort((a, b) => b[1] - a[1]).map(([u, amt]) => `
      <div class="split-card">${avatar(u, { size: "avatar-sm", title: false })}
        <div><div class="small">${esc(displayName(u))}</div><div class="amt">${Cart.money(amt)}</div></div></div>`).join("");

    return `
      <div class="receipt-head">
        <div>
          <div class="d-flex align-items-center gap-2 mb-1"><img src="assets/img/logo.svg" width="28" height="28" alt=""><h2>CartShare Receipt</h2></div>
          <div><b>${esc(room.name)}</b> · Room #${room.code}</div>
        </div>
        <div class="text-end small">
          <div><b>Receipt No:</b> ${receiptNo}</div>
          <div><b>Date:</b> ${now.toLocaleString()}</div>
          <div><b>Generated by:</b> ${esc(me.name)}</div>
          <div><b>Members:</b> ${room.members.length}</div>
        </div>
      </div>
      <div class="table-responsive">
      <table>
        <thead><tr><th>#</th><th>Item</th><th>Added by</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      </div>
      <table class="sum mt-2">
        <tr><td></td><td class="num" style="width:160px">Subtotal (${s.count} items)</td><td class="num" style="width:100px">${Cart.money(s.subtotal)}</td></tr>
        <tr><td></td><td class="num">Delivery ${s.freeDelivery ? "(min. reached)" : ""}</td><td class="num">${s.deliveryFee ? Cart.money(s.deliveryFee) : "FREE"}</td></tr>
        <tr class="grand"><td></td><td class="num">Total</td><td class="num">${Cart.money(s.total)}</td></tr>
      </table>
      <h3 class="h6 mt-4 mb-2">Split by person</h3>
      <div class="split-grid">${split}</div>
      <p class="small text-muted mt-2 mb-0">Each person pays for the units they added${s.deliveryFee ? "; the delivery fee is shared equally" : ""}.</p>
      <div class="receipt-foot">Generated by CartShare</div>`;
  }

  return { $, esc, show, avatar, displayName, initials, timeAgo, toast, renderChips, renderProducts, renderRoomHeader, renderCart, renderActivity, renderLobby, receiptHTML };
})();
