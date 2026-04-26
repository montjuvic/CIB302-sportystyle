// ================================
// CONFIGURACION AUTH0
// ================================
let auth0Client = null;

async function initAuth0() {
  auth0Client = await auth0.createAuth0Client({
    domain: "dev-s3ezrt20gyzohzmz.us.auth0.com",
    clientId: "lnKNkjpsnQGyC5tpQYKbPUiSSo2CuVLw",
    authorizationParams: {
      redirect_uri: window.location.origin
    }
  });

  // Manejar el callback despues del login
  if (window.location.search.includes("code=") && window.location.search.includes("state=")) {
    await auth0Client.handleRedirectCallback();
    window.history.replaceState({}, document.title, "/");
  }

  await actualizarUI();
}

async function actualizarUI() {
  const autenticado = await auth0Client.isAuthenticated();

  if (autenticado) {
    const user = await auth0Client.getUser();
    document.getElementById("bienvenida").textContent = "Bienvenido, " + user.name;
    document.getElementById("btn-login").style.display = "none";
    document.getElementById("btn-logout").style.display = "inline-block";
  } else {
    document.getElementById("bienvenida").textContent = "";
    document.getElementById("btn-login").style.display = "inline-block";
    document.getElementById("btn-logout").style.display = "none";
  }

  renderizarCarrito();
}

async function login() {
  await auth0Client.loginWithRedirect();
}

async function logout() {
  sessionStorage.removeItem("carrito");
  await auth0Client.logout({
    logoutParams: {
      returnTo: window.location.origin
    }
  });
}

// ================================
// CARRITO CON SESSION STORAGE
// ================================
function obtenerCarrito() {
  const data = sessionStorage.getItem("carrito");
  return data ? JSON.parse(data) : [];
}

function guardarCarrito(carrito) {
  sessionStorage.setItem("carrito", JSON.stringify(carrito));
}

async function agregarAlCarrito(nombre, precio) {
  const autenticado = await auth0Client.isAuthenticated();
  if (!autenticado) {
    alert("Debes iniciar sesión para agregar productos al carrito.");
    return;
  }

  const carrito = obtenerCarrito();
  const existente = carrito.find(item => item.nombre === nombre);

  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({ nombre, precio, cantidad: 1 });
  }

  guardarCarrito(carrito);
  renderizarCarrito();
}

function renderizarCarrito() {
  const carrito = obtenerCarrito();
  const contenedor = document.getElementById("items-carrito");
  const totalEl = document.getElementById("total");

  contenedor.innerHTML = "";

  if (carrito.length === 0) {
    contenedor.innerHTML = "<p style='color:#999'>No hay productos en el carrito.</p>";
    totalEl.textContent = "0";
    return;
  }

  let total = 0;

  carrito.forEach(item => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;

    const div = document.createElement("div");
    div.classList.add("item-carrito");
    div.innerHTML = `
      <span>${item.nombre}</span>
      <span>Cantidad: ${item.cantidad}</span>
      <span>$${subtotal.toLocaleString("es-CL")}</span>
    `;
    contenedor.appendChild(div);
  });

  totalEl.textContent = total.toLocaleString("es-CL");
}

// ================================
// FORMULARIO DE PAGO
// ================================
function mostrarFormulario() {
  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    alert("Tu carrito está vacío.");
    return;
  }

  document.getElementById("tienda").style.display = "none";
  document.getElementById("carrito").style.display = "none";
  document.getElementById("formulario-pago").style.display = "block";
}

function volverTienda() {
  document.getElementById("tienda").style.display = "block";
  document.getElementById("carrito").style.display = "block";
  document.getElementById("formulario-pago").style.display = "none";
}

function procesarPago() {
  const nombre = document.getElementById("nombre").value.trim();
  const direccion = document.getElementById("direccion").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const telefono = document.getElementById("telefono").value.trim();

  // Validaciones
  if (!nombre || !direccion || !correo || !telefono) {
    alert("Por favor completa todos los campos.");
    return;
  }

  const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regexCorreo.test(correo)) {
    alert("Ingresa un correo electrónico válido.");
    return;
  }

  const regexTelefono = /^[0-9]{9,12}$/;
  if (!regexTelefono.test(telefono)) {
    alert("Ingresa un teléfono válido (solo números, entre 9 y 12 dígitos).");
    return;
  }

  mostrarConfirmacion(nombre, direccion, correo, telefono);
}

function mostrarConfirmacion(nombre, direccion, correo, telefono) {
  const carrito = obtenerCarrito();
  let total = 0;
  let detalleHTML = `
    <p><strong>Nombre:</strong> ${nombre}</p>
    <p><strong>Dirección:</strong> ${direccion}</p>
    <p><strong>Correo:</strong> ${correo}</p>
    <p><strong>Teléfono:</strong> ${telefono}</p>
    <hr style="margin:15px 0"/>
    <p><strong>Productos:</strong></p>
  `;

  carrito.forEach(item => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;
    detalleHTML += `<p>${item.nombre} x${item.cantidad} — $${subtotal.toLocaleString("es-CL")}</p>`;
  });

  detalleHTML += `<hr style="margin:15px 0"/><p><strong>Total: $${total.toLocaleString("es-CL")}</strong></p>`;

  document.getElementById("detalle-pedido").innerHTML = detalleHTML;
  document.getElementById("formulario-pago").style.display = "none";
  document.getElementById("confirmacion").style.display = "block";

  // Limpiar carrito al confirmar
  sessionStorage.removeItem("carrito");
}

function nuevaCompra() {
  document.getElementById("confirmacion").style.display = "none";
  document.getElementById("tienda").style.display = "block";
  document.getElementById("carrito").style.display = "block";
  renderizarCarrito();
}

// ================================
// INICIAR
// ================================
window.addEventListener("load", initAuth0);