/* ================================
   script.js - Interactividad multipágina
   ================================ */

const DATA_URL = "./data/productos.json";

/* ---------------------------
   Utilidades y Storage
   --------------------------- */
function getCart() {
  return JSON.parse(localStorage.getItem("ocn_carrito")) || [];
}
function saveCart(cart) {
  localStorage.setItem("ocn_carrito", JSON.stringify(cart));
}
function updateCounter() {
  const contador = document.getElementById("contador");
  if (!contador) return;
  const cart = getCart();
  // contador muestra cantidad total de ítems (sum of quantities)
  const totalItems = cart.reduce((acc, it) => acc + it.cantidad, 0);
  contador.textContent = totalItems;
}

/* ---------------------------
   Fetch de productos
   --------------------------- */
let productos = [];

async function cargarProductos() {
  try {
    const res = await fetch(DATA_URL);
    productos = await res.json();
    // si estamos en index, renderizamos
    if (document.getElementById("productos")) {
      renderProductos(productos);
    }
    // si estamos en carrito (carga del carrito se hace más abajo)
  } catch (err) {
    console.error("Error cargando productos:", err);
    // mostrar mensaje amigable si se desea
    const cont = document.getElementById("productos");
    if (cont) cont.innerHTML = "<p>Error al cargar productos. Revisa productos.json</p>";
  }
}

/* ---------------------------
   Render productos (index.html)
   --------------------------- */
function renderProductos(lista) {
  const contenedor = document.getElementById("productos");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  lista.forEach(p => {
    const tiene2 = p.img2 ? "dos-img" : "una-img";

    const card = document.createElement("article");
    card.className = "producto";
    card.setAttribute("tabindex", "0"); // accesibilidad: foco

    card.innerHTML = `
      <div class="img-container ${tiene2}">
        <img src="${p.img}" alt="${p.alt || p.nombre}" class="frente" loading="lazy">
        ${p.img2 ? `<img src="${p.img2}" alt="${p.alt || p.nombre} (vista posterior)" class="espalda" loading="lazy">` : ""}
      </div>
      <h3>${p.nombre}</h3>
      <p aria-label="Precio">$${p.precio.toLocaleString()}</p>
      <button class="agregar" data-id="${p.id}" aria-label="Agregar ${p.nombre} al carrito">Agregar</button>
    `;
    contenedor.appendChild(card);
  });

  // listeners para botones agregados dinámicamente
  contenedor.querySelectorAll(".agregar").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      agregarAlCarrito(id);
    });
  });
}

/* ---------------------------
   Filtros (index.html)
   --------------------------- */
function setupFiltros() {
  const filtros = document.querySelectorAll(".filtro");
  if (!filtros || filtros.length === 0) return;
  filtros.forEach(btn => {
    btn.addEventListener("click", () => {
      const categoria = btn.dataset.categoria;
      if (categoria === "todos") renderProductos(productos);
      else renderProductos(productos.filter(p => p.categoria === categoria));
    });
  });
}

/* ---------------------------
   Carrito - lógica
   --------------------------- */
function agregarAlCarrito(id, cantidad = 1) {
  const prod = productos.find(p => p.id === id);
  if (!prod) return;
  const cart = getCart();
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.cantidad += cantidad;
  } else {
    cart.push({
      id: prod.id,
      nombre: prod.nombre,
      precio: prod.precio,
      img: prod.img,
      cantidad: cantidad
    });
  }
  saveCart(cart);
  updateCounter();
  // feedback visual
  toast(`${prod.nombre} agregado al carrito`);
}

/* ---------------------------
   Toast simple (feedback)
   --------------------------- */
function toast(msg) {
  let box = document.getElementById("toast-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "toast-box";
    box.style.position = "fixed";
    box.style.right = "20px";
    box.style.bottom = "20px";
    box.style.zIndex = "9999";
    document.body.appendChild(box);
  }
  const t = document.createElement("div");
  t.textContent = msg;
  t.style.background = "rgba(0,0,0,0.8)";
  t.style.color = "white";
  t.style.padding = "10px 14px";
  t.style.marginTop = "8px";
  t.style.borderRadius = "6px";
  t.style.boxShadow = "0 2px 8px rgba(0,0,0,0.2)";
  box.appendChild(t);
  setTimeout(() => {
    t.style.opacity = "0";
    setTimeout(() => t.remove(), 400);
  }, 1600);
}

/* ---------------------------
   Carrito - render en carrito.html
   --------------------------- */
