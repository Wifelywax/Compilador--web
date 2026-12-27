// =========================================================
// TAREAS 2 y 3: Editor RAM completo + Código fuente generado
// =========================================================

const CATALOGO_OPS = {
  "+0": { nombre: "MOVE (xxx -> zzz)",        ceros: [2] },
  "+1": { nombre: "SUMA (xxx + yyy -> zzz)",  ceros: [] },
  "-1": { nombre: "RESTA (xxx - yyy -> zzz)", ceros: [] },
  "+2": { nombre: "MULT (xxx * yyy -> zzz)",  ceros: [] },
  "-2": { nombre: "DIV (xxx / yyy -> zzz)",   ceros: [] },
  "+3": { nombre: "CUADRADO (xxx^2 -> zzz)",  ceros: [2] },
  "-3": { nombre: "RAÍZ (sqrt(xxx) -> zzz)",  ceros: [2] },
  "+4": { nombre: "SI = SALTA (ddd)",         ceros: [], esSalto: true },
  "-4": { nombre: "SI != SALTA (ddd)",        ceros: [], esSalto: true },
  "+5": { nombre: "SI >= SALTA (ddd)",        ceros: [], esSalto: true },
  "-5": { nombre: "SI <= SALTA (ddd)",        ceros: [], esSalto: true },
  "+6": { nombre: "A[i] = x (escribir vec)",  ceros: [] },
  "-6": { nombre: "y = A[i] (leer vec)",      ceros: [] },
  "+7": { nombre: "INC i y SALTA si i < n",   ceros: [], esSalto: true },
  "+8": { nombre: "LEER teclado -> zzz",      ceros: [1, 2] },
  "-8": { nombre: "IMPRIMIR xxx",             ceros: [2, 3] },
  "+9": { nombre: "FIN del programa",         ceros: [1, 2, 3] }
};

const OPS_SALTO = new Set(["+4", "-4", "+5", "-5", "+7"]);

// Modelos en memoria (las fases futuras leen de aquí)
let modeloDatos = [
  { valor: "0", comentario: "Constante 0 (fija)", fija: true }
];

let modeloInstrucciones = [
  { s: "-", o: "9", op1: "999", op2: "999", op3: "999", comentario: "Delimitador datos / instrucciones", fija: true },
  { s: "+", o: "0", op1: "", op2: "", op3: "", comentario: "" }
];

// Estado de interacción del editor
let operandoActivo = null;       // { idx, campo: "op1"|"op2"|"op3" }
let filaInstSeleccionada = null; // índice en modeloInstrucciones
let mostrandoFuente = false;

function pad3(num) {
  return String(num).padStart(3, "0");
}

function esFantasma(dato) {
  return !dato.fija && String(dato.valor).trim() === "";
}

// Calcula la localidad real de cada elemento de modeloInstrucciones
// (las filas soloComentario devuelven null y no consumen localidad)
function calcularLocalidadesInstrucciones() {
  let actual = 100;
  return modeloInstrucciones.map((item, idx) => {
    if (idx === 0) return "100";
    if (item.soloComentario) return null;
    actual += 1;
    return pad3(actual);
  });
}

