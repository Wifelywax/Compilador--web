// Definición de las 8 fases del compilador
const FASES = [
  { id: "preprocesamiento", num: 1, nombre: "1. Preproc.",      color: "#38bdf8" },
  { id: "lexico",           num: 2, nombre: "2. Léxico",        color: "#a78bfa" },
  { id: "sintactico",       num: 3, nombre: "3. Sintáctico",    color: "#f472b6" },
  { id: "semantico",        num: 4, nombre: "4. Semántico",     color: "#fb923c" },
  { id: "intermedio",       num: 5, nombre: "5. Intermedio",    color: "#facc15" },
  { id: "optimizacion",     num: 6, nombre: "6. Optimización",  color: "#4ade80" },
  { id: "objeto",           num: 7, nombre: "7. Objeto",        color: "#2dd4bf" },
  { id: "ejecucion",        num: 8, nombre: "8. Ejecución",     color: "#00e5ff" }
];

let faseActiva = FASES[0].id;

const resultadosFases = {
  preprocesamiento: null,
  lexico: null,
  sintactico: null
};

// Estado de la animación del AFD (Fase 2)
let afdPasoActual = -1;
let afdTimer = null;

function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escribirConsola(mensaje, tipo = "info") {
  const consola = document.getElementById("consola-salida");
  const linea = document.createElement("div");
  linea.className = `log-${tipo}`;
  const hora = new Date().toLocaleTimeString();
  linea.textContent = `[${hora}] ${mensaje}`;
  consola.appendChild(linea);
  consola.scrollTop = consola.scrollHeight;
}

function dibujarPestanas() {
  const barra = document.getElementById("barra-pestanas");
  barra.innerHTML = "";
  FASES.forEach(fase => {
    const btn = document.createElement("button");
    btn.className = "pestana" + (fase.id === faseActiva ? " activa" : "");
    btn.style.setProperty("--color-fase", fase.color);
    btn.textContent = fase.nombre;
    btn.title = fase.nombre;
    btn.addEventListener("click", () => seleccionarFase(fase.id));
    barra.appendChild(btn);
  });
}

function seleccionarFase(idFase) {
  detenerAnimacionAFD();
  faseActiva = idFase;
  dibujarPestanas();
  renderizarContenidoFase();
}

function renderizarContenidoFase() {
  const fase = FASES.find(f => f.id === faseActiva);
  const contenedor = document.getElementById("contenido-fase");

  if (faseActiva === "preprocesamiento") {
    renderizarFasePreprocesamiento(contenedor, fase);
    return;
  }
  if (faseActiva === "lexico") {
    renderizarFaseLexico(contenedor, fase);
    return;
  }
  if (faseActiva === "sintactico") {
    renderizarFaseSintactico(contenedor, fase);
    return;
  }

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">
      Fase ${fase.num}: ${fase.nombre.replace(/^\d+\.\s*/, "")}
    </h2>
    <p class="placeholder">Panel listo. Se conectará al backend en su tarea correspondiente.</p>
  `;
}

// ---------- FASE 1: PREPROCESAMIENTO ----------

function renderizarFasePreprocesamiento(contenedor, fase) {
  const datos = resultadosFases.preprocesamiento;
  if (!datos) {
    contenedor.innerHTML = `
      <h2 class="titulo-fase" style="color: ${fase.color};">Fase 1: Preprocesamiento</h2>
      <p class="placeholder">Presiona <strong>Compilar</strong> para limpiar comentarios, líneas vacías y espacios sobrantes.</p>
    `;
    return;
  }

  const est = datos.estadisticas;
  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 1: Preprocesamiento</h2>
    <div class="tarjetas-metricas">
      <div class="metrica"><span>Líneas origen</span><strong>${est.lineas_originales}</strong></div>
      <div class="metrica"><span>Líneas limpias</span><strong>${est.lineas_resultado}</strong></div>
      <div class="metrica"><span>Comentarios quitados</span><strong>${est.comentarios_eliminados}</strong></div>
      <div class="metrica"><span>Vacías quitadas</span><strong>${est.lineas_vacias_eliminadas}</strong></div>
      <div class="metrica"><span>Espacios reducidos</span><strong>${est.espacios_reducidos}</strong></div>
    </div>
    <div class="comparador-doble">
      <div class="caja-codigo">
        <div class="cabecera-caja">ANTES (Código fuente del editor)</div>
        <pre class="pre-codigo">${escaparHtml(datos.antes || "(vacío)")}</pre>
      </div>
      <div class="caja-codigo">
        <div class="cabecera-caja">DESPUÉS (Listo para Fase 2: Léxico)</div>
        <pre class="pre-codigo codigo-limpio">${escaparHtml(datos.despues || "(vacío)")}</pre>
      </div>
    </div>
  `;
}

