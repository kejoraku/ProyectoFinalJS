/**
 * Proyecto final — Ecommerce de cosplay (ROO)
 * U5: funciones constructoras, localStorage
 * U6: fetch + JSON asincrónico
 * U7: DOM, eventos, actualización de la vista
 * Entrega 3: librería externa (SweetAlert2) en lugar de alert/confirm/prompt
 */

/* --- Modelos (funciones constructoras) --- */
function Producto(nombre, precio, imagen) {
  this.nombre = nombre;
  this.precio = precio;
  this.imagen = imagen || "";
}

function ItemCarrito(nombre, precio, cantidad) {
  this.nombre = nombre;
  this.precio = precio;
  this.cantidad = cantidad;
}

ItemCarrito.prototype.getSubtotal = function () {
  return this.precio * this.cantidad;
};

/* --- Constantes y estado --- */
const STORAGE_CARRITO_KEY = "rooProyectoFinal_carrito_v1";
const STORAGE_NOMBRE_KEY = "rooProyectoFinal_nombreComprador_v1";

const DESCUENTO_TOTAL_MIN = 100000;
const DESCUENTO_PORCENTAJE = 0.1;

let productos = [];
let carrito = [];

/* --- DOM --- */
const elCatalogo = document.getElementById("catalogo");
const elCarritoItems = document.getElementById("carritoItems");
const elMensaje = document.getElementById("mensaje");

const elTotalSinDescuento = document.getElementById("totalSinDescuento");
const elDescuento = document.getElementById("descuento");
const elTotalConDescuento = document.getElementById("totalConDescuento");

const elInputNombre = document.getElementById("inputNombre");
const elBtnVaciar = document.getElementById("btnVaciar");
const elBtnFinalizar = document.getElementById("btnFinalizar");

/* --- Helpers de formato y seguridad --- */
function formatearARS(numero) {
  const valor = Number(numero) || 0;
  try {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0
    }).format(valor);
  } catch (e) {
    return "$" + valor.toFixed(0);
  }
}

function parseEnteroPositivo(valor) {
  const n = parseInt(String(valor), 10);
  if (Number.isNaN(n) || n <= 0) return null;
  return n;
}

function setMensaje(textoHtml) {
  elMensaje.innerHTML = textoHtml;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function obtenerNombreUsuario() {
  const nombre = (elInputNombre.value || "").trim();
  return nombre.length > 0 ? nombre : "cliente";
}

/* SweetAlert2: avisos y confirmaciones (la consigna pide reemplazar alert/confirm) */
function swalListo() {
  return typeof Swal !== "undefined" && Swal !== null;
}

function notificarExitoToast(titulo) {
  if (!swalListo()) {
    setMensaje(`<p class="texto">${escapeHtml(titulo)}</p>`);
    return;
  }
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: titulo,
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true
  });
}

function notificarErrorModal(titulo, texto) {
  if (!swalListo()) {
    setMensaje(`<p class="texto"><strong>${escapeHtml(titulo)}</strong> ${escapeHtml(texto || "")}</p>`);
    return;
  }
  return Swal.fire({ icon: "error", title: titulo, text: texto || "" });
}

function notificarInfoModal(titulo, texto) {
  if (!swalListo()) {
    setMensaje(`<p class="texto">${escapeHtml(titulo)}</p>`);
    return;
  }
  return Swal.fire({ icon: "info", title: titulo, text: texto || "" });
}

/* --- Precarga: nombre (consigna: precargar formularios) --- */
function aplicarPrecargaNombre() {
  try {
    const guardado = localStorage.getItem(STORAGE_NOMBRE_KEY);
    if (guardado && guardado.trim().length > 0) {
      elInputNombre.value = guardado.trim();
    }
  } catch (e) {
    // Si localStorage no está disponible, queda el value del HTML
  }
}

/* --- localStorage (carrito) --- */
function guardarCarrito() {
  const datos = carrito.map(function (item) {
    return {
      nombre: item.nombre,
      precio: item.precio,
      cantidad: item.cantidad
    };
  });
  try {
    localStorage.setItem(STORAGE_CARRITO_KEY, JSON.stringify(datos));
  } catch (e) {
    // Sin espacio o modo privado: la sesión sigue en memoria
  }
}