// Dibuja todo el editor dentro de #cuerpo-editor
function renderizarEditor() {
  const contenedor = document.getElementById("cuerpo-editor");
  contenedor.innerHTML = `
    <div class="barra-herramientas-editor">
      <span class="pista-clic" id="pista-clic">Tip: selecciona Op1–Op3 y haz clic en una Loc para rellenarla.</span>
      <button id="btn-ver-fuente" class="btn-mini ${mostrandoFuente ? "activo" : ""}">
        ${mostrandoFuente ? "Ocultar fuente" : "Ver fuente"}
      </button>
    </div>

    <div id="caja-fuente" class="caja-fuente ${mostrandoFuente ? "" : "oculto"}">
      <div class="cabecera-fuente">
        <span>CÓDIGO FUENTE GENERADO</span>
        <button id="btn-copiar-fuente" class="btn-mini">Copiar</button>
      </div>
      <pre id="pre-fuente" class="pre-fuente"></pre>
    </div>

    <div class="bloque-ram">
      <div class="titulo-seccion-ram">
        <span>ÁREA DE DATOS (000–099)</span>
        <button id="btn-agregar-dato" class="btn-mini">+ Localidad</button>
      </div>
      <table class="tabla-ram" id="tabla-datos">
        <thead>
          <tr>
            <th style="width:50px">Loc</th>
            <th style="width:78px">Valor</th>
            <th>Comentario</th>
            <th style="width:28px"></th>
          </tr>
        </thead>
        <tbody id="tbody-datos"></tbody>
      </table>
    </div>

    <div class="bloque-ram">
      <div class="titulo-seccion-ram">
        <span>ÁREA DE INSTRUCCIONES (100+)</span>
        <button id="btn-agregar-inst" class="btn-mini">+ Instrucción</button>
      </div>
      <table class="tabla-ram" id="tabla-instrucciones">
        <thead>
          <tr>
            <th style="width:44px">Loc</th>
            <th style="width:36px">S</th>
            <th style="width:42px">O</th>
            <th style="width:50px">Op1</th>
            <th style="width:50px">Op2</th>
            <th style="width:50px">Op3</th>
            <th>Comentario</th>
            <th style="width:74px">Acc.</th>
          </tr>
        </thead>
        <tbody id="tbody-instrucciones"></tbody>
      </table>
    </div>

    <datalist id="lista-operaciones">
      <option value="+0">0: + MOVE</option>
      <option value="+1">1: + Suma</option>
      <option value="-1">1: - Resta</option>
      <option value="+2">2: + Multiplicación</option>
      <option value="-2">2: - División</option>
      <option value="+3">3: + Cuadrado</option>
      <option value="-3">3: - Raíz cuadrada</option>
      <option value="+4">4: + Salta si =</option>
      <option value="-4">4: - Salta si !=</option>
      <option value="+5">5: + Salta si >=</option>
      <option value="-5">5: - Salta si <=</option>
      <option value="+6">6: + A[i] = x</option>
      <option value="-6">6: - y = A[i]</option>
      <option value="+7">7: + Incrementa y prueba</option>
      <option value="+8">8: + Lectura (teclado)</option>
      <option value="-8">8: - Escritura (pantalla)</option>
      <option value="+9">9: + FIN</option>
    </datalist>
  `;

  renderizarFilasDatos();
  renderizarFilasInstrucciones();
  actualizarVistaFuente();

  document.getElementById("btn-agregar-dato").addEventListener("click", agregarDatoFantasma);
  document.getElementById("btn-agregar-inst").addEventListener("click", () => insertarInstruccionEn(modeloInstrucciones.length, true));

  document.getElementById("btn-ver-fuente").addEventListener("click", () => {
    mostrandoFuente = !mostrandoFuente;
    document.getElementById("caja-fuente").classList.toggle("oculto", !mostrandoFuente);
    const btn = document.getElementById("btn-ver-fuente");
    btn.classList.toggle("activo", mostrandoFuente);
    btn.textContent = mostrandoFuente ? "Ocultar fuente" : "Ver fuente";
    actualizarVistaFuente();
  });

  document.getElementById("btn-copiar-fuente").addEventListener("click", () => {
    navigator.clipboard?.writeText(generarCodigoFuente());
    escribirConsola("Código fuente copiado al portapapeles.", "ok");
  });
}

// ---------- TABLA DE DATOS ----------

