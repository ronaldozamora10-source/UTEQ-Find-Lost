"use strict";

const $ = (selector, nodo = document) => nodo.querySelector(selector);
const todos = selector => document.querySelectorAll(selector);
const buscador = $("#consulta");
const formulario = $("#form-reporte");
const filtros = $("#form-filtros");
const busqueda = $("#buscador");
const menu = $("#menu");
const titulos = {
  inicio: "Objetos perdidos y encontrados",
  "mis-reportes": "Mis reportes",
  guardados: "Guardados",
  resueltos: "Reportes resueltos"
};
const clave = "findu.uteq.v1";

const tema = $("#tema");
const claveTema = "findu.tema";

function aplicarTema(oscuro) {
  document.documentElement.classList.toggle("oscuro", oscuro);
  tema.setAttribute("aria-pressed", String(oscuro));
  tema.title = oscuro ? "Cambiar al modo claro" : "Cambiar al modo oscuro";
}

try {
  aplicarTema(localStorage.getItem(claveTema) === "oscuro");
} catch {
  aplicarTema(false);
}

tema.addEventListener("click", () => {
  const oscuro = tema.getAttribute("aria-pressed") !== "true";
  aplicarTema(oscuro);
  try {
    localStorage.setItem(claveTema, oscuro ? "oscuro" : "claro");
  } catch { /* Sin almacenamiento, el cambio dura hasta recargar. */ }
});

function fechaLocal(fecha) {
  const local = new Date(fecha);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}

function leerDatos() {
  try {
    const datos = JSON.parse(localStorage.getItem(clave));
    if (datos && Array.isArray(datos.propios) && Array.isArray(datos.guardados)) return datos;
  } catch { /* Hay navegadores que restringen el almacenamiento en archivos locales. */ }
  return { propios: [], guardados: [], pendientes: true, inicio: Date.now() };
}

const datos = leerDatos();
let seccion = "inicio";
let tipo = "Todos";
let criterios = {};
let temporizador;

const cargar = $("#cargar");
cargar.addEventListener("click", cargarPerfiles);

async function cargarPerfiles() {
  const estado = $("#estado-api");
  const panel = $("#perfiles");
  cargar.disabled = true;
  estado.textContent = "Cargando perfiles…";
  panel.replaceChildren();
  try {
    const respuesta = await fetch("https://jsonplaceholder.typicode.com/users", {
      signal: AbortSignal.timeout(12000)
    });
    if (!respuesta.ok) throw new Error("Respuesta HTTP " + respuesta.status);
    const usuarios = await respuesta.json();
    if (!Array.isArray(usuarios)) throw new Error("Formato inesperado");
    const lista = usuarios.filter(u => u?.name && u?.username && u?.address?.city).slice(0, 3);
    for (const usuario of lista) {
      const tarjeta = document.createElement("article");
      const nombre = document.createElement("h3");
      const datosPerfil = document.createElement("p");
      nombre.textContent = usuario.name;
      datosPerfil.textContent = "@" + usuario.username + " · " + usuario.address.city;
      tarjeta.append(nombre, datosPerfil);
      panel.append(tarjeta);
    }
    estado.textContent = lista.length ? "Perfiles cargados: " + lista.length + "." : "No hay perfiles disponibles.";
  } catch {
    estado.textContent = "No se pudieron cargar los perfiles. Revisa tu conexión y vuelve a intentarlo.";
  } finally {
    cargar.disabled = false;
    if (document.activeElement === document.body) cargar.focus({ preventScroll: true });
  }
}

function persistir() {
  try {
    localStorage.setItem(clave, JSON.stringify(datos));
    return true;
  } catch {
    // Se conservan los cambios en memoria aunque el navegador bloquee localStorage.
    return false;
  }
}

function notificar(texto) {
  const aviso = $("#mensaje");
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => aviso.hidden = true, 3800);
}

function guardarCambios(texto) {
  const guardado = persistir();
  mostrarReportes();
  if (document.activeElement === document.body) $("#titulo-lista").focus();
  notificar(guardado ? texto : "Sin almacenamiento disponible. El cambio durará hasta recargar la página.");
}

const ejemplos = Array.from(todos("#resultados article"), articulo => {
  const imagen = $(".foto img", articulo);
  const creado = datos.inicio - Number(articulo.dataset.minutos) * 60000;
  return {
    id: articulo.id,
    foto: imagen?.getAttribute("src") || "",
    original: imagen?.dataset.original,
    nombre: $("h2", articulo).textContent,
    tipo: $(".etiqueta", articulo).textContent,
    categoria: articulo.dataset.categoria,
    lugar: $(".lugar", articulo).textContent,
    descripcion: $("details p", articulo).textContent,
    fecha: fechaLocal(creado),
    creado
  };
});

