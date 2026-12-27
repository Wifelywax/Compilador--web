from compilador.semantico import analizar_semantico

# =========================================================
# FASE 5: Generación de Código Intermedio (Cuádruplas)
# =========================================================

def instruccion_a_cuadrupla(inst: dict, indice: int) -> dict:
    """Convierte una instrucción validada en una cuádrupla (op, arg1, arg2, resultado)."""
    loc = inst["localidad"]
    op = inst["op"]
    a, b, c = inst["op1"], inst["op2"], inst["op3"]

    mapa = {
        "+0": ("MOV",       a,   "-", c,   f"M[{c}] = M[{a}]"),
        "+1": ("ADD",       a,   b,   c,   f"M[{c}] = M[{a}] + M[{b}]"),
        "-1": ("SUB",       a,   b,   c,   f"M[{c}] = M[{a}] - M[{b}]"),
        "+2": ("MUL",       a,   b,   c,   f"M[{c}] = M[{a}] * M[{b}]"),
        "-2": ("DIV",       a,   b,   c,   f"M[{c}] = M[{a}] / M[{b}]"),
        "+3": ("SQR",       a,   "-", c,   f"M[{c}] = M[{a}] ^ 2"),
        "-3": ("SQRT",      a,   "-", c,   f"M[{c}] = sqrt(M[{a}])"),
        "+4": ("IF_EQ",     a,   b,   c,   f"if M[{a}] == M[{b}] goto L{c}"),
        "-4": ("IF_NE",     a,   b,   c,   f"if M[{a}] != M[{b}] goto L{c}"),
        "+5": ("IF_GE",     a,   b,   c,   f"if M[{a}] >= M[{b}] goto L{c}"),
        "-5": ("IF_LE",     a,   b,   c,   f"if M[{a}] <= M[{b}] goto L{c}"),
        "+6": ("VEC_STORE", a,   b,   c,   f"V({a})[M[{b}]] = M[{c}]"),
        "-6": ("VEC_LOAD",  a,   b,   c,   f"M[{c}] = V({a})[M[{b}]]"),
        "+7": ("INC_LT",    a,   b,   c,   f"M[{a}] = M[{a}] + 1; if M[{a}] < M[{b}] goto L{c}"),
        "+8": ("READ",      "-", "-", c,   f"read M[{c}]"),
        "-8": ("WRITE",     a,   "-", "-", f"write M[{a}]"),
        "+9": ("HALT",      "-", "-", "-", "halt"),
    }

    operador, arg1, arg2, res, tac = mapa[op]

    return {
        "indice": indice,
        "localidad": loc,
        "op_origen": op,
        "operador": operador,
        "arg1": arg1,
        "arg2": arg2,
        "resultado": res,
        "tac": tac
    }


def generar_intermedio(codigo_fuente: str) -> dict:
    """Encadena Semántico -> Código Intermedio (cuádruplas)."""
    sem = analizar_semantico(codigo_fuente)
    if not sem["ok"]:
        return {
            "ok": False,
            "errores": sem["errores"],
            "cuadruplas": [],
            "datos": {},
            "detenido_en": sem.get("detenido_en", "semantico")
        }

    cuadruplas = []
    for idx, inst in enumerate(sem["instrucciones"], start=1):
        cuadruplas.append(instruccion_a_cuadrupla(inst, idx))

    return {
        "ok": True,
        "errores": [],
        "datos": sem["datos"],
        "cuadruplas": cuadruplas,
        "total": len(cuadruplas)
    }