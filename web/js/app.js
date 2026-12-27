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
  sintactico: null,
  semantico: null,
  intermedio: null,
  optimizacion: null,
  objeto: null,
  ejecucion: null
};

// Estado animación AFD (Fase 2)
let afdPasoActual = -1;
let afdTimer = null;

// Estado ejecución visual en RAM (Fase 8 / Tarea 11)
let entradasUsuario = "3, 4, -6, 8";
let usarOptimizado = true;
let vmPasoActual = -1;
let vmTimer = null;
let vmVelocidadMs = 450;
let vmMemoriaViva = {};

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
  pausarEjecucionVisual();
  faseActiva = idFase;
  dibujarPestanas();
  renderizarContenidoFase();
}

function renderizarContenidoFase() {
  const fase = FASES.find(f => f.id === faseActiva);
  const contenedor = document.getElementById("contenido-fase");

  if (faseActiva === "preprocesamiento") { renderizarFasePreprocesamiento(contenedor, fase); return; }
  if (faseActiva === "lexico")           { renderizarFaseLexico(contenedor, fase); return; }
  if (faseActiva === "sintactico")       { renderizarFaseSintactico(contenedor, fase); return; }
  if (faseActiva === "semantico")        { renderizarFaseSemantico(contenedor, fase); return; }
  if (faseActiva === "intermedio")       { renderizarFaseIntermedio(contenedor, fase); return; }
  if (faseActiva === "optimizacion")     { renderizarFaseOptimizacion(contenedor, fase); return; }
  if (faseActiva === "objeto")           { renderizarFaseObjeto(contenedor, fase); return; }
  if (faseActiva === "ejecucion")        { renderizarFaseEjecucion(contenedor, fase); return; }
}

// ---------- FASE 1: PREPROCESAMIENTO ----------

function renderizarFasePreprocesamiento(contenedor, fase) {
  const datos = resultadosFases.preprocesamiento;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 1: Preprocesamiento</h2><p class="placeholder">Presiona <strong>Compilar</strong> para limpiar comentarios, líneas vacías y espacios sobrantes.</p>`;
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
      <div class="caja-codigo"><div class="cabecera-caja">ANTES (Código fuente del editor)</div><pre class="pre-codigo">${escaparHtml(datos.antes || "(vacío)")}</pre></div>
      <div class="caja-codigo"><div class="cabecera-caja">DESPUÉS (Listo para Fase 2: Léxico)</div><pre class="pre-codigo codigo-limpio">${escaparHtml(datos.despues || "(vacío)")}</pre></div>
    </div>
  `;
}

// ---------- FASE 2: LÉXICO (AFD ANIMADO) ----------

function detenerAnimacionAFD() {
  if (afdTimer) { clearInterval(afdTimer); afdTimer = null; }
}

function construirDiagramaAFD(tabla) {
  const pos = {
    q0: { x: 75, y: 120 }, q1: { x: 205, y: 55 }, q2: { x: 335, y: 55 },
    q3: { x: 465, y: 55 }, q4: { x: 595, y: 55 }, q5: { x: 250, y: 185 }, q_err: { x: 465, y: 185 }
  };
  let aristasSvg = "";
  const trans = tabla.transiciones;

  Object.keys(trans).forEach(origen => {
    Object.entries(trans[origen]).forEach(([clase, destino]) => {
      if (!destino || !pos[origen] || !pos[destino]) return;
      const p1 = pos[origen], p2 = pos[destino];
      const idArista = `arista-${origen}-${destino}-${clase}`;
      if (origen === destino) {
        const cx = p1.x, cy = p1.y - 26;
        aristasSvg += `<g class="afd-arista" id="${idArista}"><path d="M ${cx - 10} ${cy} C ${cx - 28} ${cy - 34}, ${cx + 28} ${cy - 34}, ${cx + 10} ${cy}" fill="none" marker-end="url(#flecha-afd)"/><text x="${cx}" y="${cy - 28}" text-anchor="middle">${clase}</text></g>`;
      } else {
        const dx = p2.x - p1.x, dy = p2.y - p1.y, dist = Math.hypot(dx, dy) || 1, r = 27;
        const x1 = p1.x + (dx / dist) * r, y1 = p1.y + (dy / dist) * r;
        const x2 = p2.x - (dx / dist) * (r + 4), y2 = p2.y - (dy / dist) * (r + 4);
        aristasSvg += `<g class="afd-arista" id="${idArista}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#flecha-afd)"/><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 7}" text-anchor="middle">${clase}</text></g>`;
      }
    });
  });

  let nodosSvg = "";
  Object.entries(tabla.estados).forEach(([id, info]) => {
    const p = pos[id];
    if (!p) return;
    nodosSvg += `<g class="afd-nodo ${id === "q_err" ? "nodo-error" : ""}" id="nodo-${id}"><circle cx="${p.x}" cy="${p.y}" r="25" class="circulo-ext"/>${info.aceptacion ? `<circle cx="${p.x}" cy="${p.y}" r="20" class="circulo-int"/>` : ""}<text x="${p.x}" y="${p.y + 4}" text-anchor="middle" class="texto-estado">${id}</text><text x="${p.x}" y="${p.y + 39}" text-anchor="middle" class="subtexto-estado">${info.token || "Inicio"}</text></g>`;
  });

  return `<svg viewBox="0 0 670 240" class="svg-afd"><defs><marker id="flecha-afd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#8b5cf6"/></marker></defs>${aristasSvg}${nodosSvg}</svg>`;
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
  visor.innerHTML = `<strong>Paso ${afdPasoActual + 1} / ${pasos.length}</strong> · Línea ${p.linea}, Col ${p.col} · Carácter: <code>${escaparHtml(p.char === " " ? "␣" : p.char)}</code> (${p.clase}) · <code>${p.desde} → ${p.hacia}</code> · <span class="accion-afd">${escaparHtml(p.accion)}</span>`;
}

