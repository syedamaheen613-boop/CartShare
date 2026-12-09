/* =========================================================
   app.js – controller: wires forms & buttons to the modules,
   reacts to changes coming from other tabs.
   ========================================================= */
(() => {
  const { $ } = UI;
  const state = { category: "all", search: "", sort: "name", seenActivity: new Set(), heartbeatTimer: null };
  let receiptModal, confirmModal, cartOffcanvas;

  const me = () => Auth.current();
  const roomCode = () => Store.session.room;

  // ================= ROUTING =================
  function route() {
    const user = me();
    $("#userArea").hidden = !user;
    if (!user) { stopHeartbeat(); UI.show("authView"); prefillLogin(); return; }

    $("#userName").textContent = user.name;
    $("#userHandle").textContent = "@" + user.username;
    $("#userAvatar").outerHTML = UI.avatar(user.username, { size: "avatar-sm" }).replace("<span ", '<span id="userAvatar" ');

    // Invite link (?room=CODE) → auto-join once logged in
    const params = new URLSearchParams(location.search);
    const invite = params.get("room");
    if (invite) {
      history.replaceState(null, "", location.pathname);
      try { const r = Room.join(user, invite); enterRoom(r.code, true); return; }
      catch (err) { UI.toast(err.message, "danger"); }
    }

    if (roomCode() && Room.get(roomCode())) enterRoom(roomCode());
    else showLobby();
  }

  function prefillLogin() {
    const last = localStorage.getItem(Store.KEYS.lastUser);
    if (last && !$("#loginUser").value) $("#loginUser").value = last;
  }

  function showLobby() {
    stopHeartbeat();
    Store.session.room = null;
    $("#mobileCartBtn").hidden = true;
    UI.renderLobby(me(), Room.roomsFor(me().username));
    UI.show("lobbyView");
  }

  function enterRoom(code, viaInvite = false) {
    const room = Room.get(code);
    if (!room) { UI.toast("That room no longer exists.", "danger"); return showLobby(); }
    Store.session.room = room.code;
    state.seenActivity = new Set(room.activity.map(a => a.id));
    $("#mobileCartBtn").hidden = false;
    UI.renderChips(state.category);
    renderRoom();
    UI.show("roomView");
    startHeartbeat();
    if (viaInvite) UI.toast(`Joined “${room.name}” from invite link`, "success");
  }

  function renderRoom(flashId) {
    const room = Room.get(roomCode());
    if (!room) return showLobby();
    UI.renderRoomHeader(room, Room.online(room.code));
    UI.renderProducts(state, room);
    UI.renderCart(room, me(), flashId);
    const newIds = room.activity.filter(a => !state.seenActivity.has(a.id)).map(a => a.id);
    UI.renderActivity(room, me(), newIds);
    newIds.forEach(id => state.seenActivity.add(id));
    return room;
  }

  // ================= PRESENCE =================
  function startHeartbeat() {
    stopHeartbeat();
    const beat = () => roomCode() && me() && Room.heartbeat(roomCode(), me().username);
    beat();
    state.heartbeatTimer = setInterval(() => {
      beat();
      const room = Room.get(roomCode());
      if (room) { UI.renderRoomHeader(room, Room.online(room.code)); UI.renderActivity(room, me()); }
    }, 5000);
  }
  function stopHeartbeat() {
    clearInterval(state.heartbeatTimer);
    state.heartbeatTimer = null;
  }

  // ================= CROSS-TAB SYNC =================
  Store.onChange(key => {
    const user = me();
    if (!user) return;
    const code = roomCode();

    if (code && key === Store.KEYS.room(code)) {
      const room = Room.get(code);
      if (!room) return;
      // Toast for things OTHER people did since we last looked
      const fresh = room.activity.filter(a => !state.seenActivity.has(a.id) && a.user !== user.username);
      const flash = fresh.find(a => a.type === "add");
      renderRoom(flash ? findProductFromText(room, flash) : null);
      fresh.slice(0, 3).reverse().forEach(a =>
        UI.toast(`<b>${UI.esc(UI.displayName(a.user))}</b> ${UI.esc(a.text)}`, "activity", { html: true }));
    } else if (code && key === Store.KEYS.presence(code)) {
      const room = Room.get(code);
      room && UI.renderRoomHeader(room, Room.online(code));
    } else if (!code && key.startsWith("cartshare:room:") && !$("#lobbyView").hidden) {
      UI.renderLobby(user, Room.roomsFor(user.username));
    } else if (key === Store.KEYS.users && !$("#roomView").hidden) {
      renderRoom();   // a new member registered – refresh names/avatars
    }
  });

  // Best-effort: highlight the most recently changed line
  function findProductFromText(room, act) {
    const hit = room.items.slice().sort((a, b) => b.addedAt - a.addedAt).find(i => act.text.includes(PRODUCT_MAP[i.productId]?.name));
    return hit ? hit.productId : null;
  }

  // ================= FORMS: AUTH =================
  function validate(form) {
    form.classList.add("was-validated");
    return form.checkValidity();
  }

  $("#loginForm").addEventListener("submit", e => {
    e.preventDefault();
    const err = $("#loginError");
    err.hidden = true;
    if (!validate(e.target)) return;
    try {
      const u = Auth.login($("#loginUser").value, $("#loginPass").value);
      e.target.reset(); e.target.classList.remove("was-validated");
      UI.toast(`Logged in as ${u.name}`, "success");
      route();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  });

  $("#registerForm").addEventListener("submit", e => {
    e.preventDefault();
    const err = $("#registerError");
    err.hidden = true;
    if (!validate(e.target)) return;
    try {
      const u = Auth.register($("#regName").value, $("#regUser").value, $("#regPass").value);
      e.target.reset(); e.target.classList.remove("was-validated");
      UI.toast("Account created", "success");
      route();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  });

  $("#logoutBtn").addEventListener("click", () => {
    const code = roomCode();
    if (code && me()) Room.goOffline(code, me().username);
    Auth.logout();
    UI.toast("You've been logged out.", "info");
    route();
  });

  $("#goLobbyBtn").addEventListener("click", () => { leavePresence(); showLobby(); });
  $("#brandLink").addEventListener("click", e => { e.preventDefault(); if (me()) { leavePresence(); showLobby(); } });

  // ================= FORMS: ROOMS =================
  $("#createRoomForm").addEventListener("submit", e => {
    e.preventDefault();
    if (!validate(e.target)) return;
    const room = Room.create(me(), { name: $("#roomName").value, deliveryMin: $("#roomMin").value, budget: $("#roomBudget").value });
    e.target.reset(); e.target.classList.remove("was-validated");
    $("#roomMin").value = 40; $("#roomBudget").value = 80;
    UI.toast(`Room created. Code: ${room.code}`, "success", { delay: 5000 });
    enterRoom(room.code);
  });

  /** Accepts a bare code, the copied invite message, or an invite link. */
  function extractCode(text) {
    const t = String(text).trim();
    const m = t.match(/(?:room=|code:\s*)([A-Za-z0-9]{6})/i) || t.match(/^#?\s*([A-Za-z0-9]{6})\b/);
    return m ? m[1].toUpperCase() : Room.cleanCode(t).slice(0, 6);
  }
  $("#joinCode").addEventListener("paste", e => {
    e.preventDefault();
    e.target.value = extractCode((e.clipboardData || window.clipboardData).getData("text"));
    e.target.setCustomValidity("");
  });
  $("#joinCode").addEventListener("input", e => {
    e.target.value = extractCode(e.target.value);
    e.target.setCustomValidity("");
  });

  $("#joinRoomForm").addEventListener("submit", e => {
    e.preventDefault();
    const input = $("#joinCode");
    input.setCustomValidity(input.value.length === 6 ? "" : "invalid");
    $("#joinError").textContent = "Enter a valid 6-character code.";
    if (!validate(e.target)) return;
    try {
      const room = Room.join(me(), input.value);
      e.target.reset(); e.target.classList.remove("was-validated");
      UI.toast(`Joined “${room.name}”`, "success");
      enterRoom(room.code);
    } catch (ex) {
      input.setCustomValidity("invalid");
      $("#joinError").textContent = ex.message;
      e.target.classList.add("was-validated");
    }
  });

  $("#myRooms").addEventListener("click", e => {
    const btn = e.target.closest("[data-open-room]");
    if (btn) enterRoom(btn.dataset.openRoom);
  });

  function leavePresence() {
    const code = roomCode();
    if (code && me()) Room.goOffline(code, me().username);
  }

  $("#leaveRoomBtn").addEventListener("click", () => {
    leavePresence();
    showLobby();
  });

  // ================= INVITE (Clipboard API) =================
  $("#copyInviteBtn").addEventListener("click", async () => {
    const room = Room.get(roomCode());
    const text = `${room.code} is the code for my CartShare room "${room.name}". Join here: ${Room.inviteLink(room.code)}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for browsers/contexts without the async Clipboard API
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove();
    }
    const btn = $("#copyInviteBtn");
    btn.innerHTML = `<i class="bi bi-check2 me-1"></i>Copied`;
    setTimeout(() => { btn.innerHTML = `<i class="bi bi-clipboard me-1"></i>Copy invite`; }, 1800);
    UI.toast("Invite copied", "success");
  });

  // ================= CATALOG =================
  $("#categoryChips").addEventListener("click", e => {
    const chip = e.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.dataset.category;
    UI.renderChips(state.category);
    UI.renderProducts(state, Room.get(roomCode()));
  });
  $("#searchInput").addEventListener("input", e => { state.search = e.target.value; UI.renderProducts(state, Room.get(roomCode())); });
  $("#sortSelect").addEventListener("change", e => { state.sort = e.target.value; UI.renderProducts(state, Room.get(roomCode())); });

  $("#productGrid").addEventListener("click", e => {
    const btn = e.target.closest("[data-add]");
    if (!btn) return;
    const id = btn.dataset.add;
    const before = Cart.summary(Room.get(roomCode()));
    const info = Cart.add(roomCode(), me(), id);
    const room = renderRoom(id);
    const after = Cart.summary(room);
    const p = PRODUCT_MAP[id];

    if (info.duplicateOf) {
      UI.toast(`${p.name} is already in the cart (added by ${info.duplicateOf.map(UI.displayName).join(", ")}). Quantity is now ×${info.qty}.`, "warning", { delay: 5000 });
    } else {
      UI.toast(`${p.name} added`, "success", { delay: 1800 });
    }
    if (!before.freeDelivery && after.freeDelivery && room.deliveryMin > 0) UI.toast("Free delivery unlocked", "success", { delay: 4000 });
    if (room.budget && before.subtotal <= room.budget && after.subtotal > room.budget) UI.toast("The cart is now over the group budget.", "warning", { delay: 4500 });
  });

  // ================= CART ACTIONS =================
  $("#cartList").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), rm = e.target.closest("[data-remove]");
    if (inc) { Cart.change(roomCode(), me(), inc.dataset.inc, +1); renderRoom(inc.dataset.inc); }
    if (dec) { Cart.change(roomCode(), me(), dec.dataset.dec, -1); renderRoom(); }
    if (rm) {
      const p = PRODUCT_MAP[rm.dataset.remove];
      Cart.remove(roomCode(), me(), rm.dataset.remove);
      renderRoom();
      UI.toast(`${p.name} removed from the cart`, "info", { delay: 1800 });
    }
  });

  $("#clearCartBtn").addEventListener("click", () => {
    askConfirm("Clear every item from the shared cart for everyone in this room?", () => {
      Cart.clear(roomCode(), me());
      renderRoom();
      UI.toast("Cart cleared", "info");
    });
  });

  function askConfirm(text, onYes) {
    $("#confirmText").textContent = text;
    const ok = $("#confirmOk");
    const handler = () => { confirmModal.hide(); onYes(); };
    ok.addEventListener("click", handler, { once: true });
    $("#confirmModal").addEventListener("hidden.bs.modal", () => ok.removeEventListener("click", handler), { once: true });
    confirmModal.show();
  }

  // ================= RECEIPT & PRINT =================
  $("#receiptBtn").addEventListener("click", () => {
    const room = Room.get(roomCode());
    if (cartOffcanvas && $("#cartPanel").classList.contains("show")) cartOffcanvas.hide();
    $("#receipt").innerHTML = UI.receiptHTML(room, me());
    receiptModal.show();
  });

  $("#printBtn").addEventListener("click", () => {
    const room = Room.mutate(roomCode(), r => Room.pushActivity(r, me().username, "print", "printed the receipt"));
    state.seenActivity.add(room.activity[0].id);
    $("#printArea").innerHTML = $("#receipt").innerHTML;
    window.print();
  });
  window.addEventListener("afterprint", () => { $("#printArea").innerHTML = ""; renderRoom(); });

  // ================= BOOT =================
  document.addEventListener("DOMContentLoaded", () => {
    receiptModal = new bootstrap.Modal("#receiptModal");
    confirmModal = new bootstrap.Modal("#confirmModal");
    cartOffcanvas = bootstrap.Offcanvas.getOrCreateInstance("#cartPanel");
    $("#year").textContent = new Date().getFullYear();
    route();
  });

  // Mark ourselves offline when the tab closes
  window.addEventListener("pagehide", leavePresence);
})();