function cargarCarrito() {
  try {
    const raw = localStorage.getItem(STORAGE_CARRITO_KEY);
    if (!raw) return;
    const datos = JSON.parse(raw);
    if (!Array.isArray(datos)) return;
    carrito = datos
      .map(function (d) {
        const nombre = String(d.nombre || "");
        const precio = Number(d.precio) || 0;
        const cantidad = Number(d.cantidad) || 0;
        if (!nombre || cantidad <= 0 || precio <= 0) return null;
        return new ItemCarrito(nombre, precio, cantidad);
      })
      .filter(Boolean);
  } catch (e) {
    carrito = [];
  }
}

/* --- Catálogo JSON (async) + respaldo en memoria --- */
const FallbackCatalogo = [
  { nombre: "Cosplay Agente Evelyn Chevalier - Zenless Zone Zero", precio: 55000, imagen: "./images/producto_1.jpg" },
  { nombre: "Cosplay Xiao - Genshin Impact", precio: 48000, imagen: "./images/producto_2.jpg" },
  { nombre: "Cosplay Felix - Re Zero", precio: 40000, imagen: "./images/producto_3.jpg" },
  { nombre: "Peluca Power - Chainsaw Man", precio: 15000, imagen: "./images/producto_4.jpg" },
  { nombre: "Botas Herta - Honkai Star Rail", precio: 30000, imagen: "./images/producto_5.jpg" }
];

function rutaImagenProducto(p, indice) {
  const explicita = String(p.imagen || "").trim();
  if (explicita) return explicita;
  return "./images/producto_" + (indice + 1) + ".jpg";
}

async function cargarProductosDesdeJSON() {
  try {
    const resp = await fetch("./json/productos.json");
    if (!resp.ok) throw new Error("No se pudo cargar productos.json");
    const datos = await resp.json();
    if (!Array.isArray(datos)) throw new Error("Formato de JSON inválido");
    return datos.map(function (p, idx) {
      return new Producto(
        String(p.nombre),
        Number(p.precio) || 0,
        rutaImagenProducto(p, idx)
      );
    });
  } catch (e) {
    return FallbackCatalogo.map(function (p, idx) {
      return new Producto(p.nombre, p.precio, rutaImagenProducto(p, idx));
    });
  }
}

function imagenParaNombreProducto(nombre) {
  for (var i = 0; i < productos.length; i++) {
    if (productos[i].nombre === nombre) return productos[i].imagen || "";
  }
  return "";
}

/* --- Lógica de negocio: totales y carrito --- */
function computeTotales() {
  const totalSinDescuento = carrito.reduce(function (acc, item) {
    return acc + item.getSubtotal();
  }, 0);
  const descuento =
    totalSinDescuento >= DESCUENTO_TOTAL_MIN
      ? totalSinDescuento * DESCUENTO_PORCENTAJE
      : 0;
  const totalConDescuento = totalSinDescuento - descuento;
  return { totalSinDescuento: totalSinDescuento, descuento: descuento, totalConDescuento: totalConDescuento };
}

function agregarAlCarrito(producto, cantidad) {
  const index = carrito.findIndex(function (item) {
    return item.nombre === producto.nombre;
  });
  if (index >= 0) {
    carrito[index].cantidad += cantidad;
  } else {
    carrito.push(new ItemCarrito(producto.nombre, producto.precio, cantidad));
  }
  guardarCarrito();
}

function actualizarCantidadPorDelta(itemIndex, delta) {
  const item = carrito[itemIndex];
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito = carrito.filter(function (_, idx) {
      return idx !== itemIndex;
    });
  }
  guardarCarrito();
}

function quitarItem(itemIndex) {
  carrito = carrito.filter(function (_, idx) {
    return idx !== itemIndex;
  });
  guardarCarrito();
}

function vaciarCarrito() {
  carrito = [];
  guardarCarrito();
}