function reportes() {
  return [...datos.propios, ...ejemplos];
}

function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function hace(momento) {
  const minutos = Math.floor((Date.now() - momento) / 60000);
  if (minutos < 1) return "Ahora mismo";
  if (minutos < 60) return "Hace " + minutos + " min";
  if (minutos < 120) return "Hace 1 hora";
  if (minutos < 1440) return "Hace " + Math.floor(minutos / 60) + " horas";
  const dias = Math.floor(minutos / 1440);
  return dias === 1 ? "Hace 1 día" : "Hace " + dias + " días";
}

function coincidencias(de) {
  if (de.resuelto) return [];
  const comunes = ["del", "con", "sin", "los", "las", "una", "por", "para", "unos", "unas"];
  const palabras = texto => normalizar(texto).split(/[^a-z0-9]+/).filter(p => p.length > 2 && !comunes.includes(p));
  const claves = palabras(de.nombre);
  return reportes().filter(otro =>
    !otro.resuelto && otro.tipo !== de.tipo && otro.categoria === de.categoria &&
    palabras(otro.nombre).some(p => claves.includes(p))
  );
}

function cerrarMenu() {
  menu.classList.remove("abierto");
  $("#hamburguesa").setAttribute("aria-expanded", "false");
}

function cambiarVista() {
  const destino = location.hash.slice(1);
  if (destino === "titulo-lista") return;
  seccion = Object.hasOwn(titulos, destino) ? destino : "inicio";
  todos("#menu a").forEach(a => {
    if (a.hash === "#" + seccion) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  for (const id of ["mis-reportes", "guardados", "resueltos"]) {
    document.getElementById(id).hidden = seccion !== id;
  }
  $("#directorio").hidden = seccion !== "inicio";
  $("#titulo-lista").textContent = titulos[seccion];
  $("#seccion").textContent = seccion === "inicio" ? "Reportes del campus" : titulos[seccion];
  cerrarMenu();
  $("#orden").value = "nuevo";
  limpiar();
  window.scrollTo(0, 0);
}

$("#hamburguesa").onclick = () => {
  $("#hamburguesa").setAttribute("aria-expanded", String(menu.classList.toggle("abierto")));
};
document.addEventListener("click", e => {
  if (!e.target.closest("#hamburguesa")) cerrarMenu();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.classList.contains("abierto")) {
    cerrarMenu();
    $("#hamburguesa").focus();
  }
});
todos('a[href^="#"]').forEach(a => a.onclick = () => {
  a.closest("dialog")?.close();
  cerrarMenu();
  if (a.hash === location.hash) {
    cambiarVista();
    $("#titulo-lista").focus({ preventScroll: true });
  }
});
window.addEventListener("hashchange", () => {
  cambiarVista();
  $("#titulo-lista").focus({ preventScroll: true });
});
$(".saltar").onclick = e => {
  e.preventDefault();
  cerrarMenu();
  $("#titulo-lista").focus();
};
menu.addEventListener("focusout", e => {
  if (e.relatedTarget && !menu.contains(e.relatedTarget)) cerrarMenu();
});

function abrir(id) {
  const actual = $("dialog[open]");
  if (actual) actual.close();
  $("#mensaje").hidden = true;
  const ventana = document.getElementById(id);
  ventana.showModal();
  ventana.scrollTop = 0;
}

todos("dialog").forEach(ventana => {
  $(".cerrar", ventana).onclick = () => ventana.close();
  ventana.addEventListener("click", e => {
    const rect = ventana.getBoundingClientRect();
    if (e.target === ventana && (e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom)) ventana.close();
  });
});

todos("[data-abrir]").forEach(boton => {
  boton.onclick = () => boton.dataset.abrir === "nuevo" ? nuevoReporte() : abrir(boton.dataset.abrir);
});

function obtenerResultados() {
  const palabras = normalizar(buscador.value).split(/\s+/);
  const lista = reportes().filter(r => {
    if (seccion === "inicio" && r.resuelto) return false;
    if (seccion === "mis-reportes" && !r.propio) return false;
    if (seccion === "guardados" && !datos.guardados.includes(r.id)) return false;
    if (seccion === "resueltos" && !r.resuelto) return false;
    if (criterios.categoria && r.categoria !== criterios.categoria) return false;
    if (criterios.lugar && r.lugar !== criterios.lugar) return false;
    if (criterios.desde && r.fecha < criterios.desde) return false;
    if (criterios.hasta && r.fecha > criterios.hasta) return false;
    const texto = normalizar([r.nombre, r.categoria, r.lugar, r.descripcion].join(" "));
    return palabras.every(p => texto.includes(p));
  });

  const orden = $("#orden").value;
  if (orden === "nombre") return lista.sort((a,b) => a.nombre.localeCompare(b.nombre, "es"));
  return lista.sort((a,b) => orden === "viejo" ? a.creado - b.creado : b.creado - a.creado);
}

function limpiar() {
  tipo = "Todos";
  busqueda.reset();
  criterios = {};
  mostrarReportes();
}

function mostrarReportes() {
  const disponibles = obtenerResultados();
  const lista = disponibles.filter(r => tipo === "Todos" || r.tipo === tipo);
  todos("[data-tipo]").forEach(b => {
    const grupo = b.dataset.tipo;
    b.setAttribute("aria-pressed", String(grupo === tipo));
    $("span", b).textContent = grupo === "Todos" ? disponibles.length :
      disponibles.filter(r => r.tipo === grupo).length;
  });
  const contenedor = $("#resultados");
  contenedor.replaceChildren(...lista.map(crearTarjeta));
  $("#avisos").classList.toggle("pendiente", datos.pendientes);
  $("#avisos").setAttribute("aria-label", datos.pendientes ? "Notificaciones nuevas" : "Notificaciones");
  const cantidad = Object.values(criterios).filter(Boolean).length;
  $("#filtrar").classList.toggle("seleccionado", Boolean(criterios.desde || criterios.hasta));
  const filtrado = Boolean(buscador.value.trim() || cantidad || tipo !== "Todos");
  const total = lista.length + (lista.length === 1 ? " reporte" : " reportes");
  $("#anuncio").textContent = total;
  $("#resumen").hidden = !cantidad && !buscador.value.trim();
  const { desde, hasta } = criterios;
  const fechas = [desde && "Desde " + desde, hasta && "Hasta " + hasta];
  $("#resumen span").textContent = [total, ...fechas.filter(Boolean)].join(" · ");
  $("#vacio").hidden = lista.length > 0;
  if (lista.length) return;
  const propios = seccion === "mis-reportes";
  if (!filtrado && seccion === "resueltos") {
    $("#vacio h2").textContent = "No hay reportes resueltos";
    $("#vacio p").textContent = "Cuando recuperes un objeto, abre tu reporte y márcalo como resuelto.";
    $("#vacio button").textContent = "Ver mis reportes";
    $("#vacio button").onclick = () => location.hash = "mis-reportes";
    return;
  }
  $("#vacio h2").textContent = filtrado ? "Sin resultados" : propios ? "Todavía no tienes reportes" : "Aún no has guardado reportes";
  $("#vacio p").textContent = filtrado ? "Prueba con otro nombre o cambia los filtros." :
    propios ? "Registra un objeto perdido o encontrado para verlo aquí." : "Pulsa el marcador de una tarjeta para consultarla después.";
  const accion = $("#vacio button");
  accion.textContent = filtrado ? "Limpiar búsqueda" : propios ? "Reportar objeto" : "Explorar reportes";
  accion.onclick = filtrado ? limpiar : propios ? () => nuevoReporte() : () => location.hash = "inicio";
}

buscador.addEventListener("input", mostrarReportes);
$("#buscador").onsubmit = e => {
  e.preventDefault();
  mostrarReportes();

};
$("#orden").onchange = mostrarReportes;
$("[data-limpiar]").onclick = limpiar;
todos("[data-tipo]").forEach(boton => {
  boton.onclick = () => {
    tipo = boton.dataset.tipo;
    mostrarReportes();
  };
});

for (const campo of ["categoria", "lugar"]) {
  const selector = busqueda.elements[campo];
  for (const opcion of selector.options) {
    if (opcion.value) formulario.elements[campo].add(opcion.cloneNode(true));
  }
  selector.onchange = () => {
    criterios[campo] = selector.value;
    mostrarReportes();
  };
}

$("#filtrar").onclick = () => {
  filtros.reset();
  filtros.elements.desde.value = criterios.desde || "";
  filtros.elements.hasta.value = criterios.hasta || "";
  filtros.elements.hasta.setCustomValidity("");
  abrir("filtros");
};
filtros.oninput = filtros.onreset = () => filtros.elements.hasta.setCustomValidity("");
filtros.onsubmit = e => {
  e.preventDefault();
  const valores = Object.fromEntries(new FormData(filtros));
  if (valores.desde && valores.hasta && valores.desde > valores.hasta) {
    filtros.elements.hasta.setCustomValidity("La fecha final debe ser igual o posterior a la inicial.");
    filtros.reportValidity();
    return;
  }
  Object.assign(criterios, valores);
  $("#filtros").close();
  mostrarReportes();
};

function ponerImagen(nodo, r, indice = 0) {
  $("img", nodo)?.remove();
  nodo.classList.toggle("sin-imagen", !r.foto);
  if (r.foto) {
    const imagen = document.createElement("img");
    imagen.alt = r.nombre;
    imagen.onerror = () => {
      imagen.parentElement?.classList.add("sin-imagen");
      imagen.remove();
    };
    if (indice === 0) imagen.fetchPriority = "high";
    else imagen.loading = "lazy";
    imagen.src = r.foto;
    nodo.prepend(imagen);
  }
  const estado = r.resuelto ? "Resuelto" : r.tipo;
  const etiqueta = $(".etiqueta", nodo);
  etiqueta.textContent = estado;
  etiqueta.className = "etiqueta " + estado.toLowerCase();
}

function guardarFavorito(r) {
  const yaGuardado = datos.guardados.includes(r.id);
  if (yaGuardado) datos.guardados = datos.guardados.filter(id => id !== r.id);
  else datos.guardados.push(r.id);
  guardarCambios(yaGuardado ? "Se quitó de Guardados" : "Reporte guardado");
}

function crearTarjeta(r, indice) {
  const nodo = $("#tarjeta").content.firstElementChild.cloneNode(true);
  ponerImagen($(".foto", nodo), r, indice);
  const ver = $(".ver", nodo);
  $("h2", nodo).textContent = r.nombre;
  $(".texto", ver).textContent = " de " + r.nombre + " · " + r.tipo;
  ver.onclick = () => verDetalle(r);
  $(".lugar", nodo).textContent = r.lugar;
  const tiempo = document.createElement("time");
  $(".tiempo", nodo).append(tiempo);
  tiempo.dateTime = new Date(r.creado).toISOString();
  tiempo.textContent = hace(r.creado);
  tiempo.title = new Date(r.creado).toLocaleString("es-EC");

  const boton = $(".guardar", nodo);
  const guardado = datos.guardados.includes(r.id);
  boton.setAttribute("aria-pressed", String(guardado));
  boton.setAttribute("aria-label", "Guardar en favoritos · " + r.nombre);

  boton.dataset.id = r.id;
  boton.onclick = () => {
    guardarFavorito(r);
    const siguiente = Array.from(todos(".guardar")).find(b => b.dataset.id === r.id);
    (siguiente || $("#titulo-lista")).focus();
  };
  return nodo;
}

function boton(texto, clase, accion) {
  const b = document.createElement("button");
  b.textContent = texto;
  b.className = clase;
  b.onclick = accion;
  return b;
}

function verDetalle(r) {
  $("#td").textContent = r.nombre;
  ponerImagen($("#detalle .foto"), { ...r, foto: r.original || r.foto });
  const fecha = new Date(r.fecha + "T12:00:00").toLocaleDateString("es-EC", { dateStyle: "medium" });
  $("#detalle .subtitulo").textContent = [r.lugar, fecha, r.hora, r.categoria].filter(Boolean).join(" · ");
  $("#texto-detalle").textContent = r.descripcion;
  const panel = $("#coincidencias");
  panel.replaceChildren();
  const similares = coincidencias(r);
  if (similares.length) {
    const titulo = document.createElement("h3");
    titulo.textContent = "Posibles coincidencias";
    panel.append(titulo);
    similares.forEach(s => panel.append(boton(s.nombre + " · " + s.lugar, "fila-aviso", () => verDetalle(s))));
  }
  const acciones = $("#acciones-detalle");
  acciones.replaceChildren();
  if (r.propio) {
    acciones.append(boton("Eliminar", "enlace eliminar", () => eliminar(r)));
    acciones.append(boton(r.resuelto ? "Reabrir reporte" : "Marcar como resuelto", "boton primario", () => {
      r.resuelto = !r.resuelto;
      $("#detalle").close();
      guardarCambios(r.resuelto ? "Reporte resuelto. Lo verás en Mis reportes." : "Reporte reabierto");
    }));
  } else {
    const guardado = datos.guardados.includes(r.id);
    acciones.append(boton(guardado ? "Quitar de guardados" : "Guardar", "enlace", () => {
      $("#detalle").close();
      guardarFavorito(r);
    }));
    acciones.append(boton(r.tipo === "Perdido" ? "Lo encontré" : "Lo perdí", "boton primario", () => nuevoReporte(r)));
  }
  abrir("detalle");
}

function eliminar(r) {
  abrir("confirmar");
  $("#confirmar .cancelar").onclick = () => verDetalle(r);
  $("#confirmar .peligro").onclick = () => {
    datos.propios = datos.propios.filter(otro => otro.id !== r.id);
    datos.guardados = datos.guardados.filter(id => id !== r.id);
    $("#confirmar").close();
    guardarCambios("Reporte eliminado");
  };
}

$("#avisos").onclick = () => {
  datos.pendientes = false;
  persistir();
  $("#avisos").classList.remove("pendiente");
  $("#avisos").setAttribute("aria-label", "Notificaciones");
  const lista = $("#lista-avisos");
  lista.replaceChildren();
  for (const r of datos.propios) {
    const cantidad = coincidencias(r).length;
    if (cantidad) lista.append(boton(r.nombre + (cantidad === 1 ? " · 1 posible coincidencia" :
      " · " + cantidad + " posibles coincidencias"), "fila-aviso", () => verDetalle(r)));
  }
  if (!lista.childElementCount) {
    const p = document.createElement("p");
    p.textContent = "Aquí aparecerán las posibles coincidencias de tus reportes activos.";
    lista.append(p);
  }
  lista.append(boton("Conoce cómo funciona FindU", "fila-aviso", () => abrir("guia")));
  abrir("notificaciones");
};

function nuevoReporte(referencia) {
  formulario.reset();
  const campos = formulario.elements;
  campos.fecha.value = campos.fecha.max = fechaLocal(Date.now());
  if (referencia) {
    campos.tipo.value = referencia.tipo === "Perdido" ? "Encontrado" : "Perdido";
    campos.nombre.value = referencia.nombre;
    campos.categoria.value = referencia.categoria;
    campos.lugar.value = referencia.lugar;
  }
  $(".error", formulario).textContent = "";
  abrir("nuevo");
}

async function leerFoto(archivo) {
  if (!archivo || !archivo.size) return "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type) || archivo.size > 10 * 1024 * 1024) {
    throw new Error("Selecciona una foto JPG, PNG o WebP de hasta 10 MB.");
  }
  const url = URL.createObjectURL(archivo);
  try {
    const foto = new Image();
    foto.src = url;
    await foto.decode();
    const lienzo = document.createElement("canvas");
    const escala = Math.min(1, 880 / Math.max(foto.naturalWidth, foto.naturalHeight));
    lienzo.width = Math.max(1, Math.round(foto.naturalWidth * escala));
    lienzo.height = Math.max(1, Math.round(foto.naturalHeight * escala));
    const ctx = lienzo.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL("image/jpeg", .8);
  } catch {
    throw new Error("No se pudo leer la imagen. Prueba con otra foto.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

formulario.onsubmit = async e => {
  e.preventDefault();
  const envio = $(".primario", formulario);
  const error = $(".error", formulario);
  const r = Object.fromEntries(new FormData(formulario));
  r.nombre = r.nombre.trim();
  r.descripcion = r.descripcion.trim();
  if (!r.nombre || !r.descripcion) {
    error.textContent = "Completa el nombre y la descripción del objeto.";
    return;
  }
  envio.disabled = true;
  try {
    r.foto = await leerFoto(r.foto);
    if (!$("#nuevo").open) return;
    r.creado = Date.now();
    r.id = "local-" + r.creado;
    r.propio = true;
    datos.propios.unshift(r);
    const cantidad = coincidencias(r).length;
    if (cantidad) datos.pendientes = true;
    $("#nuevo").close();
    if (seccion === "guardados" || seccion === "resueltos") location.hash = "mis-reportes";
    limpiar();
    $("#orden").value = "nuevo";
    guardarCambios(cantidad ? "Reporte creado. Revisa las coincidencias en la campana." : "Reporte guardado en Mis reportes");
    $("#resultados .ver")?.focus();
  } catch (fallo) {
    error.textContent = fallo.message;
  } finally {
    envio.disabled = false;
  }
};

const movil = window.matchMedia("(max-width: 650px)");
function adaptarEtiquetas() {
  const corto = movil.matches;
  buscador.placeholder = corto ? "Buscar un objeto..." : "Buscar por objeto, marca o lugar...";
  busqueda.elements.categoria.options[0].text = corto ? "Categoría" : "Todas las categorías";
  busqueda.elements.lugar.options[0].text = corto ? "Ubicación" : "Todas las ubicaciones";
}
movil.addEventListener("change", adaptarEtiquetas);
adaptarEtiquetas();

const escudo = $(".escudo");
escudo.onerror = () => escudo.remove();
if (escudo.complete && !escudo.naturalWidth) escudo.remove();

persistir();
cambiarVista();