function renderizarFilasDatos() {
  const tbody = document.getElementById("tbody-datos");
  tbody.innerHTML = "";

  modeloDatos.forEach((dato, idx) => {
    const loc = pad3(idx);
    const tr = document.createElement("tr");
    tr.className = dato.fija ? "fila-fija" : (esFantasma(dato) ? "fila-fantasma" : "");
    tr.dataset.loc = loc;

    tr.innerHTML = `
      <td class="celda-loc clicable" title="Clic para insertar ${loc} en el operando activo">${loc}</td>
      <td>
        <input class="celda-input num" type="text" value="${dato.valor}"
               placeholder="${dato.fija ? "0" : "0 (fant.)"}"
               ${dato.fija ? "readonly" : ""}>
      </td>
      <td>
        <input class="celda-input" type="text" value="${dato.comentario}"
               placeholder="comentario..." ${dato.fija ? "readonly" : ""}>
      </td>
      <td class="celda-acciones">
        ${dato.fija ? "" : `<button class="btn-fila btn-borrar" title="Borrar localidad ${loc}">×</button>`}
      </td>
    `;

    // Clic en Loc para rellenar Op1-Op3 activo
    const tdLoc = tr.querySelector(".celda-loc");
    tdLoc.addEventListener("mousedown", (e) => {
      e.preventDefault(); // evita perder el foco del operando
      asignarLocalidadAOperando(loc);
    });

    if (!dato.fija) {
      const [inValor, inCom] = tr.querySelectorAll("input");
      inValor.addEventListener("input", () => {
        dato.valor = inValor.value;
        tr.classList.toggle("fila-fantasma", esFantasma(dato));
        actualizarVistaFuente();
      });
      inCom.addEventListener("input", () => {
        dato.comentario = inCom.value;
        actualizarVistaFuente();
      });
      tr.querySelector(".btn-borrar").addEventListener("click", () => borrarDato(idx));
    }

    tbody.appendChild(tr);
  });
}

function agregarDatoFantasma() {
  if (modeloDatos.length >= 100) {
    escribirConsola("Límite alcanzado: el área de datos llega hasta la localidad 099.", "error");
    return;
  }
  modeloDatos.push({ valor: "", comentario: "" });
  renderizarFilasDatos();
  actualizarVistaFuente();
  const filas = document.querySelectorAll("#tbody-datos tr");
  filas[filas.length - 1]?.querySelector("input")?.focus();
}

function borrarDato(idx) {
  if (idx === 0) return;
  const locBorrada = pad3(idx);
  modeloDatos.splice(idx, 1);
  renderizarFilasDatos();
  actualizarVistaFuente();
  escribirConsola(`Localidad de dato ${locBorrada} eliminada (las siguientes se renumeraron).`, "info");
}

// ---------- TABLA DE INSTRUCCIONES ----------