// ---------- FASE 2: LÉXICO (AFD ANIMADO) ----------

function detenerAnimacionAFD() {
  if (afdTimer) {
    clearInterval(afdTimer);
    afdTimer = null;
  }
}

function construirDiagramaAFD(tabla) {
  const pos = {
    q0:    { x: 75,  y: 120 },
    q1:    { x: 205, y: 55  },
    q2:    { x: 335, y: 55  },
    q3:    { x: 465, y: 55  },
    q4:    { x: 595, y: 55  },
    q5:    { x: 250, y: 185 },
    q_err: { x: 465, y: 185 }
  };

  let aristasSvg = "";
  const trans = tabla.transiciones;

  Object.keys(trans).forEach(origen => {
    Object.entries(trans[origen]).forEach(([clase, destino]) => {
      if (!destino || !pos[origen] || !pos[destino]) return;
      const p1 = pos[origen];
      const p2 = pos[destino];
      const idArista = `arista-${origen}-${destino}-${clase}`;

      if (origen === destino) {
        const cx = p1.x;
        const cy = p1.y - 26;
        aristasSvg += `
          <g class="afd-arista" id="${idArista}">
            <path d="M ${cx - 10} ${cy} C ${cx - 28} ${cy - 34}, ${cx + 28} ${cy - 34}, ${cx + 10} ${cy}" fill="none" marker-end="url(#flecha-afd)"/>
            <text x="${cx}" y="${cy - 28}" text-anchor="middle">${clase}</text>
          </g>
        `;
      } else {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy) || 1;
        const r = 27;
        const x1 = p1.x + (dx / dist) * r;
        const y1 = p1.y + (dy / dist) * r;
        const x2 = p2.x - (dx / dist) * (r + 4);
        const y2 = p2.y - (dy / dist) * (r + 4);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 - 7;
        aristasSvg += `
          <g class="afd-arista" id="${idArista}">
            <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#flecha-afd)"/>
            <text x="${mx}" y="${my}" text-anchor="middle">${clase}</text>
          </g>
        `;
      }
    });
  });

  let nodosSvg = "";
  Object.entries(tabla.estados).forEach(([id, info]) => {
    const p = pos[id];
    if (!p) return;
    nodosSvg += `
      <g class="afd-nodo ${id === "q_err" ? "nodo-error" : ""}" id="nodo-${id}">
        <circle cx="${p.x}" cy="${p.y}" r="25" class="circulo-ext"/>
        ${info.aceptacion ? `<circle cx="${p.x}" cy="${p.y}" r="20" class="circulo-int"/>` : ""}
        <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" class="texto-estado">${id}</text>
        <text x="${p.x}" y="${p.y + 39}" text-anchor="middle" class="subtexto-estado">${info.token || "Inicio"}</text>
      </g>
    `;
  });

  return `
    <svg viewBox="0 0 670 240" class="svg-afd" aria-label="Diagrama AFD">
      <defs>
        <marker id="flecha-afd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#8b5cf6"/>
        </marker>
      </defs>
      ${aristasSvg}
      ${nodosSvg}
    </svg>
  `;
}