function renderizarFaseLexico(contenedor, fase) {
  const datos = resultadosFases.lexico;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 2: Análisis Léxico (AFD)</h2><p class="placeholder">Presiona <strong>Compilar</strong> para ejecutar el autómata finito determinista.</p>`;
    return;
  }
  const tokensVisibles = datos.tokens.filter(t => t.tipo !== "FIN_LINEA");
  const filasTrans = Object.entries(datos.tabla.transiciones).map(([est, mapa]) => {
    const info = datos.tabla.estados[est];
    const celdas = datos.tabla.clases.map(c => `<td>${mapa[c] || "—"}</td>`).join("");
    return `<tr><td><strong>${est}</strong></td>${celdas}<td>${info.token || "—"}</td></tr>`;
  }).join("");
  const filasTokens = tokensVisibles.map((t, idx) => `<tr class="${t.tipo === "ERROR" ? "fila-token-error" : ""}"><td>${idx + 1}</td><td><span class="badge-token tok-${t.tipo.toLowerCase()}">${t.tipo}</span></td><td><code>${escaparHtml(t.lexema)}</code></td><td>L${t.linea}:C${t.columna}</td></tr>`).join("");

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
      <div class="caja-codigo"><div class="cabecera-caja">TABLA DE TRANSICIONES</div><div class="scroll-tabla"><table class="tabla-fase"><thead><tr><th>Estado</th><th>DÍGITO</th><th>SIGNO</th><th>ESPACIO</th><th>OTRO</th><th>Emite</th></tr></thead><tbody>${filasTrans}</tbody></table></div></div>
      <div class="caja-codigo"><div class="cabecera-caja">TOKENS GENERADOS (${tokensVisibles.length})</div><div class="scroll-tabla"><table class="tabla-fase"><thead><tr><th>#</th><th>Tipo</th><th>Lexema</th><th>Pos</th></tr></thead><tbody>${filasTokens}</tbody></table></div></div>
    </div>
  `;
  actualizarVisualAFD();
  document.getElementById("btn-afd-paso").addEventListener("click", () => { detenerAnimacionAFD(); if (afdPasoActual < datos.pasos.length - 1) { afdPasoActual += 1; actualizarVisualAFD(); } });
  document.getElementById("btn-afd-reset").addEventListener("click", () => { detenerAnimacionAFD(); afdPasoActual = -1; actualizarVisualAFD(); });
  const btnPlay = document.getElementById("btn-afd-play");
  btnPlay.addEventListener("click", () => {
    if (afdTimer) { detenerAnimacionAFD(); btnPlay.textContent = "▶ Reproducir"; return; }
    if (afdPasoActual >= datos.pasos.length - 1) afdPasoActual = -1;
    btnPlay.textContent = "⏸ Pausar";
    afdTimer = setInterval(() => {
      if (afdPasoActual < datos.pasos.length - 1) { afdPasoActual += 1; actualizarVisualAFD(); }
      else { detenerAnimacionAFD(); btnPlay.textContent = "▶ Reproducir"; }
    }, 180);
  });
}

// ---------- FASE 3: SINTÁCTICO ----------

