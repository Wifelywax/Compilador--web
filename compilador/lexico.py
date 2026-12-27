from compilador.preprocesamiento import preprocesar

# =========================================================
# FASE 2: Analizador Léxico con AFD y Tabla de Transiciones
# =========================================================

# Estados del AFD y si son de aceptación (y qué token emiten)
ESTADOS = {
    "q0":    {"nombre": "Inicio",      "aceptacion": False, "token": None},
    "q1":    {"nombre": "1 dígito",    "aceptacion": True,  "token": "ENTERO"},
    "q2":    {"nombre": "2 dígitos",   "aceptacion": True,  "token": "ENTERO"},
    "q3":    {"nombre": "3 dígitos",   "aceptacion": True,  "token": "LOCALIDAD"},
    "q4":    {"nombre": "4+ dígitos",  "aceptacion": True,  "token": "ENTERO"},
    "q5":    {"nombre": "Signo +/-",   "aceptacion": True,  "token": "SIGNO"},
    "q_err": {"nombre": "Error",       "aceptacion": True,  "token": "ERROR"},
}

# Tabla de transiciones explícita: TABLA[estado][clase_caracter] = estado_siguiente
# (None significa que el token actual terminó y debe emitirse)
TABLA_TRANSICIONES = {
    "q0":    {"DIGITO": "q1", "SIGNO": "q5", "ESPACIO": "q0", "OTRO": "q_err"},
    "q1":    {"DIGITO": "q2", "SIGNO": None, "ESPACIO": None, "OTRO": None},
    "q2":    {"DIGITO": "q3", "SIGNO": None, "ESPACIO": None, "OTRO": None},
    "q3":    {"DIGITO": "q4", "SIGNO": None, "ESPACIO": None, "OTRO": None},
    "q4":    {"DIGITO": "q4", "SIGNO": None, "ESPACIO": None, "OTRO": None},
    "q5":    {"DIGITO": None, "SIGNO": None, "ESPACIO": None, "OTRO": None},
    "q_err": {"DIGITO": None, "SIGNO": None, "ESPACIO": None, "OTRO": "q_err"},
}


def clasificar_caracter(ch: str) -> str:
    if ch.isdigit():
        return "DIGITO"
    if ch in ("+", "-"):
        return "SIGNO"
    if ch in (" ", "\t"):
        return "ESPACIO"
    return "OTRO"


def analizar_lexico(codigo_fuente: str) -> dict:
    """
    Encadena Preprocesamiento -> Léxico.
    Recorre el texto limpio carácter por carácter usando TABLA_TRANSICIONES.
    """
    prep = preprocesar(codigo_fuente)
    texto = prep["despues"]

    tokens = []
    pasos = []
    errores = []

    lineas = texto.splitlines() if texto else []

    for num_linea, linea in enumerate(lineas, start=1):
        estado = "q0"
        lexema = ""
        col_inicio = 1
        i = 0

        while i < len(linea):
            ch = linea[i]
            clase = clasificar_caracter(ch)
            siguiente = TABLA_TRANSICIONES[estado].get(clase)

            if siguiente is not None:
                # Transición válida dentro del AFD
                pasos.append({
                    "linea": num_linea,
                    "col": i + 1,
                    "char": ch,
                    "clase": clase,
                    "desde": estado,
                    "hacia": siguiente,
                    "accion": "ignorar" if (estado == "q0" and siguiente == "q0") else "consumir"
                })
                if not (estado == "q0" and siguiente == "q0"):
                    if not lexema:
                        col_inicio = i + 1
                    lexema += ch
                estado = siguiente
                i += 1
            else:
                # No hay transición: cerramos y emitimos el token acumulado
                tipo = ESTADOS[estado]["token"]
                token_obj = {
                    "tipo": tipo,
                    "lexema": lexema,
                    "linea": num_linea,
                    "columna": col_inicio
                }
                tokens.append(token_obj)
                if tipo == "ERROR":
                    errores.append({
                        "linea": num_linea,
                        "columna": col_inicio,
                        "lexema": lexema,
                        "mensaje": f"Carácter o símbolo no válido '{lexema}' en línea {num_linea}, columna {col_inicio}."
                    })
                pasos.append({
                    "linea": num_linea,
                    "col": i + 1,
                    "char": ch,
                    "clase": clase,
                    "desde": estado,
                    "hacia": "q0",
                    "accion": f"emitir {tipo}('{lexema}')"
                })
                estado = "q0"
                lexema = ""
                # No incrementamos i para volver a leer el carácter actual desde q0

        # Al terminar la línea, emitimos el último token pendiente si existe
        if lexema:
            tipo = ESTADOS[estado]["token"]
            tokens.append({
                "tipo": tipo,
                "lexema": lexema,
                "linea": num_linea,
                "columna": col_inicio
            })
            if tipo == "ERROR":
                errores.append({
                    "linea": num_linea,
                    "columna": col_inicio,
                    "lexema": lexema,
                    "mensaje": f"Carácter o símbolo no válido '{lexema}' en línea {num_linea}, columna {col_inicio}."
                })
            pasos.append({
                "linea": num_linea,
                "col": len(linea) + 1,
                "char": "\\n",
                "clase": "FIN_LINEA",
                "desde": estado,
                "hacia": "q0",
                "accion": f"emitir {tipo}('{lexema}')"
            })

        # Token separador de fin de línea
        tokens.append({
            "tipo": "FIN_LINEA",
            "lexema": "\\n",
            "linea": num_linea,
            "columna": len(linea) + 1
        })

    return {
        "ok": len(errores) == 0,
        "tokens": tokens,
        "pasos": pasos,
        "errores": errores,
        "tabla": {
            "estados": ESTADOS,
            "transiciones": TABLA_TRANSICIONES,
            "clases": ["DIGITO", "SIGNO", "ESPACIO", "OTRO"]
        }
    }