function renderizarFilasInstrucciones() {
  const tbody = document.getElementById("tbody-instrucciones");
  tbody.innerHTML = "";
  const locs = calcularLocalidadesInstrucciones();

  modeloInstrucciones.forEach((inst, idx) => {
    const loc = locs[idx];
    const tr = document.createElement("tr");

    // Caso 1: Fila de solo comentario (#)
    if (inst.soloComentario) {
      tr.className = "fila-solo-comentario";
      tr.innerHTML = `
        <td class="celda-loc loc-comentario" title="Solo comentario (no ocupa localidad)">#</td>
        <td colspan="6">
          <input class="celda-input input-solo-comentario" type="text"
                 value="${inst.comentario}" placeholder="; escribe un comentario...">
        </td>
        <td class="celda-acciones">
          <button class="btn-fila btn-borrar" title="Borrar comentario">×</button>
        </td>
      `;
      const inp = tr.querySelector("input");
      inp.addEventListener("input", () => {
        inst.comentario = inp.value;
        actualizarVistaFuente();
      });
      tr.querySelector(".btn-borrar").addEventListener("click", () => borrarInstruccion(idx));
      tbody.appendChild(tr);
      return;
    }

    // Caso 2: Fila fija (100) o instrucción normal (101+)
    tr.className = inst.fija ? "fila-delimitador" : "";
    if (idx === filaInstSeleccionada) tr.classList.add("fila-seleccionada");
    tr.dataset.loc = loc;

    const claveOp = (inst.s || "") + (inst.o || "");
    const infoOp = CATALOGO_OPS[claveOp];
    const ceros = infoOp ? infoOp.ceros : [];
    const ph1 = ceros.includes(1) ? "000" : "";
    const ph2 = ceros.includes(2) ? "000" : "";
    const ph3 = ceros.includes(3) ? "000" : "";

    tr.innerHTML = `
      <td class="celda-loc ${inst.fija ? "" : "clicable"}" title="${inst.fija ? "Delimitador fijo" : `Clic para insertar ${loc} en el operando activo`}">${loc}</td>
      <td><input class="celda-input num" data-campo="s"   type="text" maxlength="1" value="${inst.s}"   ${inst.fija ? "readonly" : ""} title="Signo: + o -"></td>
      <td><input class="celda-input num" data-campo="o"   type="text" maxlength="2" list="lista-operaciones" value="${inst.o}" ${inst.fija ? "readonly" : ""} title="${infoOp ? infoOp.nombre : "Código 0-9"}"></td>
      <td><input class="celda-input num" data-campo="op1" type="text" maxlength="3" value="${inst.op1}" placeholder="${ph1}" ${inst.fija ? "readonly" : ""}></td>
      <td><input class="celda-input num" data-campo="op2" type="text" maxlength="3" value="${inst.op2}" placeholder="${ph2}" ${inst.fija ? "readonly" : ""}></td>
      <td><input class="celda-input num" data-campo="op3" type="text" maxlength="3" value="${inst.op3}" placeholder="${ph3}" ${inst.fija ? "readonly" : ""}></td>
      <td><input class="celda-input"     data-campo="com" type="text" value="${inst.comentario}" placeholder="comentario..." ${inst.fija ? "readonly" : ""}></td>
      <td class="celda-acciones">
        ${inst.fija ? "" : `
          <button class="btn-fila btn-com-arriba" title="Insertar comentario (#) arriba">#↑</button>
          <button class="btn-fila btn-com-abajo"  title="Insertar comentario (#) abajo">#↓</button>
          <button class="btn-fila btn-inst-abajo" title="Insertar instrucción debajo">+</button>
          <button class="btn-fila btn-borrar"     title="Borrar instrucción ${loc}">×</button>
        `}
      </td>
    `;

    if (!inst.fija) {
      // Clic en Loc para rellenar operando activo
      const tdLoc = tr.querySelector(".celda-loc");
      tdLoc.addEventListener("mousedown", (e) => {
        e.preventDefault();
        asignarLocalidadAOperando(loc);
      });

      const inputs = Array.from(tr.querySelectorAll("input"));
      const [inS, inO, inOp1, inOp2, inOp3, inCom] = inputs;

      const marcarSeleccionada = () => {
        filaInstSeleccionada = idx;
        tbody.querySelectorAll("tr.fila-seleccionada").forEach(f => f.classList.remove("fila-seleccionada"));
        tr.classList.add("fila-seleccionada");
      };

      const actualizarSugerencias = () => {
        const info = CATALOGO_OPS[(inst.s || "") + (inst.o || "")];
        const c = info ? info.ceros : [];
        inOp1.placeholder = c.includes(1) ? "000" : "";
        inOp2.placeholder = c.includes(2) ? "000" : "";
        inOp3.placeholder = c.includes(3) ? "000" : "";
        inO.title = info ? info.nombre : "Código 0-9";
      };

      inS.addEventListener("input", () => { inst.s = inS.value.trim(); actualizarSugerencias(); actualizarVistaFuente(); });
      inO.addEventListener("input", () => {
        const val = inO.value.trim();
        if (val.length === 2 && (val[0] === "+" || val[0] === "-")) {
          inst.s = val[0];
          inst.o = val[1];
          inS.value = inst.s;
          inO.value = inst.o;
        } else {
          inst.o = val;
        }
        actualizarSugerencias();
        actualizarVistaFuente();
      });
      inOp1.addEventListener("input", () => { inst.op1 = inOp1.value.trim(); actualizarVistaFuente(); });
      inOp2.addEventListener("input", () => { inst.op2 = inOp2.value.trim(); actualizarVistaFuente(); });
      inOp3.addEventListener("input", () => { inst.op3 = inOp3.value.trim(); actualizarVistaFuente(); });
      inCom.addEventListener("input", () => { inst.comentario = inCom.value; actualizarVistaFuente(); });

      // Registrar qué operando (Op1-Op3) tiene el foco para el clic en localidades
      inputs.forEach((inp, colIdx) => {
        inp.addEventListener("focus", () => {
          marcarSeleccionada();
          const campo = inp.dataset.campo;
          if (campo === "op1" || campo === "op2" || campo === "op3") {
            operandoActivo = { idx, campo };
            document.getElementById("pista-clic").textContent =
              `Operando activo: ${loc}.${campo.toUpperCase()} — haz clic en cualquier Loc para insertarla.`;
          } else {
            operandoActivo = null;
          }
        });

        // Navegación con Enter y Tab
        inp.addEventListener("keydown", (e) => {
          const esUltimaCol = colIdx === inputs.length - 1;
          const esUltimaFila = idx === modeloInstrucciones.length - 1;
          if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey && esUltimaCol)) {
            e.preventDefault();
            if (!esUltimaCol) {
              inputs[colIdx + 1].focus();
            } else if (esUltimaFila) {
              insertarInstruccionEn(modeloInstrucciones.length, true);
            } else {
              const siguiente = tbody.children[idx + 1];
              siguiente?.querySelector("input")?.focus();
            }
          }
        });
      });

      // Botones de acción de la fila
      tr.querySelector(".btn-com-arriba").addEventListener("click", () => insertarComentarioEn(idx));
      tr.querySelector(".btn-com-abajo").addEventListener("click", () => insertarComentarioEn(idx + 1));
      tr.querySelector(".btn-inst-abajo").addEventListener("click", () => insertarInstruccionEn(idx + 1, true));
      tr.querySelector(".btn-borrar").addEventListener("click", () => borrarInstruccion(idx));
    }

    tbody.appendChild(tr);
  });
}