function construirHtmlArbol(nodo, abiertoPorDefecto = false) {
  const tieneHijos = Array.isArray(nodo.hijos) && nodo.hijos.length > 0;
  const claseTipo = `nodo-${nodo.tipo.toLowerCase()}`;
  const etiqueta = `<span class="etiqueta-nodo ${claseTipo}">${escaparHtml(nodo.tipo)}</span>${nodo.valor !== undefined ? `<span class="valor-nodo">${escaparHtml(nodo.valor)}</span>` : ""}${nodo.linea ? `<span class="linea-nodo">L${nodo.linea}</span>` : ""}`;
  if (!tieneHijos) return `<div class="hoja-arbol">${etiqueta}</div>`;
  const hijosHtml = nodo.hijos.map(h => construirHtmlArbol(h, false)).join("");
  return `<details class="rama-arbol" ${abiertoPorDefecto ? "open" : ""}><summary>${etiqueta}</summary><div class="hijos-arbol">${hijosHtml}</div></details>`;
}

function renderizarFaseSintactico(contenedor, fase) {
  const datos = resultadosFases.sintactico;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 3: Análisis Sintáctico</h2><p class="placeholder">Presiona <strong>Compilar</strong> para generar el árbol sintáctico.</p>`;
    return;
  }
  const totalDatos = datos.lineas.filter(l => l.clase === "DATO").length;
  const totalInst = datos.lineas.filter(l => l.clase === "INSTRUCCION").length;
  const erroresHtml = datos.errores.length ? `<div class="caja-errores">${datos.errores.map(e => `<div>• <strong>Línea ${e.linea}:</strong> ${escaparHtml(e.mensaje)}</div>`).join("")}</div>` : "";

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 3: Análisis Sintáctico (Descendente Recursivo)</h2>
    <div class="tarjetas-metricas">
      <div class="metrica"><span>Datos</span><strong>${totalDatos}</strong></div>
      <div class="metrica"><span>Instrucciones</span><strong>${totalInst}</strong></div>
      <div class="metrica"><span>Errores sintácticos</span><strong style="color:${datos.errores.length ? "var(--rojo-err)" : "var(--verde-ok)"}">${datos.errores.length}</strong></div>
    </div>
    ${erroresHtml}
    <div class="caja-codigo" style="margin-bottom: 10px;"><div class="cabecera-caja">GRAMÁTICA LIBRE DE CONTEXTO (BNF)</div><pre class="pre-codigo codigo-limpio" style="max-height: 155px;">${escaparHtml(datos.gramatica)}</pre></div>
    <div class="caja-codigo">
      <div class="cabecera-caja"><span>ÁRBOL SINTÁCTICO DESPLEGABLE</span><div class="controles-afd"><button id="btn-arbol-abrir" class="btn-mini">Expandir todo</button><button id="btn-arbol-cerrar" class="btn-mini">Colapsar todo</button></div></div>
      <div id="contenedor-arbol" class="contenedor-arbol">${construirHtmlArbol(datos.arbol, true)}</div>
    </div>
  `;
  document.getElementById("btn-arbol-abrir").addEventListener("click", () => document.querySelectorAll("#contenedor-arbol details").forEach(d => d.open = true));
  document.getElementById("btn-arbol-cerrar").addEventListener("click", () => document.querySelectorAll("#contenedor-arbol details").forEach((d, i) => d.open = (i === 0)));
}

// ---------- FASE 4: SEMÁNTICO ----------

function renderizarFaseSemantico(contenedor, fase) {
  const datos = resultadosFases.semantico;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 4: Análisis Semántico</h2><p class="placeholder">Presiona <strong>Compilar</strong> para validar operaciones, memoria y saltos.</p>`;
    return;
  }
  const erroresHtml = datos.errores.length
    ? `<div class="caja-errores">${datos.errores.map(e => `<div style="margin-bottom: 4px;">• <strong>[Loc ${escaparHtml(e.localidad || "—")}]</strong> ${escaparHtml(e.mensaje)}${e.sugerencia ? `<br><span style="color:#fde68a; margin-left:12px;">Sugerencia: ${escaparHtml(e.sugerencia)}</span>` : ""}</div>`).join("")}</div>`
    : "";
  const filasInst = datos.instrucciones.map(i => `<tr><td><strong>${i.localidad}</strong></td><td><span class="badge-token ${i.salto ? "tok-signo" : "tok-localidad"}">${i.op} ${i.operacion}</span></td><td style="text-align:left; padding-left:8px;">${escaparHtml(i.descripcion)}</td></tr>`).join("");
  const filasMem = datos.uso_memoria.map(m => `<tr><td><strong>${m.localidad}</strong></td><td>${m.valor_inicial}</td><td>${m.declarada ? "Declarada" : "Implícita"}</td><td>${m.lecturas}</td><td>${m.escrituras}</td></tr>`).join("");

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 4: Análisis Semántico</h2>
    <div class="tarjetas-metricas">
      <div class="metrica"><span>Instrucciones válidas</span><strong>${datos.instrucciones.length}</strong></div>
      <div class="metrica"><span>Celdas de memoria usadas</span><strong>${datos.uso_memoria.length}</strong></div>
      <div class="metrica"><span>Errores semánticos</span><strong style="color:${datos.errores.length ? "var(--rojo-err)" : "var(--verde-ok)"}">${datos.errores.length}</strong></div>
    </div>
    ${erroresHtml}
    <div class="comparador-doble">
      <div class="caja-codigo"><div class="cabecera-caja">INSTRUCCIONES ANOTADAS</div><div class="scroll-tabla" style="max-height: 310px;"><table class="tabla-fase"><thead><tr><th>Loc</th><th>Operación</th><th>Significado</th></tr></thead><tbody>${filasInst}</tbody></table></div></div>
      <div class="caja-codigo"><div class="cabecera-caja">USO DE MEMORIA (ÁREA DE DATOS)</div><div class="scroll-tabla" style="max-height: 310px;"><table class="tabla-fase"><thead><tr><th>Loc</th><th>Inicial</th><th>Estado</th><th>Lect.</th><th>Escr.</th></tr></thead><tbody>${filasMem}</tbody></table></div></div>
    </div>
  `;
}

