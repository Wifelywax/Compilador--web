from compilador.lexico import analizar_lexico

# =========================================================
# FASE 3: Análisis Sintáctico (Descendente Recursivo)
# =========================================================

GRAMATICA = """<PROGRAMA>     ::= { <LINEA> FIN_LINEA }
<LINEA>        ::= <DATO> | <DELIMITADOR> | <INSTRUCCION>
<DATO>         ::= LOCALIDAD [ <VALOR> ]
<VALOR>        ::= [ SIGNO ] ( ENTERO | LOCALIDAD )
<DELIMITADOR>  ::= '100' '-' '9' '999' '999' '999'
<INSTRUCCION>  ::= LOCALIDAD SIGNO <CODIGO> <OP1> <OP2> <OP3>
<CODIGO>       ::= ENTERO (1 dígito: 0..9)
<OP1>, <OP2>, <OP3> ::= LOCALIDAD (3 dígitos: 000..999)"""


def nodo(tipo: str, valor=None, hijos=None, linea=None) -> dict:
    """Crea un nodo estándar del árbol sintáctico."""
    res = {"tipo": tipo}
    if valor is not None:
        res["valor"] = valor
    if linea is not None:
        res["linea"] = linea
    if hijos is not None:
        res["hijos"] = hijos
    return res