// Escribe la localidad clicada en el operando activo y pasa al siguiente campo
function asignarLocalidadAOperando(loc) {
  if (!operandoActivo) {
    escribirConsola(`Localidad ${loc}: primero haz clic en una celda Op1, Op2 u Op3 para insertarla.`, "info");
    return;
  }
  const { idx, campo } = operandoActivo;
  const inst = modeloInstrucciones[idx];
  if (!inst || inst.fija || inst.soloComentario) return;

  inst[campo] = loc;
  const fila = document.querySelectorAll("#tbody-instrucciones tr")[idx];
  const inputActual = fila?.querySelector(`input[data-campo="${campo}"]`);
  if (inputActual) {
    inputActual.value = loc;
    inputActual.classList.remove("destello-celda");
    void inputActual.offsetWidth; // reinicia animación
    inputActual.classList.add("destello-celda");
  }

  actualizarVistaFuente();

  // Avanzar al siguiente campo: op1 -> op2 -> op3 -> comentario
  const orden = { op1: "op2", op2: "op3", op3: "com" };
  const sigCampo = orden[campo];
  const inputSig = fila?.querySelector(`input[data-campo="${sigCampo}"]`);
  if (inputSig) inputSig.focus();
}

// ---------- INSERTAR / BORRAR INSTRUCCIONES Y ACTUALIZAR SALTOS ----------

function insertarComentarioEn(pos) {
  modeloInstrucciones.splice(pos, 0, { soloComentario: true, comentario: "" });
  renderizarFilasInstrucciones();
  actualizarVistaFuente();
  const fila = document.querySelectorAll("#tbody-instrucciones tr")[pos];
  fila?.querySelector("input")?.focus();
}

function insertarInstruccionEn(pos, enfocar = false) {
  // Calculamos qué localidad tendrá la nueva fila para ajustar saltos posteriores
  const locsAntes = calcularLocalidadesInstrucciones();
  let locNueva = 101;
  for (let i = pos - 1; i >= 0; i--) {
    if (locsAntes[i] !== null) {
      locNueva = parseInt(locsAntes[i], 10) + 1;
      break;
    }
  }

  modeloInstrucciones.splice(pos, 0, { s: "+", o: "0", op1: "", op2: "", op3: "", comentario: "" });
  ajustarDestinosDeSalto(locNueva, +1);
  renderizarFilasInstrucciones();
  actualizarVistaFuente();

  if (enfocar) {
    const fila = document.querySelectorAll("#tbody-instrucciones tr")[pos];
    fila?.querySelector("input")?.focus();
  }
}