/* --- Render en el DOM (generado con JS) --- */
function renderCatalogo() {
  if (!productos.length) {
    elCatalogo.innerHTML = "<p>No hay productos disponibles.</p>";
    return;
  }
  elCatalogo.innerHTML = productos
    .map(function (producto, idx) {
      const srcImg = producto.imagen ? escapeHtml(producto.imagen) : "";
      const bloqueImg = srcImg
        ? '<div class="producto-media"><img class="producto-img" src="' +
          srcImg +
          '" alt="' +
          escapeHtml(producto.nombre) +
          '" loading="lazy" /></div>'
        : "";
      return (
        '<article class="producto">' +
        bloqueImg +
        '<div class="producto-info">' +
        "<h3>" +
        escapeHtml(producto.nombre) +
        "</h3>" +
        '<p class="precio">Precio: ' +
        formatearARS(producto.precio) +
        "</p>" +
        '<div class="row">' +
        '<input class="cantidad-input" type="number" min="1" step="1" value="1" />' +
        '<button class="btn-mini" type="button" data-action="agregar" data-producto-idx="' +
        idx +
        '">' +
        "Agregar al carrito" +
        "</button>" +
        "</div>" +
        "</div></article>"
      );
    })
    .join("");
}

function renderTotales() {
  const t = computeTotales();
  elTotalSinDescuento.textContent = formatearARS(t.totalSinDescuento);
  elDescuento.textContent = t.descuento > 0 ? "-" + formatearARS(t.descuento) : "-$0";
  elTotalConDescuento.textContent = formatearARS(t.totalConDescuento);
}

function renderCarrito() {
  if (!carrito.length) {
    elCarritoItems.innerHTML =
      "<p>Tu carrito está vacío. Agregá productos desde el catálogo.</p>";
    renderTotales();
    return;
  }
  elCarritoItems.innerHTML = carrito
    .map(function (item, idx) {
      const subtotal = item.getSubtotal();
      const thumb = imagenParaNombreProducto(item.nombre);
      const thumbHtml = thumb
        ? '<img class="carrito-thumb" src="' + escapeHtml(thumb) + '" alt="" loading="lazy" />'
        : "";
      return (
        '<div class="carrito-item">' +
        thumbHtml +
        '<div class="carrito-body">' +
        '<div class="top">' +
        '<div class="nombre">' +
        escapeHtml(item.nombre) +
        "</div>" +
        '<div class="subtotal">Subtotal: ' +
        formatearARS(subtotal) +
        "</div>" +
        "</div>" +
        '<div class="controls">' +
        '<span class="cantidad-badge">Cantidad: ' +
        item.cantidad +
        "</span>" +
        '<button class="btn-mini" type="button" data-action="restar" data-item-idx="' +
        idx +
        '">-</button>' +
        '<button class="btn-mini" type="button" data-action="sumar" data-item-idx="' +
        idx +
        '">+</button>' +
        '<button class="btn-mini" type="button" data-action="quitar" data-item-idx="' +
        idx +
        '">Quitar</button>' +
        "</div>" +
        "</div></div>"
      );
    })
    .join("");
  renderTotales();
}

/* --- Compra: confirmación con librería --- */
async function mostrarResumenYConfirmarCompra() {
  if (!carrito.length) {
    await notificarInfoModal("Carrito vacío", "Agregá productos al carrito para finalizar la compra.");
    return;
  }
  const nombre = obtenerNombreUsuario();
  const t = computeTotales();
  const textoDesc =
    t.descuento > 0
      ? "Descuento (10%): " + formatearARS(t.descuento) + " · Total: " + formatearARS(t.totalConDescuento)
      : "Total: " + formatearARS(t.totalConDescuento) + " · Comprá " + formatearARS(DESCUENTO_TOTAL_MIN) + " o más y obtené 10% de descuento.";

  if (!swalListo()) {
    if (window.confirm("¿Confirmar compra? " + textoDesc)) {
      finalizarCompraExito(nombre);
    }
    return;
  }

  const result = await Swal.fire({
    title: "¿Confirmar la compra?",
    html:
      "<p>Comprador: <strong>" +
      escapeHtml(nombre) +
      "</strong></p>" +
      "<p>Total sin descuento: <strong>" +
      formatearARS(t.totalSinDescuento) +
      "</strong></p><p>" +
      (t.descuento > 0
        ? "Descuento: <strong>-" + formatearARS(t.descuento) + "</strong></p><p>Total a pagar: <strong>" + formatearARS(t.totalConDescuento) + "</strong>"
        : "Total a pagar: <strong>" + formatearARS(t.totalConDescuento) + "</strong>") +
      "</p>",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Sí, confirmar",
    cancelButtonText: "Seguir comprando"
  });

  if (result.isConfirmed) {
    finalizarCompraExito(nombre);
  } else {
    setMensaje('<p class="texto">Seguí armando el carrito cuando quieras.</p>');
  }
}