// ---------- FASE 5: CÓDIGO INTERMEDIO ----------

function renderizarFaseIntermedio(contenedor, fase) {
  const datos = resultadosFases.intermedio;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 5: Código Intermedio (Cuádruplas)</h2><p class="placeholder">Presiona <strong>Compilar</strong> para generar las cuádruplas de tres direcciones.</p>`;
    return;
  }
  const filas = datos.cuadruplas.map(c => `<tr><td>${c.indice}</td><td><strong>${c.localidad}</strong></td><td><span class="badge-token tok-entero">${c.operador}</span></td><td>${c.arg1}</td><td>${c.arg2}</td><td><strong>${c.resultado}</strong></td><td style="text-align:left; padding-left:8px; color:#e9d5ff;"><code>${escaparHtml(c.tac)}</code></td></tr>`).join("");

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 5: Código Intermedio (Cuádruplas)</h2>
    <div class="tarjetas-metricas">
      <div class="metrica"><span>Total cuádruplas</span><strong>${datos.total}</strong></div>
      <div class="metrica"><span>Formato IR</span><strong>(Op, Arg1, Arg2, Res)</strong></div>
    </div>
    <div class="caja-codigo">
      <div class="cabecera-caja">TABLA DE CUÁDRUPLAS Y CÓDIGO DE TRES DIRECCIONES</div>
      <div class="scroll-tabla" style="max-height: 390px;">
        <table class="tabla-fase">
          <thead><tr><th>#</th><th>Loc</th><th>Operador</th><th>Arg1</th><th>Arg2</th><th>Resultado</th><th>Tres Direcciones (TAC)</th></tr></thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
    </div>
  `;
}

// ---------- FASE 6: OPTIMIZACIÓN ----------

function renderizarFaseOptimizacion(contenedor, fase) {
  const datos = resultadosFases.optimizacion;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 6: Optimización</h2><p class="placeholder">Presiona <strong>Compilar</strong> para ejecutar el análisis de flujo.</p>`;
    return;
  }
  const est = datos.estadisticas;
  const setElim = new Set(datos.localidades_eliminadas);
  const reduccion = est.antes ? Math.round((est.eliminadas / est.antes) * 100) : 0;

  const motivosHtml = datos.eliminadas.length
    ? `<div class="caja-codigo" style="margin-bottom: 10px;"><div class="cabecera-caja">CAMBIOS REALIZADOS Y MOTIVO (${datos.eliminadas.length})</div><div class="lista-motivos">${datos.eliminadas.map(e => `<div class="item-motivo"><span class="badge-token tok-error">Loc ${e.localidad}</span> <span class="badge-token tok-signo">${escaparHtml(e.tipo)}</span> <code>${escaparHtml(e.tac)}</code><div class="texto-motivo">${escaparHtml(e.motivo)}</div></div>`).join("")}</div></div>`
    : `<div class="caja-ok">No se encontraron instrucciones muertas ni código inalcanzable. El programa ya estaba óptimo.</div>`;

  const filasAntes = datos.antes.map(c => `<tr class="${setElim.has(c.localidad) ? "fila-eliminada" : ""}"><td><strong>${c.localidad}</strong></td><td>${c.operador}</td><td style="text-align:left; padding-left:6px;"><code>${escaparHtml(c.tac)}</code></td></tr>`).join("");
  const filasDespues = datos.despues.map(c => `<tr><td><strong>${c.localidad}</strong></td><td>${c.operador}</td><td style="text-align:left; padding-left:6px; color:#bbf7d0;"><code>${escaparHtml(c.tac)}</code></td></tr>`).join("");

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 6: Optimización (Análisis de Flujo)</h2>
    <div class="tarjetas-metricas">
      <div class="metrica"><span>Antes</span><strong>${est.antes}</strong></div>
      <div class="metrica"><span>Después</span><strong style="color:var(--verde-ok)">${est.despues}</strong></div>
      <div class="metrica"><span>Eliminadas</span><strong style="color:#f0abfc">${est.eliminadas}</strong></div>
      <div class="metrica"><span>Reducción</span><strong>${reduccion}%</strong></div>
    </div>
    ${motivosHtml}
    <div class="comparador-doble">
      <div class="caja-codigo"><div class="cabecera-caja">ANTES (${est.antes} cuádruplas)</div><div class="scroll-tabla" style="max-height: 250px;"><table class="tabla-fase"><thead><tr><th>Loc</th><th>Op</th><th>Instrucción</th></tr></thead><tbody>${filasAntes}</tbody></table></div></div>
      <div class="caja-codigo"><div class="cabecera-caja">DESPUÉS (${est.despues} cuádruplas)</div><div class="scroll-tabla" style="max-height: 250px;"><table class="tabla-fase"><thead><tr><th>Loc</th><th>Op</th><th>Instrucción</th></tr></thead><tbody>${filasDespues}</tbody></table></div></div>
    </div>
  `;
}

