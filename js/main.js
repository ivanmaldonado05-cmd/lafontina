/* =====================================================================
   LAFONTINA — store logic
   Single source of truth for products; renders cards, manages cart in
   localStorage, and builds the WhatsApp order message.
===================================================================== */
(function(){

  const WHATSAPP_NUMBER = "595985530718"; // +595 985 530718

  /* ---------------------------------------------------------------
     PRODUCT DATA
  --------------------------------------------------------------- */
  const CANDLES = [
    {
      id: "aurora",
      name: "Vela Aurora",
      img: "images/prod_aurora.jpg",
      tag: "100 g",
      meta: [
        ["esencia", "vainilla y rosas búlgaras"],
        ["tamaño", "100 gramos"],
        ["frasco", "vidrio transparente"],
        ["detalle", "corazón (el color puede variar)"]
      ],
      price1: 40000,
      price2: 35000
    },
    {
      id: "freya",
      name: "Vela Freya",
      img: "images/prod_freya.jpg",
      tag: "100 g",
      meta: [
        ["esencia", "vainilla y rosas búlgaras"],
        ["tamaño", "100 gramos"],
        ["frasco", "vidrio transparente"],
        ["detalle", "popurrí de rosas secas"]
      ],
      price1: 40000,
      price2: 35000
    },
    {
      id: "margaret",
      name: "Vela Margaret",
      img: "images/prod_margaret.jpg",
      tag: "100 g",
      meta: [
        ["esencia", "vainilla y rosas búlgaras"],
        ["tamaño", "100 gramos"],
        ["frasco", "vidrio transparente"],
        ["detalle", "margarita (el color puede variar según la tanda de producción)"]
      ],
      price1: 40000,
      price2: 35000
    },
    {
      id: "ocre",
      name: "Vela Ocre",
      img: "images/prod_ocre.jpg",
      tag: "140 g",
      meta: [
        ["esencia", "mbucuyá"],
        ["tamaño", "140 gramos"],
        ["frasco", "vidrio color ámbar con tapa de bambú"]
      ],
      price1: 55000,
      price2: 50000
    },
    {
      id: "xl",
      name: "Vela XL",
      img: "images/prod_xl.jpg",
      tag: "Sobre pedido",
      meta: [
        ["esencia", "vainilla y rosas búlgaras – jazmín – mburucuyá"],
        ["tamaño", "340 gramos"],
        ["frasco", "vidrio transparente"],
        ["detalle", "margarita y popurrí de rosas secas"],
        ["entrega", "1 a 2 días"]
      ],
      price1: 120000,
      price2: null,
      note: "personalizable · packaging: caja de acetato + base estampada + moño"
    }
  ];

  const SETS = [
    {
      id: "opcion1",
      name: "Set — Opción 1",
      img: "images/prod_opcion1.jpg",
      tag: "3 velas",
      meta: [
        ["velas", "3 velas de 100 gramos c/u"],
        ["incluye", "1 vela freya + 1 vela margaret + 1 vela aurora"]
      ],
      price1: 100000,
      price2: null,
      note: "sujeto a stock disponible, consultá disponibilidad para armar tu box"
    },
    {
      id: "opcion2",
      name: "Set — Opción 2",
      img: "images/prod_opcion2.jpg",
      tag: "3 velas",
      meta: [
        ["velas", "3 velas ocre con tapa"],
        ["esencia", "exclusivo de mbucuruyá"],
        ["incluye", "caja y moño"]
      ],
      price1: 150000,
      price2: null,
      note: "se puede personalizar el color del moño, consultá por los colores disponibles"
    }
  ];

  const ALL_PRODUCTS = [...CANDLES, ...SETS];
  const productById = Object.fromEntries(ALL_PRODUCTS.map(p => [p.id, p]));

  /* ---------------------------------------------------------------
     HELPERS
  --------------------------------------------------------------- */
  const fmt = (n) => n.toLocaleString("es-PY") + " Gs.";

  function unitPrice(product, qty){
    if (product.price2 && qty >= 2) return product.price2;
    return product.price1;
  }

  /* ---------------------------------------------------------------
     CART STATE (persisted)
  --------------------------------------------------------------- */
  let cart = loadCart();

  function loadCart(){
    try{
      const raw = localStorage.getItem("lafontina_cart");
      return raw ? JSON.parse(raw) : {};
    }catch(e){ return {}; }
  }
  function saveCart(){
    localStorage.setItem("lafontina_cart", JSON.stringify(cart));
  }
  function addToCart(id, qty){
    cart[id] = (cart[id] || 0) + qty;
    saveCart();
    renderCart();
    updateCartCount();
  }
  function setQty(id, qty){
    if (qty <= 0){ delete cart[id]; }
    else { cart[id] = qty; }
    saveCart();
    renderCart();
    updateCartCount();
  }
  function removeFromCart(id){
    delete cart[id];
    saveCart();
    renderCart();
    updateCartCount();
  }
  function cartCount(){
    return Object.values(cart).reduce((a,b) => a + b, 0);
  }
  function cartTotal(){
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const p = productById[id];
      if (!p) return sum;
      return sum + unitPrice(p, qty) * qty;
    }, 0);
  }

  /* ---------------------------------------------------------------
     RENDER: PRODUCT CARDS
  --------------------------------------------------------------- */
  function cardTemplate(p, isSet){
    const metaHtml = p.meta.map(([k,v]) => `<div><b>${k}:</b> ${v}</div>`).join("");
    const priceHtml = p.price2
      ? `<span class="price-now">${fmt(p.price1)}</span><span class="price-tier">a partir de 2 unidades: ${fmt(p.price2)}</span>`
      : `<span class="price-now">${fmt(p.price1)}</span>${p.note ? `<span class="price-tier">${p.note}</span>` : ""}`;

    return `
      <article class="card" data-id="${p.id}">
        <div class="card-media">
          <img src="${p.img}" alt="${p.name}" loading="lazy">
          <span class="card-tag">${p.tag}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${p.name}</h3>
          <div class="card-meta card-meta-list">${metaHtml}</div>
          <div class="card-price">${priceHtml}</div>
          <div class="card-footer">
            <div class="qty-stepper" data-role="stepper">
              <button type="button" data-action="dec" aria-label="Restar">−</button>
              <span data-role="qty">1</span>
              <button type="button" data-action="inc" aria-label="Sumar">+</button>
            </div>
            <button class="add-btn" data-action="add" aria-label="Agregar al carrito">
              <svg class="icon"><use href="#icon-plus"/></svg>
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderGrid(container, products){
    container.innerHTML = products.map(p => cardTemplate(p)).join("");

    container.querySelectorAll(".card").forEach(card => {
      const id = card.dataset.id;
      const qtyEl = card.querySelector('[data-role="qty"]');
      let localQty = 1;

      card.querySelector('[data-action="inc"]').addEventListener("click", () => {
        localQty++; qtyEl.textContent = localQty;
      });
      card.querySelector('[data-action="dec"]').addEventListener("click", () => {
        localQty = Math.max(1, localQty - 1); qtyEl.textContent = localQty;
      });
      card.querySelector('[data-action="add"]').addEventListener("click", (e) => {
        addToCart(id, localQty);
        showToast(`${productById[id].name} agregada al carrito`);
        pulseCart();
        localQty = 1; qtyEl.textContent = 1;
      });
    });
  }

  /* ---------------------------------------------------------------
     RENDER: CART DRAWER
  --------------------------------------------------------------- */
  const cartBody = document.getElementById("cart-body");
  const cartFooter = document.getElementById("cart-footer");
  const cartTotalEl = document.getElementById("cart-total");
  const cartWhatsappBtn = document.getElementById("cart-whatsapp-btn");

  function renderCart(){
    const ids = Object.keys(cart);
    if (ids.length === 0){
      cartBody.innerHTML = `
        <div class="cart-empty">
          <svg class="icon"><use href="#icon-cart"/></svg>
          <p>Tu carrito está vacío.<br>Elegí tus velas favoritas ✨</p>
        </div>`;
      cartFooter.style.display = "none";
      return;
    }
    cartFooter.style.display = "block";

    cartBody.innerHTML = ids.map(id => {
      const p = productById[id];
      if (!p) return "";
      const qty = cart[id];
      const uPrice = unitPrice(p, qty);
      return `
        <div class="cart-item" data-id="${id}">
          <img src="${p.img}" alt="${p.name}">
          <div class="cart-item-info">
            <div class="cart-item-top">
              <span class="cart-item-name">${p.name}</span>
              <button class="cart-item-remove" data-action="remove">Quitar</button>
            </div>
            <div class="cart-item-bottom">
              <div class="qty-stepper" data-role="stepper">
                <button type="button" data-action="dec">−</button>
                <span data-role="qty">${qty}</span>
                <button type="button" data-action="inc">+</button>
              </div>
              <span class="cart-item-price">${fmt(uPrice * qty)}</span>
            </div>
          </div>
        </div>`;
    }).join("");

    cartBody.querySelectorAll(".cart-item").forEach(item => {
      const id = item.dataset.id;
      item.querySelector('[data-action="remove"]').addEventListener("click", () => removeFromCart(id));
      item.querySelector('[data-action="inc"]').addEventListener("click", () => setQty(id, (cart[id]||0) + 1));
      item.querySelector('[data-action="dec"]').addEventListener("click", () => setQty(id, (cart[id]||0) - 1));
    });

    cartTotalEl.textContent = fmt(cartTotal());
    cartWhatsappBtn.href = buildWhatsappLink();
  }

  function updateCartCount(){
    const count = cartCount();
    const el = document.getElementById("cart-count");
    if (count > 0){ el.hidden = false; el.textContent = count; }
    else { el.hidden = true; }
  }

  function pulseCart(){
    const btn = document.getElementById("cart-open");
    btn.animate([
      { transform: "scale(1)" },
      { transform: "scale(1.22)" },
      { transform: "scale(1)" }
    ], { duration: 380, easing: "ease-out" });
  }

  /* ---------------------------------------------------------------
     WHATSAPP MESSAGE BUILDER
  --------------------------------------------------------------- */
  function buildWhatsappLink(){
    const lines = ["¡Hola lafontina! 👋 Quiero hacer este pedido:", ""];
    Object.entries(cart).forEach(([id, qty]) => {
      const p = productById[id];
      if (!p) return;
      const uPrice = unitPrice(p, qty);
      lines.push(`• ${p.name} x${qty} — ${fmt(uPrice * qty)}`);
    });
    lines.push("", `Total: ${fmt(cartTotal())}`, "", "¿Me ayudan a coordinar el pago y la entrega? ¡Gracias!");
    const text = encodeURIComponent(lines.join("\n"));
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
  }

  function souvenirWhatsappLink(){
    const text = encodeURIComponent("¡Hola lafontina! 👋 Me gustaría consultar por velas souvenir personalizadas para un evento. ¿Me pasan más información?");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
  }

  /* ---------------------------------------------------------------
     TOAST
  --------------------------------------------------------------- */
  let toastTimer;
  function showToast(msg){
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  /* ---------------------------------------------------------------
     CART DRAWER OPEN/CLOSE
  --------------------------------------------------------------- */
  const drawer = document.getElementById("cart-drawer");
  const overlay = document.getElementById("cart-overlay");
  function openCart(){ drawer.classList.add("is-open"); overlay.classList.add("is-open"); document.body.style.overflow = "hidden"; }
  function closeCart(){ drawer.classList.remove("is-open"); overlay.classList.remove("is-open"); document.body.style.overflow = ""; }

  document.getElementById("cart-open").addEventListener("click", openCart);
  document.getElementById("cart-close").addEventListener("click", closeCart);
  overlay.addEventListener("click", closeCart);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });

  /* ---------------------------------------------------------------
     MOBILE NAV
  --------------------------------------------------------------- */
  const navToggle = document.getElementById("nav-toggle");
  const mainNav = document.getElementById("main-nav");
  navToggle.addEventListener("click", () => mainNav.classList.toggle("is-open"));
  mainNav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => mainNav.classList.remove("is-open")));

  /* ---------------------------------------------------------------
     SCROLL REVEAL
  --------------------------------------------------------------- */
  function initReveal(){
    const cards = document.querySelectorAll(".card");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting){
          setTimeout(() => entry.target.classList.add("is-visible"), (i % 4) * 70);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    cards.forEach(c => io.observe(c));
  }

  /* ---------------------------------------------------------------
     INIT
  --------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    renderGrid(document.getElementById("candles-grid"), CANDLES);
    renderGrid(document.getElementById("sets-grid"), SETS);
    renderCart();
    updateCartCount();
    initReveal();

    document.getElementById("souvenir-whatsapp").href = souvenirWhatsappLink();
    document.getElementById("footer-whatsapp").href = `https://wa.me/${WHATSAPP_NUMBER}`;
  });

})();