function borrarInstruccion(idx) {
  if (idx === 0) return; // nunca borrar delimitador 100
  const item = modeloInstrucciones[idx];
  const locsAntes = calcularLocalidadesInstrucciones();
  const locBorrada = locsAntes[idx] ? parseInt(locsAntes[idx], 10) : null;

  modeloInstrucciones.splice(idx, 1);

  // Solo si era instrucción real (no soloComentario), ajustamos saltos
  if (!item.soloComentario && locBorrada !== null) {
    ajustarDestinosDeSalto(locBorrada, -1);
  }

  renderizarFilasInstrucciones();
  actualizarVistaFuente();
}

// Si se inserta (+1) o borra (-1) una instrucción en locCambio, actualiza Op3 de saltos afectados
function ajustarDestinosDeSalto(locCambio, delta) {
  const locsActuales = calcularLocalidadesInstrucciones();
  const cambios = [];

  modeloInstrucciones.forEach((inst, i) => {
    if (inst.fija || inst.soloComentario) return;
    const clave = (inst.s || "") + (inst.o || "");
    if (!OPS_SALTO.has(clave)) return;
    if (!/^\d{3}$/.test(inst.op3 || "")) return;

    const destino = parseInt(inst.op3, 10);
    if (delta === +1 && destino >= locCambio) {
      const nuevo = pad3(destino + 1);
      cambios.push(`${locsActuales[i]}: ${inst.op3} → ${nuevo}`);
      inst.op3 = nuevo;
    } else if (delta === -1 && destino > locCambio) {
      const nuevo = pad3(destino - 1);
      cambios.push(`${locsActuales[i]}: ${inst.op3} → ${nuevo}`);
      inst.op3 = nuevo;
    } else if (delta === -1 && destino === locCambio) {
      escribirConsola(
        `Aviso: la instrucción ${locsActuales[i]} saltaba a ${pad3(locCambio)}, que fue eliminada.`,
        "error"
      );
    }
  });

  if (cambios.length > 0) {
    escribirConsola(`Destinos de salto actualizados automáticamente: ${cambios.join(", ")}.`, "ok");
  }
}

// ---------- GENERACIÓN DE CÓDIGO FUENTE (formato de compilador.md) ----------

function generarCodigoFuente() {
  const lineas = [];

  // 1. Declaraciones de datos (001–099; 000 es fija en 0)
  modeloDatos.forEach((dato, idx) => {
    if (idx === 0) return;
    const loc = pad3(idx);
    const val = String(dato.valor).trim();
    const com = String(dato.comentario || "").trim();
    let linea = val !== "" ? `${loc} ${val}` : `${loc} 0`;
    if (com) linea += ` ; ${com}`;
    lineas.push(linea);
  });

  // 2. Delimitador 100 e instrucciones 101+
  const locs = calcularLocalidadesInstrucciones();
  modeloInstrucciones.forEach((inst, idx) => {
    if (inst.soloComentario) {
      const texto = String(inst.comentario || "").trim();
      if (texto) lineas.push(`; ${texto}`);
      return;
    }
    const loc = locs[idx];
    const s = (inst.s || "").trim();
    const o = (inst.o || "").trim();
    const op1 = (inst.op1 || "").trim();
    const op2 = (inst.op2 || "").trim();
    const op3 = (inst.op3 || "").trim();
    const com = String(inst.comentario || "").trim();

    let linea = `${loc} ${s}${o} ${op1} ${op2} ${op3}`.replace(/\s+/g, " ").trim();
    if (com) linea += ` ; ${com}`;
    lineas.push(linea);
  });

  return lineas.join("\n");
}

function actualizarVistaFuente() {
  const pre = document.getElementById("pre-fuente");
  if (pre && mostrandoFuente) {
    pre.textContent = generarCodigoFuente();
  }
}

// Convierte fantasmas en filas normales con valor 0 (se llamará al compilar)
function materializarFantasmas() {
  let cambiadas = false;
  modeloDatos.forEach(d => {
    if (esFantasma(d)) {
      d.valor = "0";
      cambiadas = true;
    }
  });
  if (cambiadas) renderizarFilasDatos();
}

// ---------- CARGAR EJEMPLO OFICIAL ----------

