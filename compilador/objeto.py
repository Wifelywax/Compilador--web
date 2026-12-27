from compilador.intermedio import generar_intermedio
from compilador.optimizacion import optimizar

# =========================================================
# FASE 7: Generación de Código Objeto (Ensamblador propio)
# =========================================================

MNEMONICOS = {
    "MOV":       "MOVER",
    "ADD":       "SUMAR",
    "SUB":       "RESTAR",
    "MUL":       "MULTIPLICAR",
    "DIV":       "DIVIDIR",
    "SQR":       "CUADRADO",
    "SQRT":      "RAIZ",
    "IF_EQ":     "SALTAR_IGUAL",
    "IF_NE":     "SALTAR_DISTINTO",
    "IF_GE":     "SALTAR_MAYOR_IGUAL",
    "IF_LE":     "SALTAR_MENOR_IGUAL",
    "VEC_STORE": "ESC_VECTOR",
    "VEC_LOAD":  "LEC_VECTOR",
    "INC_LT":    "INC_Y_SALTAR",
    "READ":      "LEER",
    "WRITE":     "IMPRIMIR",
    "HALT":      "PARAR",
}

OPS_SALTO = {"IF_EQ", "IF_NE", "IF_GE", "IF_LE", "INC_LT"}


def _formatear_asm(mnemonico: str, a: str, b: str, r: str, destino_pc) -> str:
    if mnemonico == "PARAR":
        return "PARAR"
    if mnemonico == "LEER":
        return f"LEER M[{r}]"
    if mnemonico == "IMPRIMIR":
        return f"IMPRIMIR M[{a}]"
    if mnemonico in ("MOVER", "CUADRADO", "RAIZ"):
        return f"{mnemonico} M[{r}], M[{a}]"
    if mnemonico in ("SUMAR", "RESTAR", "MULTIPLICAR", "DIVIDIR"):
        return f"{mnemonico} M[{r}], M[{a}], M[{b}]"
    if mnemonico == "ESC_VECTOR":
        return f"ESC_VECTOR BASE({a}), IDX(M[{b}]), M[{r}]"
    if mnemonico == "LEC_VECTOR":
        return f"LEC_VECTOR M[{r}], BASE({a}), IDX(M[{b}])"
    if mnemonico == "INC_Y_SALTAR":
        return f"INC_Y_SALTAR M[{a}], LIM(M[{b}]), @PC{destino_pc} (L{r})"
    # Saltos condicionales
    return f"{mnemonico} M[{a}], M[{b}], @PC{destino_pc} (L{r})"


def generar_objeto(codigo_fuente: str, usar_optimizado: bool = True) -> dict:
    """
    Traduce las cuádruplas (optimizadas por defecto, o sin optimizar si se pide)
    a código objeto de nuestra máquina virtual.
    """
    if usar_optimizado:
        base = optimizar(codigo_fuente)
        if not base["ok"]:
            return {
                "ok": False,
                "errores": base["errores"],
                "instrucciones": [],
                "datos": {},
                "optimizado": True,
                "detenido_en": base.get("detenido_en", "optimizacion")
            }
        cuadruplas = base["despues"]
    else:
        base = generar_intermedio(codigo_fuente)
        if not base["ok"]:
            return {
                "ok": False,
                "errores": base["errores"],
                "instrucciones": [],
                "datos": {},
                "optimizado": False,
                "detenido_en": base.get("detenido_en", "intermedio")
            }
        cuadruplas = base["cuadruplas"]

    # Mapa localidad de origen -> índice PC en el código objeto
    loc_a_pc = {c["localidad"]: idx for idx, c in enumerate(cuadruplas)}

    instrucciones_obj = []
    lineas_texto = []

    for pc, c in enumerate(cuadruplas):
        op = c["operador"]
        mnemonico = MNEMONICOS[op]
        a, b, r = c["arg1"], c["arg2"], c["resultado"]
        destino_pc = loc_a_pc.get(r) if op in OPS_SALTO else None

        texto_asm = _formatear_asm(mnemonico, a, b, r, destino_pc)
        lineas_texto.append(f"{pc:02d}  [L{c['localidad']}]  {texto_asm}")

        instrucciones_obj.append({
            "pc": pc,
            "localidad": c["localidad"],
            "mnemonico": mnemonico,
            "arg1": a,
            "arg2": b,
            "resultado": r,
            "destino_pc": destino_pc,
            "asm": texto_asm
        })

    return {
        "ok": True,
        "errores": [],
        "optimizado": usar_optimizado,
        "datos": base["datos"],
        "instrucciones": instrucciones_obj,
        "codigo_asm": "\n".join(lineas_texto),
        "total": len(instrucciones_obj)
    }