class Parser:
    """Analizador sintáctico descendente recursivo."""

    def __init__(self, tokens: list):
        self.tokens = tokens
        self.pos = 0
        self.errores = []
        self.lineas_parseadas = []

    def actual(self):
        if self.pos < len(self.tokens):
            return self.tokens[self.pos]
        return None

    def mirar(self, desplazamiento=1):
        idx = self.pos + desplazamiento
        if idx < len(self.tokens):
            return self.tokens[idx]
        return None

    def avanzar(self):
        tok = self.actual()
        self.pos += 1
        return tok

    def saltar_hasta_fin_linea(self):
        while self.actual() and self.actual()["tipo"] != "FIN_LINEA":
            self.avanzar()
        if self.actual() and self.actual()["tipo"] == "FIN_LINEA":
            self.avanzar()

    def registrar_error(self, linea: int, mensaje: str, localidad=None) -> dict:
        err = {"linea": linea, "mensaje": mensaje}
        if localidad is not None:
            err["localidad"] = localidad
        self.errores.append(err)
        return nodo("ERROR", valor=mensaje, linea=linea)

    # <PROGRAMA> ::= { <LINEA> FIN_LINEA }
    def parse_programa(self) -> dict:
        hijos = []
        while self.actual() is not None:
            if self.actual()["tipo"] == "FIN_LINEA":
                self.avanzar()
                continue
            hijos.append(self.parse_linea())
        return nodo("PROGRAMA", hijos=hijos)

    # <LINEA> ::= <DATO> | <DELIMITADOR> | <INSTRUCCION>
    def parse_linea(self) -> dict:
        tok = self.actual()
        linea = tok["linea"]

        if tok["tipo"] != "LOCALIDAD":
            self.saltar_hasta_fin_linea()
            return self.registrar_error(
                linea,
                f"Se esperaba una localidad de 3 dígitos al inicio de la línea (se encontró '{tok['lexema']}')."
            )

        tok_loc = self.avanzar()
        sig = self.actual()

        # Caso 1: Dato sin valor explícito -> "001"
        if sig is None or sig["tipo"] == "FIN_LINEA":
            if sig:
                self.avanzar()
            return self._construir_dato(tok_loc, None, None, linea)

        # Caso 2: Dato con valor sin signo -> "001 25" o "001 100"
        if sig["tipo"] in ("ENTERO", "LOCALIDAD"):
            tok_val = self.avanzar()
            if self.actual() and self.actual()["tipo"] != "FIN_LINEA":
                extra = self.actual()["lexema"]
                self.saltar_hasta_fin_linea()
                return self.registrar_error(
                    linea,
                    f"Sobra '{extra}' en la declaración de dato de la localidad {tok_loc['lexema']}.",
                    localidad=tok_loc["lexema"]
                )
            if self.actual():
                self.avanzar()
            return self._construir_dato(tok_loc, None, tok_val, linea)

        # Caso 3: Empieza con SIGNO -> dato negativo ("001 -5") o instrucción ("101 +0 000 000 001")
        if sig["tipo"] == "SIGNO":
            despues_signo = self.mirar(1)
            tercero = self.mirar(2)

            if (
                despues_signo is not None
                and despues_signo["tipo"] in ("ENTERO", "LOCALIDAD")
                and (tercero is None or tercero["tipo"] == "FIN_LINEA")
            ):
                tok_sig = self.avanzar()
                tok_val = self.avanzar()
                if self.actual():
                    self.avanzar()
                return self._construir_dato(tok_loc, tok_sig, tok_val, linea)

            return self.parse_instruccion(tok_loc, linea)

        self.saltar_hasta_fin_linea()
        return self.registrar_error(
            linea,
            f"Después de la localidad {tok_loc['lexema']} se esperaba un valor entero o un signo (+/-).",
            localidad=tok_loc["lexema"]
        )

    def _construir_dato(self, tok_loc, tok_sig, tok_val, linea) -> dict:
        hijos = [nodo("LOCALIDAD", valor=tok_loc["lexema"])]
        if tok_val is not None:
            valor_str = (tok_sig["lexema"] if tok_sig else "") + tok_val["lexema"]
            hijos.append(nodo("VALOR", valor=valor_str))
        else:
            valor_str = "0"
            hijos.append(nodo("VALOR", valor="0 (implícito)"))

        self.lineas_parseadas.append({
            "clase": "DATO",
            "linea": linea,
            "localidad": tok_loc["lexema"],
            "valor": valor_str
        })
        return nodo("DATO", valor=f"{tok_loc['lexema']} = {valor_str}", hijos=hijos, linea=linea)

    # <INSTRUCCION> ::= LOCALIDAD SIGNO <CODIGO> <OP1> <OP2> <OP3>
    def parse_instruccion(self, tok_loc, linea) -> dict:
        loc = tok_loc["lexema"]
        tok_sig = self.avanzar()

        tok_cod = self.actual()
        if tok_cod is None or tok_cod["tipo"] != "ENTERO" or len(tok_cod["lexema"]) != 1:
            encontrado = tok_cod["lexema"] if tok_cod else "fin de línea"
            self.saltar_hasta_fin_linea()
            return self.registrar_error(
                linea,
                f"En localidad {loc}: después del signo '{tok_sig['lexema']}' se esperaba un código de operación de 1 dígito (0-9), se encontró '{encontrado}'.",
                localidad=loc
            )
        self.avanzar()

        operandos = []
        for num_op in (1, 2, 3):
            tok_op = self.actual()
            if tok_op is None or tok_op["tipo"] == "FIN_LINEA":
                self.saltar_hasta_fin_linea()
                return self.registrar_error(
                    linea,
                    f"En localidad {loc}: falta el operando Op{num_op} (se requieren 3 localidades de 3 dígitos).",
                    localidad=loc
                )
            if tok_op["tipo"] != "LOCALIDAD":
                self.saltar_hasta_fin_linea()
                return self.registrar_error(
                    linea,
                    f"En localidad {loc}: Op{num_op} debe ser una localidad de 3 dígitos (se encontró '{tok_op['lexema']}').",
                    localidad=loc
                )
            operandos.append(self.avanzar())

        if self.actual() and self.actual()["tipo"] != "FIN_LINEA":
            extra = self.actual()["lexema"]
            self.saltar_hasta_fin_linea()
            return self.registrar_error(
                linea,
                f"En localidad {loc}: sobra '{extra}' después de los 3 operandos.",
                localidad=loc
            )
        if self.actual():
            self.avanzar()

        op1, op2, op3 = operandos[0]["lexema"], operandos[1]["lexema"], operandos[2]["lexema"]
        codigo_completo = tok_sig["lexema"] + tok_cod["lexema"]

        es_delimitador = (
            codigo_completo == "-9" and op1 == "999" and op2 == "999" and op3 == "999"
        )
        tipo_nodo = "DELIMITADOR" if es_delimitador else "INSTRUCCION"

        self.lineas_parseadas.append({
            "clase": tipo_nodo,
            "linea": linea,
            "localidad": loc,
            "signo": tok_sig["lexema"],
            "codigo": tok_cod["lexema"],
            "op": codigo_completo,
            "op1": op1,
            "op2": op2,
            "op3": op3
        })

        hijos = [
            nodo("LOCALIDAD", valor=loc),
            nodo("SIGNO", valor=tok_sig["lexema"]),
            nodo("CODIGO", valor=tok_cod["lexema"]),
            nodo("OP1", valor=op1),
            nodo("OP2", valor=op2),
            nodo("OP3", valor=op3),
        ]
        resumen = f"{loc}: {codigo_completo} {op1} {op2} {op3}"
        return nodo(tipo_nodo, valor=resumen, hijos=hijos, linea=linea)


def analizar_sintactico(codigo_fuente: str) -> dict:
    """Encadena Preprocesamiento -> Léxico -> Sintáctico."""
    lex = analizar_lexico(codigo_fuente)
    if not lex["ok"]:
        return {
            "ok": False,
            "gramatica": GRAMATICA,
            "arbol": nodo("PROGRAMA", hijos=[]),
            "lineas": [],
            "errores": lex["errores"],
            "detenido_en": "lexico"
        }

    parser = Parser(lex["tokens"])
    arbol = parser.parse_programa()

    return {
        "ok": len(parser.errores) == 0,
        "gramatica": GRAMATICA,
        "arbol": arbol,
        "lineas": parser.lineas_parseadas,
        "errores": parser.errores
    }