function cargarEjemplo() {
  modeloDatos = [
    { valor: "0", comentario: "Por convención, el valor es 0", fija: true },
    { valor: "",  comentario: "i (índice del vector)" },
    { valor: "",  comentario: "n (tamaño del vector)" },
    { valor: "",  comentario: "S (Suma a calcular)" },
    { valor: "",  comentario: "P (Promedio a calcular)" },
    { valor: "",  comentario: "temp (variable temporal)" },
    { valor: "",  comentario: "A (inicio del vector)" }
  ];

  modeloInstrucciones = [
    { s: "-", o: "9", op1: "999", op2: "999", op3: "999", comentario: "Delimitador datos / instrucciones", fija: true },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "001", comentario: "i <- 0" },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "002", comentario: "n <- 0" },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "003", comentario: "S <- 0" },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "004", comentario: "P <- 0" },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "005", comentario: "temp <- 0" },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "006", comentario: "A <- 0" },
    { s: "+", o: "8", op1: "000", op2: "000", op3: "002", comentario: "n <- teclado" },
    { s: "+", o: "8", op1: "000", op2: "000", op3: "005", comentario: "temp <- teclado" },
    { s: "+", o: "5", op1: "005", op2: "000", op3: "111", comentario: "Si temp >= 0, salta a 111" },
    { s: "-", o: "1", op1: "000", op2: "005", op3: "005", comentario: "temp <- 0 - temp" },
    { s: "+", o: "6", op1: "006", op2: "001", op3: "005", comentario: "A[i] <- temp" },
    { s: "+", o: "7", op1: "001", op2: "002", op3: "108", comentario: "i <- i + 1; si i < n, salta a 108" },
    { s: "+", o: "0", op1: "000", op2: "000", op3: "001", comentario: "i <- 0" },
    { s: "-", o: "6", op1: "006", op2: "001", op3: "005", comentario: "temp <- A[i]" },
    { s: "+", o: "1", op1: "003", op2: "005", op3: "003", comentario: "S <- S + temp" },
    { s: "+", o: "7", op1: "001", op2: "002", op3: "114", comentario: "i <- i + 1; si i < n, salta a 114" },
    { s: "-", o: "2", op1: "003", op2: "002", op3: "004", comentario: "P <- S / n" },
    { s: "-", o: "8", op1: "004", op2: "000", op3: "000", comentario: "Pantalla <- P" },
    { s: "+", o: "9", op1: "000", op2: "000", op3: "000", comentario: "Fin de programa" }
  ];

  operandoActivo = null;
  filaInstSeleccionada = null;
  renderizarEditor();
  escribirConsola("Ejemplo oficial cargado (datos 001–006 fantasma, instrucciones 101–119).", "ok");
}

document.addEventListener("DOMContentLoaded", () => {
  renderizarEditor();
  document.getElementById("btn-ejemplo").addEventListener("click", cargarEjemplo);
});

// ---------- TAREA 7: Resaltar celdas exactas con error ----------

function limpiarErroresEditor() {
  document.querySelectorAll(".celda-error").forEach(el => {
    el.classList.remove("celda-error");
    el.removeAttribute("data-error-msg");
  });
}

function marcarErroresEnEditor(errores) {
  limpiarErroresEditor();
  if (!Array.isArray(errores)) return;

  errores.forEach(err => {
    if (!err.localidad) return;
    const fila = document.querySelector(`tr[data-loc="${err.localidad}"]`);
    if (!fila) return;

    const campos = Array.isArray(err.campos) && err.campos.length ? err.campos : ["s", "o"];
    campos.forEach(campo => {
      let input = fila.querySelector(`input[data-campo="${campo}"]`);
      if (!input && campo === "valor") {
        input = fila.querySelector("input");
      }
      if (input) {
        const td = input.closest("td");
        if (td) {
          td.classList.add("celda-error");
          td.title = `${err.mensaje} Sugerencia: ${err.sugerencia || ""}`;
        }
      }
    });
  });
}
// ---------- TAREA 9: Atenuar filas eliminadas por la optimización ----------

function limpiarOptimizadasEditor() {
  document.querySelectorAll(".fila-optimizada").forEach(tr => {
    tr.classList.remove("fila-optimizada");
    tr.removeAttribute("title");
  });
}