// ---------- FASE 7: CÓDIGO OBJETO ----------

function renderizarFaseObjeto(contenedor, fase) {
  const datos = resultadosFases.objeto;
  if (!datos) {
    contenedor.innerHTML = `<h2 class="titulo-fase" style="color: ${fase.color};">Fase 7: Código Objeto (Ensamblador)</h2><p class="placeholder">Presiona <strong>Compilar</strong> para generar el código ensamblador de nuestra máquina virtual.</p>`;
    return;
  }
  const filas = datos.instrucciones.map(i => `<tr><td><code>PC ${String(i.pc).padStart(2, "0")}</code></td><td><strong>${i.localidad}</strong></td><td><span class="badge-token tok-localidad">${i.mnemonico}</span></td><td style="text-align:left; padding-left:8px; color:#99f6e4;"><code>${escaparHtml(i.asm)}</code></td></tr>`).join("");

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 7: Código Objeto (Ensamblador Propio)</h2>
    <div class="tarjetas-metricas">
      <div class="metrica"><span>Instrucciones objeto</span><strong>${datos.total}</strong></div>
      <div class="metrica"><span>Origen</span><strong>${datos.optimizado ? "Optimizado" : "Sin optimizar"}</strong></div>
    </div>
    <div class="caja-codigo">
      <div class="cabecera-caja">CÓDIGO ENSAMBLADOR GENERADO (con localidad de origen)</div>
      <div class="scroll-tabla" style="max-height: 390px;">
        <table class="tabla-fase">
          <thead><tr><th>PC</th><th>Loc origen</th><th>Mnemónico</th><th>Instrucción ensamblador</th></tr></thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
    </div>
  `;
}

// ---------- FASE 8: EJECUCIÓN VISUAL EN LA RAM (Tarea 11) ----------

function pausarEjecucionVisual() {
  if (vmTimer) {
    clearInterval(vmTimer);
    vmTimer = null;
  }
  const btnPlay = document.getElementById("btn-vm-play");
  if (btnPlay) btnPlay.textContent = "▶ Reproducir en RAM";
}

function reiniciarEjecucionVisual() {
  pausarEjecucionVisual();
  vmPasoActual = -1;
  const datos = resultadosFases.ejecucion;
  vmMemoriaViva = datos && datos.datos_iniciales ? { ...datos.datos_iniciales } : {};
  if (typeof limpiarEjecucionEditor === "function") limpiarEjecucionEditor();
  actualizarIndicadorPasoVM();
}

function actualizarIndicadorPasoVM() {
  const datos = resultadosFases.ejecucion;
  const lbl = document.getElementById("lbl-paso-vm");
  if (lbl && datos) {
    const num = vmPasoActual >= 0 ? vmPasoActual + 1 : 0;
    lbl.textContent = `Paso ${num} / ${datos.pasos.length}`;
  }
  document.querySelectorAll("#tbody-traza-vm tr.fila-traza-activa").forEach(tr => tr.classList.remove("fila-traza-activa"));
  if (vmPasoActual >= 0) {
    const fila = document.querySelector(`#tbody-traza-vm tr[data-paso-idx="${vmPasoActual}"]`);
    if (fila) {
      fila.classList.add("fila-traza-activa");
      fila.scrollIntoView({ block: "nearest" });
    }
  }
}