function actualizarVisualAFD() {
  const datos = resultadosFases.lexico;
  if (!datos) return;
  const pasos = datos.pasos;

  document.querySelectorAll(".afd-nodo.activo").forEach(n => n.classList.remove("activo"));
  document.querySelectorAll(".afd-arista.activa").forEach(a => a.classList.remove("activa"));

  const visor = document.getElementById("afd-visor-paso");
  if (!visor) return;

  if (afdPasoActual < 0 || afdPasoActual >= pasos.length) {
    document.getElementById("nodo-q0")?.classList.add("activo");
    visor.textContent = `Paso 0 / ${pasos.length} — Listo en estado inicial q0.`;
    return;
  }

  const p = pasos[afdPasoActual];
  document.getElementById(`nodo-${p.hacia}`)?.classList.add("activo");
  document.getElementById(`arista-${p.desde}-${p.hacia}-${p.clase}`)?.classList.add("activa");

  visor.innerHTML = `
    <strong>Paso ${afdPasoActual + 1} / ${pasos.length}</strong> ·
    Línea ${p.linea}, Col ${p.col} ·
    Carácter: <code>${escaparHtml(p.char === " " ? "␣" : p.char)}</code> (${p.clase}) ·
    <code>${p.desde} → ${p.hacia}</code> ·
    <span class="accion-afd">${escaparHtml(p.accion)}</span>
  `;
}

function renderizarFaseLexico(contenedor, fase) {
  const datos = resultadosFases.lexico;
  if (!datos) {
    contenedor.innerHTML = `
      <h2 class="titulo-fase" style="color: ${fase.color};">Fase 2: Análisis Léxico (AFD)</h2>
      <p class="placeholder">Presiona <strong>Compilar</strong> para ejecutar el autómata finito determinista y ver los tokens.</p>
    `;
    return;
  }

  const tokensVisibles = datos.tokens.filter(t => t.tipo !== "FIN_LINEA");
  const filasTrans = Object.entries(datos.tabla.transiciones).map(([est, mapa]) => {
    const info = datos.tabla.estados[est];
    const celdas = datos.tabla.clases.map(c => `<td>${mapa[c] || "—"}</td>`).join("");
    return `<tr><td><strong>${est}</strong></td>${celdas}<td>${info.token || "—"}</td></tr>`;
  }).join("");

  const filasTokens = tokensVisibles.map((t, idx) => `
    <tr class="${t.tipo === "ERROR" ? "fila-token-error" : ""}">
      <td>${idx + 1}</td>
      <td><span class="badge-token tok-${t.tipo.toLowerCase()}">${t.tipo}</span></td>
      <td><code>${escaparHtml(t.lexema)}</code></td>
      <td>L${t.linea}:C${t.columna}</td>
    </tr>
  `).join("");

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 2: Análisis Léxico (AFD)</h2>

    <div class="tarjetas-metricas">
      <div class="metrica"><span>Tokens</span><strong>${tokensVisibles.length}</strong></div>
      <div class="metrica"><span>Pasos AFD</span><strong>${datos.pasos.length}</strong></div>
      <div class="metrica"><span>Errores léxicos</span><strong style="color:${datos.errores.length ? "var(--rojo-err)" : "var(--verde-ok)"}">${datos.errores.length}</strong></div>
    </div>

    <div class="caja-afd">
      <div class="cabecera-caja">
        <span>DIAGRAMA AFD (generado desde la tabla de transiciones)</span>
        <div class="controles-afd">
          <button id="btn-afd-play" class="btn-mini">▶ Reproducir</button>
          <button id="btn-afd-paso" class="btn-mini">⏭ Paso</button>
          <button id="btn-afd-reset" class="btn-mini">↺ Reiniciar</button>
        </div>
      </div>
      ${construirDiagramaAFD(datos.tabla)}
      <div id="afd-visor-paso" class="afd-visor-paso"></div>
    </div>

    <div class="comparador-doble" style="margin-top: 10px;">
      <div class="caja-codigo">
        <div class="cabecera-caja">TABLA DE TRANSICIONES</div>
        <div class="scroll-tabla">
          <table class="tabla-fase">
            <thead>
              <tr><th>Estado</th><th>DÍGITO</th><th>SIGNO</th><th>ESPACIO</th><th>OTRO</th><th>Emite</th></tr>
            </thead>
            <tbody>${filasTrans}</tbody>
          </table>
        </div>
      </div>

      <div class="caja-codigo">
        <div class="cabecera-caja">TOKENS GENERADOS (${tokensVisibles.length})</div>
        <div class="scroll-tabla">
          <table class="tabla-fase">
            <thead>
              <tr><th>#</th><th>Tipo</th><th>Lexema</th><th>Pos</th></tr>
            </thead>
            <tbody>${filasTokens}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  actualizarVisualAFD();

  document.getElementById("btn-afd-paso").addEventListener("click", () => {
    detenerAnimacionAFD();
    if (afdPasoActual < datos.pasos.length - 1) {
      afdPasoActual += 1;
      actualizarVisualAFD();
    }
  });

  document.getElementById("btn-afd-reset").addEventListener("click", () => {
    detenerAnimacionAFD();
    afdPasoActual = -1;
    actualizarVisualAFD();
  });

  const btnPlay = document.getElementById("btn-afd-play");
  btnPlay.addEventListener("click", () => {
    if (afdTimer) {
      detenerAnimacionAFD();
      btnPlay.textContent = "▶ Reproducir";
      return;
    }
    if (afdPasoActual >= datos.pasos.length - 1) afdPasoActual = -1;
    btnPlay.textContent = "⏸ Pausar";
    afdTimer = setInterval(() => {
      if (afdPasoActual < datos.pasos.length - 1) {
        afdPasoActual += 1;
        actualizarVisualAFD();
      } else {
        detenerAnimacionAFD();
        btnPlay.textContent = "▶ Reproducir";
      }
    }, 180);
  });
}

