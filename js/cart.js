/* =========================================================
   cart.js – shared cart logic (add / remove / quantity / totals)
   Each line remembers how many units each member added (qtyBy),
   so the receipt can split the bill fairly.
   ========================================================= */
const Cart = (() => {
  const DELIVERY_FEE = 4.99;
  const money = n => "$" + (Math.round(n * 100) / 100).toFixed(2);
  const lineQty = item => Object.values(item.qtyBy).reduce((a, b) => a + b, 0);

  /**
   * Add one unit of a product for this user.
   * Returns { duplicateOf } when someone else already had it in the cart,
   * so the UI can warn about a possible duplicate purchase.
   */
  function add(code, user, productId) {
    const product = PRODUCT_MAP[productId] || { name: "an item" };
    let info = { duplicateOf: null, qty: 1 };
    Room.mutate(code, room => {
      let item = room.items.find(i => i.productId === productId);
      if (item) {
        const others = Object.keys(item.qtyBy).filter(u => u !== user.username && item.qtyBy[u] > 0);
        if (others.length && !item.qtyBy[user.username]) info.duplicateOf = others;
        item.qtyBy[user.username] = (item.qtyBy[user.username] || 0) + 1;
        info.qty = lineQty(item);
        Room.pushActivity(room, user.username, "add", `added another ${product.name} (now ×${info.qty})`);
      } else {
        room.items.push({ productId, qtyBy: { [user.username]: 1 }, addedBy: user.username, addedAt: Date.now() });
        Room.pushActivity(room, user.username, "add", `added ${product.name}`);
      }
    });
    return info;
  }

  /** Change quantity by +1 / -1. Removing takes from your own units first. */
  function change(code, user, productId, delta) {
    if (delta > 0) return add(code, user, productId);
    const product = PRODUCT_MAP[productId] || { name: "an item" };
    Room.mutate(code, room => {
      const idx = room.items.findIndex(i => i.productId === productId);
      if (idx === -1) return;
      const item = room.items[idx];
      const takeFrom = item.qtyBy[user.username] > 0
        ? user.username
        : Object.keys(item.qtyBy).find(u => item.qtyBy[u] > 0);
      if (!takeFrom) return;
      item.qtyBy[takeFrom] -= 1;
      if (item.qtyBy[takeFrom] <= 0) delete item.qtyBy[takeFrom];
      const left = lineQty(item);
      if (left <= 0) {
        room.items.splice(idx, 1);
        Room.pushActivity(room, user.username, "remove", `removed ${product.name}`);
      } else {
        Room.pushActivity(room, user.username, "update", `reduced ${product.name} to ×${left}`);
      }
    });
  }

  function remove(code, user, productId) {
    const product = PRODUCT_MAP[productId] || { name: "an item" };
    Room.mutate(code, room => {
      const before = room.items.length;
      room.items = room.items.filter(i => i.productId !== productId);
      if (room.items.length !== before) Room.pushActivity(room, user.username, "remove", `removed ${product.name}`);
    });
  }

  function clear(code, user) {
    Room.mutate(code, room => {
      room.items = [];
      Room.pushActivity(room, user.username, "clear", "cleared the cart");
    });
  }

  /** Totals, delivery progress and per-person split. */
  function summary(room) {
    const lines = room.items
      .filter(i => PRODUCT_MAP[i.productId])
      .map(i => {
        const p = PRODUCT_MAP[i.productId];
        const qty = lineQty(i);
        return { ...i, product: p, qty, total: qty * p.price };
      });
    const subtotal = lines.reduce((s, l) => s + l.total, 0);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const freeDelivery = room.deliveryMin > 0 ? subtotal >= room.deliveryMin : true;
    const deliveryFee = lines.length && !freeDelivery ? DELIVERY_FEE : 0;
    const total = subtotal + deliveryFee;

    // What each member put in the cart
    const perPerson = {};
    lines.forEach(l => {
      Object.entries(l.qtyBy).forEach(([u, q]) => { perPerson[u] = (perPerson[u] || 0) + q * l.product.price; });
    });
    // Delivery fee (if any) is shared equally between people with items
    const payers = Object.keys(perPerson);
    if (deliveryFee && payers.length) payers.forEach(u => { perPerson[u] += deliveryFee / payers.length; });

    return {
      lines, subtotal, count, deliveryFee, total, perPerson, freeDelivery,
      deliveryPct: room.deliveryMin > 0 ? Math.min(100, (subtotal / room.deliveryMin) * 100) : 100,
      remaining: Math.max(0, room.deliveryMin - subtotal),
      budgetPct: room.budget > 0 ? (subtotal / room.budget) * 100 : 0
    };
  }

  return { add, change, remove, clear, summary, money, lineQty, DELIVERY_FEE };
})();