function renderCarritoPage() {
  const lista = document.getElementById("carrito-lista");
  const totalEl = document.getElementById("carrito-total");
  if (!lista || !totalEl) return;

  const cart = getCart();
  lista.innerHTML = "";

  if (cart.length === 0) {
    lista.innerHTML = "<p>Tu carrito está vacío.</p>";
    totalEl.textContent = "Total: $0";
    return;
  }

  cart.forEach(item => {
    const li = document.createElement("div");
    li.className = "cart-item";
    li.innerHTML = `
      <div class="cart-item-img">
        <img src="${item.img}" alt="${item.nombre}" width="90" loading="lazy">
      </div>
      <div class="cart-item-info">
        <h4>${item.nombre}</h4>
        <p>Precio: $${item.precio.toLocaleString()}</p>
        <div class="qty-controls">
          <button class="btn-decrease" data-id="${item.id}" aria-label="Disminuir cantidad">-</button>
          <input class="qty-input" data-id="${item.id}" type="number" min="1" value="${item.cantidad}" aria-label="Cantidad">
          <button class="btn-increase" data-id="${item.id}" aria-label="Aumentar cantidad">+</button>
          <button class="btn-remove" data-id="${item.id}" aria-label="Eliminar producto">Eliminar</button>
        </div>
      </div>
    `;
    lista.appendChild(li);
  });

  // listeners
  lista.querySelectorAll(".btn-decrease").forEach(b => {
    b.addEventListener("click", () => {
      const id = Number(b.dataset.id);
      changeQty(id, -1);
    });
  });
  lista.querySelectorAll(".btn-increase").forEach(b => {
    b.addEventListener("click", () => {
      const id = Number(b.dataset.id);
      changeQty(id, 1);
    });
  });
  lista.querySelectorAll(".btn-remove").forEach(b => {
    b.addEventListener("click", () => {
      const id = Number(b.dataset.id);
      removeFromCart(id);
    });
  });
  lista.querySelectorAll(".qty-input").forEach(input => {
    input.addEventListener("change", (e) => {
      const id = Number(e.target.dataset.id);
      const val = Number(e.target.value);
      if (Number.isInteger(val) && val >= 1) {
        setQty(id, val);
      } else {
        // restablecer valor correcto
        const cart = getCart();
        const it = cart.find(i => i.id === id);
        e.target.value = it ? it.cantidad : 1;
      }
    });
  });

  computeTotal();
}

function changeQty(id, delta) {
  const cart = getCart();
  const it = cart.find(i => i.id === id);
  if (!it) return;
  it.cantidad += delta;
  if (it.cantidad < 1) it.cantidad = 1;
  saveCart(cart);
  renderCarritoPage();
  updateCounter();
}

function setQty(id, qty) {
  const cart = getCart();
  const it = cart.find(i => i.id === id);
  if (!it) return;
  it.cantidad = qty;
  saveCart(cart);
  renderCarritoPage();
  updateCounter();
}

function removeFromCart(id) {
  let cart = getCart();
  cart = cart.filter(i => i.id !== id);
  saveCart(cart);
  renderCarritoPage();
  updateCounter();
}

function computeTotal() {
  const totalEl = document.getElementById("carrito-total");
  if (!totalEl) return;
  const cart = getCart();
  const total = cart.reduce((acc, i) => acc + (i.precio * i.cantidad), 0);
  totalEl.textContent = `Total: $${total.toLocaleString()}`;
}

/* ---------------------------
   Vaciar carrito / Simular compra
   --------------------------- */
function setupCarritoActions() {
  const vaciarBtn = document.getElementById("vaciar-carrito-page");
  const comprarBtn = document.getElementById("comprar-carrito-page");
  if (vaciarBtn) {
    vaciarBtn.addEventListener("click", () => {
      if (!confirm("¿Vaciar el carrito?")) return;
      saveCart([]);
      renderCarritoPage();
      updateCounter();
      toast("Carrito vaciado");
    });
  }
  if (comprarBtn) {
    comprarBtn.addEventListener("click", () => {
      const cart = getCart();
      if (cart.length === 0) {
        alert("Tu carrito está vacío.");
        return;
      }
      // simular compra (puede mejorarse con formulario de pago)
      saveCart([]);
      renderCarritoPage();
      updateCounter();
      alert("Gracias por su compra (simulada).");
    });
  }
}

/* ---------------------------
   Contacto: validación simple
   --------------------------- */
function setupContactoForm() {
  const form = document.getElementById("contacto-form");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    // validamos antes de enviar
    const nombre = form.querySelector('input[name="nombre"]');
    const email = form.querySelector('input[name="email"]');
    const mensaje = form.querySelector('textarea[name="mensaje"]');

    let ok = true;
    if (!nombre.value.trim()) {
      ok = false;
      nombre.focus();
      alert("Por favor ingrese su nombre.");
    } else if (!/^\S+@\S+\.\S+$/.test(email.value)) {
      ok = false;
      email.focus();
      alert("Por favor ingrese un email válido.");
    } else if (!mensaje.value.trim()) {
      ok = false;
      mensaje.focus();
      alert("Por favor escriba su mensaje.");
    }

    if (!ok) e.preventDefault();
    else {
      // permitir envío a Formspree; mostrar feedback
      toast("Enviando mensaje...");
      // no preventDefault para que Formspree reciba el POST
    }
  });
}

/* ---------------------------
   Modo oscuro (persistente)
   --------------------------- */
function setupModo() {
  const btnModo = document.getElementById("modo-toggle");
  if (!btnModo) return;
  const saved = localStorage.getItem("modo_ocn");
  if (saved === "dark") document.body.classList.add("dark");

  btnModo.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    if (document.body.classList.contains("dark")) localStorage.setItem("modo_ocn", "dark");
    else localStorage.removeItem("modo_ocn");
  });
}

/* ---------------------------
   Inicialización general
   --------------------------- */
document.addEventListener("DOMContentLoaded", async () => {
  await cargarProductos();
  setupFiltros();
  setupModo();
  updateCounter();

  // Si estamos en carrito.html
  if (document.getElementById("carrito-lista")) {
    renderCarritoPage();
    setupCarritoActions();
  }

  // Si estamos en contacto.html
  setupContactoForm();
});