function marcarOptimizadasEnEditor(localidadesEliminadas) {
  limpiarOptimizadasEditor();
  if (!Array.isArray(localidadesEliminadas)) return;
  localidadesEliminadas.forEach(loc => {
    const fila = document.querySelector(`#tbody-instrucciones tr[data-loc="${loc}"]`);
    if (fila) {
      fila.classList.add("fila-optimizada");
      fila.title = "Eliminada por la Fase 6 (Optimización)";
    }
  });
}

// ---------- TAREA 11: Ejecución visual en la misma RAM ----------

function limpiarEjecucionEditor() {
  // Quitar resaltado de instrucción actual
  document.querySelectorAll("#tbody-instrucciones tr.fila-ejecutando").forEach(tr => {
    tr.classList.remove("fila-ejecutando");
  });

  // Quitar filas dinámicas creadas en ejecución (ej. 007, 008, 009 del vector)
  document.querySelectorAll("#tbody-datos tr[data-dinamica='1']").forEach(tr => tr.remove());

  // Restaurar los valores originales del modelo de datos en la tabla
  modeloDatos.forEach((dato, idx) => {
    const loc = pad3(idx);
    const fila = document.querySelector(`#tbody-datos tr[data-loc="${loc}"]`);
    if (fila) {
      const inp = fila.querySelector("input");
      if (inp) inp.value = dato.valor;
      fila.classList.remove("celda-cambio-vm");
    }
  });
}

function insertarORefrescarDatoDinamico(loc, valor) {
  const tbody = document.getElementById("tbody-datos");
  if (!tbody) return null;

  let fila = tbody.querySelector(`tr[data-loc="${loc}"]`);
  if (!fila) {
    // Crear fila dinámica e insertarla en orden numérico de localidad
    fila = document.createElement("tr");
    fila.className = "fila-ram-dinamica";
    fila.dataset.loc = loc;
    fila.dataset.dinamica = "1";
    fila.innerHTML = `
      <td class="celda-loc">${loc}</td>
      <td><input class="celda-input num" type="text" value="${valor}" readonly></td>
      <td><input class="celda-input" type="text" value="creada en ejecución (vector/datos)" readonly></td>
      <td class="celda-acciones"></td>
    `;

    const locNum = parseInt(loc, 10);
    const filasExistentes = Array.from(tbody.querySelectorAll("tr"));
    const siguiente = filasExistentes.find(f => parseInt(f.dataset.loc, 10) > locNum);
    if (siguiente) {
      tbody.insertBefore(fila, siguiente);
    } else {
      tbody.appendChild(fila);
    }
  } else {
    const inp = fila.querySelector("input");
    if (inp) inp.value = String(valor);
  }
  return fila;
}

function pintarPasoEditor(paso, memoriaEstado) {
  // 1. Actualizar valores de toda la memoria conocida hasta este paso
  Object.entries(memoriaEstado).forEach(([loc, val]) => {
    const fila = document.querySelector(`#tbody-datos tr[data-loc="${loc}"]`);
    if (fila) {
      const inp = fila.querySelector("input");
      if (inp) inp.value = String(val);
    }
  });

  // 2. Resaltar instrucción actual con flecha y scroll suave
  document.querySelectorAll("#tbody-instrucciones tr.fila-ejecutando").forEach(tr => {
    tr.classList.remove("fila-ejecutando");
  });
  const filaInst = document.querySelector(`#tbody-instrucciones tr[data-loc="${paso.localidad}"]`);
  if (filaInst) {
    filaInst.classList.add("fila-ejecutando");
    filaInst.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // 3. Si el paso modificó una celda de datos, crearla si no existe y hacer destello
  if (paso.celda_modificada) {
    const filaDato = insertarORefrescarDatoDinamico(paso.celda_modificada, paso.valor_nuevo);
    if (filaDato) {
      filaDato.classList.remove("celda-cambio-vm");
      void filaDato.offsetWidth; // reinicia la animación CSS
      filaDato.classList.add("celda-cambio-vm");
      filaDato.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }
}