function avanzarUnPasoVisual() {
  const datos = resultadosFases.ejecucion;
  if (!datos || !datos.pasos.length) return false;

  if (vmPasoActual + 1 >= datos.pasos.length) {
    pausarEjecucionVisual();
    escribirConsola("Reproducción visual en RAM finalizada.", "ok");
    return false;
  }

  vmPasoActual += 1;
  const paso = datos.pasos[vmPasoActual];

  if (paso.celda_modificada) {
    vmMemoriaViva[paso.celda_modificada] = paso.valor_nuevo;
  }

  if (typeof pintarPasoEditor === "function") {
    pintarPasoEditor(paso, vmMemoriaViva);
  }

  // Mostrar entradas y salidas en vivo en la consola
  if (paso.entrada !== null && paso.entrada !== undefined) {
    escribirConsola(`[Paso ${paso.paso} · Loc ${paso.localidad}] Teclado → M[${paso.celda_modificada}] = ${paso.entrada}`, "info");
  }
  if (paso.salida !== null && paso.salida !== undefined) {
    escribirConsola(`[Paso ${paso.paso} · Loc ${paso.localidad}] Pantalla ← ${paso.salida}`, "ok");
  }

  actualizarIndicadorPasoVM();
  return true;
}

function toggleReproducirVisual() {
  const datos = resultadosFases.ejecucion;
  if (!datos || !datos.pasos.length) return;

  if (vmTimer) {
    pausarEjecucionVisual();
    return;
  }

  if (vmPasoActual >= datos.pasos.length - 1) {
    reiniciarEjecucionVisual();
  }

  const btnPlay = document.getElementById("btn-vm-play");
  if (btnPlay) btnPlay.textContent = "⏸ Pausar";

  avanzarUnPasoVisual();
  vmTimer = setInterval(() => {
    const continuo = avanzarUnPasoVisual();
    if (!continuo) pausarEjecucionVisual();
  }, vmVelocidadMs);
}

