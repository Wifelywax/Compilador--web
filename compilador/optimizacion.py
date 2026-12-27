from collections import deque
from compilador.intermedio import generar_intermedio

# =========================================================
# FASE 6: Optimización (Flujo de Control y Variables Vivas)
# =========================================================

OPS_SALTO = {"IF_EQ", "IF_NE", "IF_GE", "IF_LE", "INC_LT"}
OPS_ASIGNACION_PURA = {"MOV", "ADD", "SUB", "MUL", "DIV", "SQR", "SQRT"}
TODAS_CELDAS_DATOS = {f"{i:03d}" for i in range(1, 100)}


def _construir_sucesores(cuadruplas: list) -> dict:
    """Construye el grafo de flujo de control (CFG) entre índices de cuádruplas."""
    mapa_loc = {c["localidad"]: idx for idx, c in enumerate(cuadruplas)}
    n = len(cuadruplas)
    sucesores = {}

    for i, c in enumerate(cuadruplas):
        op = c["operador"]
        dests = []
        if op == "HALT":
            dests = []
        elif op in OPS_SALTO:
            if c["resultado"] in mapa_loc:
                dests.append(mapa_loc[c["resultado"]])
            if i + 1 < n:
                dests.append(i + 1)
        else:
            if i + 1 < n:
                dests.append(i + 1)
        sucesores[i] = dests
    return sucesores


def _uso_y_definicion(cuad: dict):
    """Devuelve (use, def) de una cuádrupla. Es conservador con vectores (VEC_LOAD)."""
    op = cuad["operador"]
    a, b, r = cuad["arg1"], cuad["arg2"], cuad["resultado"]

    if op == "MOV" or op in ("SQR", "SQRT"):
        return ({a}, {r})
    if op in ("ADD", "SUB", "MUL", "DIV"):
        return ({a, b}, {r})
    if op in ("IF_EQ", "IF_NE", "IF_GE", "IF_LE"):
        return ({a, b}, set())
    if op == "INC_LT":
        return ({a, b}, {a})
    if op == "READ":
        return (set(), {r})
    if op == "WRITE":
        return ({a}, set())
    if op == "VEC_STORE":
        return ({a, b, r}, set())
    if op == "VEC_LOAD":
        # Conservador con vectores: una lectura A[i] puede leer cualquier celda de datos
        return ({a, b} | TODAS_CELDAS_DATOS, {r})
    # HALT u otros
    return (set(), set())


def _redirigir_saltos(cuadruplas: list, loc_eliminada: str, loc_siguiente: str | None):
    """Si algún salto apuntaba a una instrucción eliminada, lo redirige a la siguiente viva."""
    if not loc_siguiente:
        return
    for c in cuadruplas:
        if c["operador"] in OPS_SALTO and c["resultado"] == loc_eliminada:
            c["resultado"] = loc_siguiente
            c["tac"] = c["tac"].replace(f"goto L{loc_eliminada}", f"goto L{loc_siguiente}")


def optimizar(codigo_fuente: str) -> dict:
    """Encadena Intermedio -> Optimización (inalcanzable + asignaciones muertas)."""
    inter = generar_intermedio(codigo_fuente)
    if not inter["ok"]:
        return {
            "ok": False,
            "errores": inter["errores"],
            "antes": [],
            "despues": [],
            "eliminadas": [],
            "datos": {},
            "detenido_en": inter.get("detenido_en", "intermedio")
        }

    antes = [dict(c) for c in inter["cuadruplas"]]
    actual = [dict(c) for c in antes]
    eliminadas = []

    # Repetimos hasta que no haya más cambios (punto fijo)
    cambio = True
    while cambio and actual:
        cambio = False

        # --- PASO 1: Eliminación de código inalcanzable (BFS en el CFG) ---
        sucesores = _construir_sucesores(actual)
        alcanzables = set()
        cola = deque([0])
        while cola:
            nodo = cola.popleft()
            if nodo in alcanzables:
                continue
            alcanzables.add(nodo)
            for nxt in sucesores.get(nodo, []):
                if nxt not in alcanzables:
                    cola.append(nxt)

        if len(alcanzables) < len(actual):
            nuevas = []
            for i, c in enumerate(actual):
                if i in alcanzables:
                    nuevas.append(c)
                else:
                    eliminadas.append({
                        "localidad": c["localidad"],
                        "operador": c["operador"],
                        "tac": c["tac"],
                        "tipo": "Código inalcanzable",
                        "motivo": f"Ningún camino de ejecución desde la primera instrucción llega hasta la localidad {c['localidad']}."
                    })
            actual = nuevas
            cambio = True
            continue

        # --- PASO 2: Análisis de variables vivas (hacia atrás) ---
        n = len(actual)
        sucesores = _construir_sucesores(actual)
        uses = []
        defs = []
        for c in actual:
            u, d = _uso_y_definicion(c)
            uses.append(u)
            defs.append(d)

        live_in = [set() for _ in range(n)]
        live_out = [set() for _ in range(n)]

        hubo_cambio_flujo = True
        while hubo_cambio_flujo:
            hubo_cambio_flujo = False
            for i in range(n - 1, -1, -1):
                out_i = set()
                for s in sucesores[i]:
                    out_i |= live_in[s]
                in_i = uses[i] | (out_i - defs[i])
                if out_i != live_out[i] or in_i != live_in[i]:
                    live_out[i] = out_i
                    live_in[i] = in_i
                    hubo_cambio_flujo = True

        # Buscar asignaciones muertas (escriben en una celda que no está viva al salir)
        indices_muertos = []
        for i, c in enumerate(actual):
            if c["operador"] in OPS_ASIGNACION_PURA:
                destino = c["resultado"]
                if destino not in live_out[i]:
                    indices_muertos.append(i)

        if indices_muertos:
            # Eliminamos la primera encontrada (o todas las seguras) y redirigimos saltos si aplica
            set_muertos = set(indices_muertos)
            for i in indices_muertos:
                c = actual[i]
                # Buscar siguiente instrucción que sobrevive para redirigir saltos si existieran
                loc_sig = None
                for j in range(i + 1, n):
                    if j not in set_muertos:
                        loc_sig = actual[j]["localidad"]
                        break
                _redirigir_saltos(actual, c["localidad"], loc_sig)
                eliminadas.append({
                    "localidad": c["localidad"],
                    "operador": c["operador"],
                    "tac": c["tac"],
                    "tipo": "Asignación muerta",
                    "motivo": f"Escribe en M[{c['resultado']}], pero ese valor nunca se lee antes de ser sobrescrito o terminar el programa."
                })

            actual = [c for i, c in enumerate(actual) if i not in set_muertos]
            cambio = True

    # Reindexar cuádruplas resultantes
    despues = []
    for idx, c in enumerate(actual, start=1):
        copia = dict(c)
        copia["indice"] = idx
        despues.append(copia)

    locs_eliminadas = [e["localidad"] for e in eliminadas]

    return {
        "ok": True,
        "errores": [],
        "datos": inter["datos"],
        "antes": antes,
        "despues": despues,
        "eliminadas": eliminadas,
        "localidades_eliminadas": locs_eliminadas,
        "estadisticas": {
            "antes": len(antes),
            "despues": len(despues),
            "eliminadas": len(eliminadas)
        }
    }