// ---------- FASE 3: SINTÁCTICO (GRAMÁTICA + ÁRBOL DESPLEGABLE) ----------

function construirHtmlArbol(nodo, abiertoPorDefecto = false) {
  const tieneHijos = Array.isArray(nodo.hijos) && nodo.hijos.length > 0;
  const claseTipo = `nodo-${nodo.tipo.toLowerCase()}`;
  const etiqueta = `
    <span class="etiqueta-nodo ${claseTipo}">${escaparHtml(nodo.tipo)}</span>
    ${nodo.valor !== undefined ? `<span class="valor-nodo">${escaparHtml(nodo.valor)}</span>` : ""}
    ${nodo.linea ? `<span class="linea-nodo">L${nodo.linea}</span>` : ""}
  `;

  if (!tieneHijos) {
    return `<div class="hoja-arbol">${etiqueta}</div>`;
  }

  const hijosHtml = nodo.hijos.map(h => construirHtmlArbol(h, false)).join("");
  return `
    <details class="rama-arbol" ${abiertoPorDefecto ? "open" : ""}>
      <summary>${etiqueta}</summary>
      <div class="hijos-arbol">${hijosHtml}</div>
    </details>
  `;
}

function renderizarFaseSintactico(contenedor, fase) {
  const datos = resultadosFases.sintactico;
  if (!datos) {
    contenedor.innerHTML = `
      <h2 class="titulo-fase" style="color: ${fase.color};">Fase 3: Análisis Sintáctico</h2>
      <p class="placeholder">Presiona <strong>Compilar</strong> para generar el árbol sintáctico con el parser descendente recursivo.</p>
    `;
    return;
  }

  const totalDatos = datos.lineas.filter(l => l.clase === "DATO").length;
  const totalInst = datos.lineas.filter(l => l.clase === "INSTRUCCION").length;

  const erroresHtml = datos.errores.length
    ? `<div class="caja-errores">${datos.errores.map(e => `<div>• <strong>Línea ${e.linea}:</strong> ${escaparHtml(e.mensaje)}</div>`).join("")}</div>`
    : "";

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 3: Análisis Sintáctico (Descendente Recursivo)</h2>

    <div class="tarjetas-metricas">
      <div class="metrica"><span>Datos</span><strong>${totalDatos}</strong></div>
      <div class="metrica"><span>Instrucciones</span><strong>${totalInst}</strong></div>
      <div class="metrica"><span>Errores sintácticos</span><strong style="color:${datos.errores.length ? "var(--rojo-err)" : "var(--verde-ok)"}">${datos.errores.length}</strong></div>
    </div>

    ${erroresHtml}

    <div class="caja-codigo" style="margin-bottom: 10px;">
      <div class="cabecera-caja">GRAMÁTICA LIBRE DE CONTEXTO (BNF)</div>
      <pre class="pre-codigo codigo-limpio" style="max-height: 155px;">${escaparHtml(datos.gramatica)}</pre>
    </div>

    <div class="caja-codigo">
      <div class="cabecera-caja">
        <span>ÁRBOL SINTÁCTICO DESPLEGABLE</span>
        <div class="controles-afd">
          <button id="btn-arbol-abrir" class="btn-mini">Expandir todo</button>
          <button id="btn-arbol-cerrar" class="btn-mini">Colapsar todo</button>
        </div>
      </div>
      <div id="contenedor-arbol" class="contenedor-arbol">
        ${construirHtmlArbol(datos.arbol, true)}
      </div>
    </div>
  `;

  document.getElementById("btn-arbol-abrir").addEventListener("click", () => {
    document.querySelectorAll("#contenedor-arbol details").forEach(d => d.open = true);
  });
  document.getElementById("btn-arbol-cerrar").addEventListener("click", () => {
    const todos = document.querySelectorAll("#contenedor-arbol details");
    todos.forEach((d, idx) => d.open = (idx === 0));
  });
}

// ---------- PIPELINE DE COMPILACIÓN ----------

async function compilarTodo() {
  detenerAnimacionAFD();
  if (typeof materializarFantasmas === "function") {
    materializarFantasmas();
  }

  const fuente = typeof generarCodigoFuente === "function" ? generarCodigoFuente() : "";
  escribirConsola("Iniciando compilación...", "info");

  try {
    // Fase 1: Preprocesamiento
    const r1 = await fetch("/api/preprocesar", {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: fuente
    });
    const d1 = await r1.json();
    resultadosFases.preprocesamiento = d1;
    if (!d1.ok) {
      escribirConsola(`Error en Preprocesamiento: ${d1.error || "desconocido"}`, "error");
      renderizarContenidoFase();
      return;
    }
    escribirConsola(`Fase 1 (Preprocesamiento) OK: ${d1.estadisticas.lineas_resultado} líneas limpias.`, "ok");

    // Fase 2: Léxico
    const r2 = await fetch("/api/analizar-lexico", {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: fuente
    });
    const d2 = await r2.json();
    resultadosFases.lexico = d2;
    afdPasoActual = -1;

    if (!d2.ok) {
      d2.errores.forEach(e => escribirConsola(`Error léxico: ${e.mensaje}`, "error"));
      escribirConsola("Compilación detenida en Fase 2 (Léxico).", "error");
      seleccionarFase("lexico");
      return;
    }
    const cantTokens = d2.tokens.filter(t => t.tipo !== "FIN_LINEA").length;
    escribirConsola(`Fase 2 (Léxico) OK: ${cantTokens} tokens reconocidos en ${d2.pasos.length} pasos.`, "ok");

    // Fase 3: Sintáctico
    const r3 = await fetch("/api/analizar-sintactico", {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: fuente
    });
    const d3 = await r3.json();
    resultadosFases.sintactico = d3;

    if (!d3.ok) {
      d3.errores.forEach(e => escribirConsola(`Error sintáctico (L${e.linea}): ${e.mensaje}`, "error"));
      escribirConsola("Compilación detenida en Fase 3 (Sintáctico).", "error");
      seleccionarFase("sintactico");
      return;
    }
    escribirConsola(`Fase 3 (Sintáctico) OK: ${d3.lineas.length} nodos construidos en el árbol.`, "ok");

    renderizarContenidoFase();
  } catch (err) {
    escribirConsola("Error de conexión con el servidor Python.", "error");
  }
}

async function verificarServidor() {
  const led = document.getElementById("led-estado");
  try {
    const resp = await fetch("/api/info");
    const datos = await resp.json();
    led.classList.add("activo");
    escribirConsola(`Servidor conectado (${datos.nombre} en ${datos.lenguaje}, ${datos.fases} fases).`, "ok");
  } catch (err) {
    escribirConsola("No se pudo conectar con el servidor Python.", "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  dibujarPestanas();
  seleccionarFase(FASES[0].id);
  verificarServidor();

  document.getElementById("btn-compilar").addEventListener("click", compilarTodo);
  document.getElementById("btn-limpiar-consola").addEventListener("click", () => {
    document.getElementById("consola-salida").innerHTML = "";
  });
});