function renderizarFaseEjecucion(contenedor, fase) {
  const datos = resultadosFases.ejecucion;

  let resultadoHtml = `<p class="placeholder" style="margin-top:10px;">Ingresa los datos de entrada (ej. <code>3, 4, -6, 8</code>) y presiona <strong>Ejecutar VM</strong> para ver los resultados y animar la RAM paso a paso.</p>`;

  if (datos) {
    const erroresHtml = datos.errores.length
      ? `<div class="caja-errores">${datos.errores.map(e => `<div>• <strong>[Loc ${escaparHtml(e.localidad)}]</strong> ${escaparHtml(e.mensaje)}</div>`).join("")}</div>`
      : "";

    const salidasTexto = datos.salidas.length ? datos.salidas.join(", ") : "(sin salidas)";
    const filasMem = Object.entries(datos.memoria).map(([loc, val]) => `<tr><td><strong>${loc}</strong></td><td><code>${val}</code></td></tr>`).join("");

    const filasTraza = datos.pasos.map((p, idx) => `
      <tr data-paso-idx="${idx}" class="${idx === vmPasoActual ? "fila-traza-activa" : ""}">
        <td>${p.paso}</td>
        <td><strong>${p.localidad}</strong></td>
        <td style="text-align:left; padding-left:6px;"><code>${escaparHtml(p.asm)}</code></td>
        <td>${p.celda_modificada ? `M[${p.celda_modificada}] = <strong>${p.valor_nuevo}</strong>` : (p.salida !== null ? `Imprime <strong>${p.salida}</strong>` : (p.salto ? "Salta" : "—"))}</td>
      </tr>
    `).join("");

    resultadoHtml = `
      <div class="barra-reproductor-vm">
        <button id="btn-vm-play" class="btn btn-primario">▶ Reproducir en RAM</button>
        <button id="btn-vm-paso" class="btn">⏭ Paso</button>
        <button id="btn-vm-reset" class="btn">↺ Reiniciar RAM</button>
        <label class="vel-vm">
          Velocidad:
          <select id="sel-vel-vm" class="select-vm">
            <option value="900" ${vmVelocidadMs === 900 ? "selected" : ""}>Lento</option>
            <option value="450" ${vmVelocidadMs === 450 ? "selected" : ""}>Normal</option>
            <option value="180" ${vmVelocidadMs === 180 ? "selected" : ""}>Rápido</option>
          </select>
        </label>
        <span id="lbl-paso-vm" class="lbl-paso-vm">Paso ${vmPasoActual >= 0 ? vmPasoActual + 1 : 0} / ${datos.pasos.length}</span>
      </div>

      <div class="tarjetas-metricas" style="margin-top:10px;">
        <div class="metrica"><span>Salida (Pantalla)</span><strong style="color:var(--verde-ok)">${escaparHtml(salidasTexto)}</strong></div>
        <div class="metrica"><span>Pasos ejecutados</span><strong>${datos.total_pasos}</strong></div>
        <div class="metrica"><span>Modo</span><strong>${datos.optimizado ? "Optimizado" : "Sin optimizar"}</strong></div>
      </div>
      ${erroresHtml}
      <div class="comparador-doble">
        <div class="caja-codigo">
          <div class="cabecera-caja">TRAZA DE EJECUCIÓN (${datos.total_pasos} pasos)</div>
          <div class="scroll-tabla" style="max-height: 220px;">
            <table class="tabla-fase">
              <thead><tr><th>Paso</th><th>Loc</th><th>Instrucción</th><th>Efecto</th></tr></thead>
              <tbody id="tbody-traza-vm">${filasTraza}</tbody>
            </table>
          </div>
        </div>
        <div class="caja-codigo">
          <div class="cabecera-caja">MEMORIA FINAL (DATOS)</div>
          <div class="scroll-tabla" style="max-height: 220px;">
            <table class="tabla-fase">
              <thead><tr><th>Loc</th><th>Valor final</th></tr></thead>
              <tbody>${filasMem}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  contenedor.innerHTML = `
    <h2 class="titulo-fase" style="color: ${fase.color};">Fase 8: Ejecución Visual en la RAM</h2>
    <div class="panel-controles-vm">
      <div class="campo-entradas">
        <label for="input-entradas-vm">Entradas de teclado (separadas por coma o espacio):</label>
        <input id="input-entradas-vm" type="text" class="input-vm" value="${escaparHtml(entradasUsuario)}" placeholder="Ej: 3, 4, -6, 8">
      </div>
      <label class="check-vm">
        <input id="chk-optimizado" type="checkbox" ${usarOptimizado ? "checked" : ""}>
        Usar código optimizado
      </label>
      <button id="btn-ejecutar-vm" class="btn btn-primario">⚡ Ejecutar VM</button>
    </div>
    ${resultadoHtml}
  `;

  document.getElementById("input-entradas-vm").addEventListener("input", (e) => { entradasUsuario = e.target.value; });
  document.getElementById("chk-optimizado").addEventListener("change", (e) => { usarOptimizado = e.target.checked; });
  document.getElementById("btn-ejecutar-vm").addEventListener("click", ejecutarMaquinaVirtual);

  if (datos) {
    document.getElementById("btn-vm-play").addEventListener("click", toggleReproducirVisual);
    document.getElementById("btn-vm-paso").addEventListener("click", () => {
      pausarEjecucionVisual();
      avanzarUnPasoVisual();
    });
    document.getElementById("btn-vm-reset").addEventListener("click", reiniciarEjecucionVisual);
    document.getElementById("sel-vel-vm").addEventListener("change", (e) => {
      vmVelocidadMs = parseInt(e.target.value, 10);
      if (vmTimer) {
        pausarEjecucionVisual();
        toggleReproducirVisual();
      }
    });
  }
}

async function ejecutarMaquinaVirtual() {
  pausarEjecucionVisual();
  if (typeof limpiarEjecucionEditor === "function") limpiarEjecucionEditor();
  if (typeof materializarFantasmas === "function") materializarFantasmas();

  const fuente = typeof generarCodigoFuente === "function" ? generarCodigoFuente() : "";
  const optParam = usarOptimizado ? "1" : "0";
  const entParam = encodeURIComponent(entradasUsuario);

  escribirConsola(`Ejecutando Máquina Virtual (${usarOptimizado ? "optimizado" : "sin optimizar"}) con entradas [${entradasUsuario}]...`, "info");

  try {
    const rObj = await fetch(`/api/generar-objeto?optimizado=${optParam}`, {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: fuente
    });
    const dObj = await rObj.json();
    if (dObj.ok) resultadosFases.objeto = dObj;

    const rEj = await fetch(`/api/ejecutar?entradas=${entParam}&optimizado=${optParam}`, {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: fuente
    });
    const dEj = await rEj.json();
    resultadosFases.ejecucion = dEj;
    vmPasoActual = -1;
    vmMemoriaViva = dEj.datos_iniciales ? { ...dEj.datos_iniciales } : {};

    if (!dEj.ok) {
      dEj.errores.forEach(e => escribirConsola(`Error en ejecución [Loc ${e.localidad}]: ${e.mensaje}`, "error"));
    } else {
      escribirConsola(
        `Ejecución lista (${dEj.total_pasos} pasos). Salida: [${dEj.salidas.join(", ")}]. Usa "Reproducir en RAM" o "Paso" para verlo animado.`,
        "ok"
      );
    }
    renderizarContenidoFase();
  } catch (err) {
    escribirConsola("Error de conexión al ejecutar la Máquina Virtual.", "error");
  }
}

// ---------- PIPELINE DE COMPILACIÓN (FASES 1 A 7) ----------

async function compilarTodo() {
  detenerAnimacionAFD();
  pausarEjecucionVisual();
  if (typeof limpiarEjecucionEditor === "function") limpiarEjecucionEditor();
  if (typeof limpiarErroresEditor === "function") limpiarErroresEditor();
  if (typeof limpiarOptimizadasEditor === "function") limpiarOptimizadasEditor();
  if (typeof materializarFantasmas === "function") materializarFantasmas();

  resultadosFases.lexico = null;
  resultadosFases.sintactico = null;
  resultadosFases.semantico = null;
  resultadosFases.intermedio = null;
  resultadosFases.optimizacion = null;
  resultadosFases.objeto = null;
  resultadosFases.ejecucion = null;

  const fuente = typeof generarCodigoFuente === "function" ? generarCodigoFuente() : "";
  escribirConsola("Iniciando compilación...", "info");

  try {
    const r1 = await fetch("/api/preprocesar", { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: fuente });
    const d1 = await r1.json();
    resultadosFases.preprocesamiento = d1;
    if (!d1.ok) { escribirConsola(`Error en Preprocesamiento: ${d1.error || "desconocido"}`, "error"); renderizarContenidoFase(); return; }
    escribirConsola(`Fase 1 (Preprocesamiento) OK: ${d1.estadisticas.lineas_resultado} líneas limpias.`, "ok");

    const r2 = await fetch("/api/analizar-lexico", { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: fuente });
    const d2 = await r2.json();
    resultadosFases.lexico = d2;
    afdPasoActual = -1;
    if (!d2.ok) {
      d2.errores.forEach(e => escribirConsola(`Error léxico: ${e.mensaje}`, "error"));
      escribirConsola("Compilación detenida en Fase 2 (Léxico).", "error");
      seleccionarFase("lexico");
      return;
    }
    escribirConsola(`Fase 2 (Léxico) OK: ${d2.tokens.filter(t => t.tipo !== "FIN_LINEA").length} tokens.`, "ok");

    const r3 = await fetch("/api/analizar-sintactico", { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: fuente });
    const d3 = await r3.json();
    resultadosFases.sintactico = d3;
    if (!d3.ok) {
      d3.errores.forEach(e => escribirConsola(`Error sintáctico (L${e.linea}): ${e.mensaje}`, "error"));
      escribirConsola("Compilación detenida en Fase 3 (Sintáctico).", "error");
      seleccionarFase("sintactico");
      return;
    }
    escribirConsola(`Fase 3 (Sintáctico) OK: ${d3.lineas.length} nodos construidos.`, "ok");

    const r4 = await fetch("/api/analizar-semantico", { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: fuente });
    const d4 = await r4.json();
    resultadosFases.semantico = d4;
    if (!d4.ok) {
      if (typeof marcarErroresEnEditor === "function") marcarErroresEnEditor(d4.errores);
      d4.errores.forEach(e => escribirConsola(`Error semántico [Loc ${e.localidad}]: ${e.mensaje}`, "error"));
      escribirConsola("Compilación detenida en Fase 4 (Semántico). Revisa las celdas marcadas en rojo.", "error");
      seleccionarFase("semantico");
      return;
    }
    escribirConsola(`Fase 4 (Semántico) OK: ${d4.instrucciones.length} instrucciones válidas.`, "ok");

    const r5 = await fetch("/api/generar-intermedio", { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: fuente });
    const d5 = await r5.json();
    resultadosFases.intermedio = d5;
    if (!d5.ok) { escribirConsola("Compilación detenida en Fase 5 (Intermedio).", "error"); seleccionarFase("intermedio"); return; }
    escribirConsola(`Fase 5 (Intermedio) OK: ${d5.total} cuádruplas generadas.`, "ok");

    const r6 = await fetch("/api/optimizar", { method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: fuente });
    const d6 = await r6.json();
    resultadosFases.optimizacion = d6;
    if (!d6.ok) { escribirConsola("Compilación detenida en Fase 6 (Optimización).", "error"); seleccionarFase("optimizacion"); return; }
    if (typeof marcarOptimizadasEnEditor === "function") marcarOptimizadasEnEditor(d6.localidades_eliminadas);
    escribirConsola(`Fase 6 (Optimización) OK: ${d6.estadisticas.antes} → ${d6.estadisticas.despues} cuádruplas.`, "ok");

    const r7 = await fetch(`/api/generar-objeto?optimizado=${usarOptimizado ? "1" : "0"}`, {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: fuente
    });
    const d7 = await r7.json();
    resultadosFases.objeto = d7;
    if (!d7.ok) { escribirConsola("Compilación detenida en Fase 7 (Objeto).", "error"); seleccionarFase("objeto"); return; }
    escribirConsola(`Fase 7 (Código Objeto) OK: ${d7.total} instrucciones ensamblador listas para ejecutar.`, "ok");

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