function finalizarCompraExito(nombre) {
  try {
    localStorage.setItem(STORAGE_NOMBRE_KEY, nombre);
  } catch (e) {}
  vaciarCarrito();
  renderCarrito();
  setMensaje(
    "<p class=\"texto\">Compra simulada correctamente. Gracias, <strong>" +
      escapeHtml(nombre) +
      "</strong>.</p>"
  );
  if (swalListo()) {
    Swal.fire({
      icon: "success",
      title: "¡Gracias por tu compra!",
      text: "Tu pedido está siendo preparado (simulación)."
    });
  }
}

/* --- Eventos --- */
function inicializarEventos() {
  elCatalogo.addEventListener("click", function (e) {
    const boton = e.target.closest("button[data-action='agregar']");
    if (!boton) return;
    const productoIdx = parseInt(boton.dataset.productoIdx, 10);
    const producto = productos[productoIdx];
    if (!producto) return;
    const contenedorProducto = boton.closest(".producto");
    const inputCantidad = contenedorProducto.querySelector(".cantidad-input");
    const cantidad = parseEnteroPositivo(inputCantidad.value);
    if (!cantidad) {
      notificarErrorModal("Cantidad inválida", "Ingresá un número entero mayor a 0.");
      return;
    }
    agregarAlCarrito(producto, cantidad);
    notificarExitoToast("Agregaste " + cantidad + " x " + producto.nombre);
    setMensaje(
      "<p class=\"texto\">Listo: <strong>" +
        escapeHtml(String(cantidad)) +
        "</strong> de <strong>" +
        escapeHtml(producto.nombre) +
        "</strong> en el carrito.</p>"
    );
    renderCarrito();
  });

  elCarritoItems.addEventListener("click", function (e) {
    const boton = e.target.closest("button[data-action]");
    if (!boton) return;
    const itemIdx = parseInt(boton.dataset.itemIdx, 10);
    const accion = boton.dataset.action;
    if (Number.isNaN(itemIdx)) return;
    if (accion === "sumar") {
      actualizarCantidadPorDelta(itemIdx, 1);
      setMensaje('<p class="texto">+1 unidad (actualizado).</p>');
      renderCarrito();
      return;
    }
    if (accion === "restar") {
      actualizarCantidadPorDelta(itemIdx, -1);
      setMensaje('<p class="texto">-1 unidad (actualizado).</p>');
      renderCarrito();
      return;
    }
    if (accion === "quitar") {
      quitarItem(itemIdx);
      setMensaje('<p class="texto">Ítem eliminado del carrito.</p>');
      renderCarrito();
    }
  });

  elBtnVaciar.addEventListener("click", async function () {
    if (!carrito.length) {
      setMensaje("<p class=\"texto\">Tu carrito ya está vacío.</p>");
      return;
    }
    if (swalListo()) {
      const r = await Swal.fire({
        title: "¿Vaciar carrito?",
        text: "Se quitarán todos los productos. Esta acción no se puede deshacer en la simulación.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, vaciar",
        cancelButtonText: "Cancelar"
      });
      if (!r.isConfirmed) return;
    } else if (!window.confirm("¿Vaciar carrito?")) {
      return;
    }
    vaciarCarrito();
    renderCarrito();
    setMensaje('<p class="texto">Carrito vaciado.</p>');
  });

  elBtnFinalizar.addEventListener("click", function () {
    mostrarResumenYConfirmarCompra();
  });
}

/* --- Arranque asíncrono --- */
async function iniciar() {
  aplicarPrecargaNombre();
  inicializarEventos();

  productos = await cargarProductosDesdeJSON();
  renderCatalogo();

  cargarCarrito();
  renderCarrito();

  if (carrito.length) {
    setMensaje("<p class=\"texto\">Carrito restaurado desde <code>localStorage</code>.</p>");
  } else {
    setMensaje('<p class="texto">Elegí productos y cantidades.</p>');
  }
}

iniciar();
