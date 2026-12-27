from compilador.sintactico import analizar_sintactico

# =========================================================
# FASE 4: Análisis Semántico (dos pasadas + uso de memoria)
# =========================================================

INFO_OPS = {
    "+0": {"nombre": "MOVE",      "ceros": [2],       "salto": False, "escritura": [3], "lectura": [1]},
    "+1": {"nombre": "SUMA",      "ceros": [],        "salto": False, "escritura": [3], "lectura": [1, 2]},
    "-1": {"nombre": "RESTA",     "ceros": [],        "salto": False, "escritura": [3], "lectura": [1, 2]},
    "+2": {"nombre": "MULT",      "ceros": [],        "salto": False, "escritura": [3], "lectura": [1, 2]},
    "-2": {"nombre": "DIV",       "ceros": [],        "salto": False, "escritura": [3], "lectura": [1, 2]},
    "+3": {"nombre": "CUADRADO",  "ceros": [2],       "salto": False, "escritura": [3], "lectura": [1]},
    "-3": {"nombre": "RAIZ",      "ceros": [2],       "salto": False, "escritura": [3], "lectura": [1]},
    "+4": {"nombre": "SALTA_EQ",  "ceros": [],        "salto": True,  "escritura": [],  "lectura": [1, 2]},
    "-4": {"nombre": "SALTA_NE",  "ceros": [],        "salto": True,  "escritura": [],  "lectura": [1, 2]},
    "+5": {"nombre": "SALTA_GE",  "ceros": [],        "salto": True,  "escritura": [],  "lectura": [1, 2]},
    "-5": {"nombre": "SALTA_LE",  "ceros": [],        "salto": True,  "escritura": [],  "lectura": [1, 2]},
    "+6": {"nombre": "VEC_ESC",   "ceros": [],        "salto": False, "escritura": [],  "lectura": [1, 2, 3]},
    "-6": {"nombre": "VEC_LEC",   "ceros": [],        "salto": False, "escritura": [3], "lectura": [1, 2]},
    "+7": {"nombre": "INC_SALTA", "ceros": [],        "salto": True,  "escritura": [1], "lectura": [1, 2]},
    "+8": {"nombre": "LEER",      "ceros": [1, 2],    "salto": False, "escritura": [3], "lectura": []},
    "-8": {"nombre": "IMPRIMIR",  "ceros": [2, 3],    "salto": False, "escritura": [],  "lectura": [1]},
    "+9": {"nombre": "FIN",       "ceros": [1, 2, 3], "salto": False, "escritura": [],  "lectura": []},
}


def es_rango_datos(loc_str: str) -> bool:
    num = int(loc_str)
    return 0 <= num <= 99


def describir_instruccion(op: str, op1: str, op2: str, op3: str) -> str:
    textos = {
        "+0": f"mem[{op3}] <- mem[{op1}]",
        "+1": f"mem[{op3}] <- mem[{op1}] + mem[{op2}]",
        "-1": f"mem[{op3}] <- mem[{op1}] - mem[{op2}]",
        "+2": f"mem[{op3}] <- mem[{op1}] * mem[{op2}]",
        "-2": f"mem[{op3}] <- mem[{op1}] / mem[{op2}]",
        "+3": f"mem[{op3}] <- mem[{op1}] ^ 2",
        "-3": f"mem[{op3}] <- sqrt(mem[{op1}])",
        "+4": f"si mem[{op1}] == mem[{op2}] salta a {op3}",
        "-4": f"si mem[{op1}] != mem[{op2}] salta a {op3}",
        "+5": f"si mem[{op1}] >= mem[{op2}] salta a {op3}",
        "-5": f"si mem[{op1}] <= mem[{op2}] salta a {op3}",
        "+6": f"vector({op1})[mem[{op2}]] <- mem[{op3}]",
        "-6": f"mem[{op3}] <- vector({op1})[mem[{op2}]]",
        "+7": f"mem[{op1}]++; si mem[{op1}] < mem[{op2}] salta a {op3}",
        "+8": f"mem[{op3}] <- teclado",
        "-8": f"pantalla <- mem[{op1}]",
        "+9": "FIN del programa",
    }
    return textos.get(op, op)


def analizar_semantico(codigo_fuente: str) -> dict:
    """Encadena Sintáctico -> Semántico en dos pasadas."""
    sint = analizar_sintactico(codigo_fuente)
    if not sint["ok"]:
        return {
            "ok": False,
            "errores": sint["errores"],
            "instrucciones": [],
            "datos": {},
            "uso_memoria": [],
            "detenido_en": sint.get("detenido_en", "sintactico")
        }

    lineas = sint["lineas"]
    errores = []
    datos = {"000": 0}
    locs_instrucciones = set()
    delimitadores = 0
    tiene_fin = False

    def agregar_error(localidad, campos, mensaje, sugerencia):
        errores.append({
            "localidad": localidad,
            "campos": campos,
            "mensaje": mensaje,
            "sugerencia": sugerencia
        })

    # ---------- PASADA 1: recolectar localidades, delimitadores y datos ----------
    for item in lineas:
        clase = item["clase"]
        loc = item["localidad"]
        loc_num = int(loc)

        if clase == "DELIMITADOR":
            delimitadores += 1
            if loc != "100":
                agregar_error(
                    loc, ["s", "o"],
                    f"El delimitador -9 999 999 999 debe estar en la localidad 100 (está en {loc}).",
                    "Coloca el delimitador exactamente en la localidad 100."
                )
        elif clase == "DATO":
            if not es_rango_datos(loc):
                agregar_error(
                    loc, ["valor"],
                    f"La localidad de dato {loc} está fuera del área de datos (000–099).",
                    "Declara los datos únicamente entre 001 y 099."
                )
            elif loc == "000":
                agregar_error(
                    loc, ["valor"],
                    "La localidad 000 es una constante fija en 0 y no se puede modificar.",
                    "Usa otra localidad a partir de 001."
                )
            elif loc in datos:
                agregar_error(
                    loc, ["valor"],
                    f"La localidad de dato {loc} está duplicada.",
                    "Deja una sola declaración para esa localidad."
                )
            else:
                datos[loc] = int(item["valor"])
        elif clase == "INSTRUCCION":
            if loc_num < 101:
                agregar_error(
                    loc, ["s", "o"],
                    f"La instrucción en {loc} debe ir a partir de la localidad 101.",
                    "Mueve la instrucción después del delimitador 100."
                )
            elif loc in locs_instrucciones:
                agregar_error(
                    loc, ["s", "o"],
                    f"La localidad de instrucción {loc} está duplicada.",
                    "Cada instrucción debe tener una localidad única."
                )
            else:
                locs_instrucciones.add(loc)

    if delimitadores == 0:
        agregar_error(
            "100", ["s", "o"],
            "Falta el delimitador obligatorio '100 -9 999 999 999'.",
            "Agrega la fila fija 100 -9 999 999 999 entre datos e instrucciones."
        )
    elif delimitadores > 1:
        agregar_error(
            "100", ["s", "o"],
            f"Hay {delimitadores} delimitadores; solo se permite uno.",
            "Elimina los delimitadores repetidos y deja solo el de la localidad 100."
        )

    # ---------- PASADA 2: validar operaciones, operandos, saltos y uso de memoria ----------
    instrucciones_anotadas = []
    memoria_info = {
        loc: {"localidad": loc, "valor_inicial": val, "declarada": True, "lecturas": 0, "escrituras": 0}
        for loc, val in datos.items()
    }

    def registrar_uso(loc_mem: str, tipo: str):
        if loc_mem not in memoria_info:
            memoria_info[loc_mem] = {
                "localidad": loc_mem,
                "valor_inicial": 0,
                "declarada": False,
                "lecturas": 0,
                "escrituras": 0
            }
        if tipo == "lectura":
            memoria_info[loc_mem]["lecturas"] += 1
        else:
            memoria_info[loc_mem]["escrituras"] += 1

    for item in lineas:
        if item["clase"] != "INSTRUCCION":
            continue

        loc = item["localidad"]
        op = item["op"]
        ops = {1: item["op1"], 2: item["op2"], 3: item["op3"]}

        # 1. Verificar que el código de operación exista (-0 y -7 no existen)
        if op not in INFO_OPS:
            sug = "Usa +0 para MOVE o +7 para Incrementa y prueba." if op in ("-0", "-7") else "Elige una operación válida de la lista."
            agregar_error(
                loc, ["s", "o"],
                f"En {loc}: la operación '{op}' no existe en el pseudolenguaje.",
                sug
            )
            continue

        info = INFO_OPS[op]
        if op == "+9":
            tiene_fin = True

        # 2. Verificar operandos que obligatoriamente deben ser 000
        for num_op in info["ceros"]:
            if ops[num_op] != "000":
                agregar_error(
                    loc, [f"op{num_op}"],
                    f"En {loc} ({op} {info['nombre']}): Op{num_op} debe ser 000 (tiene '{ops[num_op]}').",
                    f"Cambia Op{num_op} a 000."
                )

        # 3. Verificar operandos de lectura (000..099)
        for num_op in info["lectura"]:
            val_op = ops[num_op]
            if not es_rango_datos(val_op):
                agregar_error(
                    loc, [f"op{num_op}"],
                    f"En {loc} ({op}): Op{num_op}='{val_op}' apunta fuera del área de datos (000–099).",
                    f"Cambia Op{num_op} a una localidad entre 000 y 099."
                )
            else:
                registrar_uso(val_op, "lectura")

        # 4. Verificar operandos de escritura (001..099; nunca 000)
        for num_op in info["escritura"]:
            val_op = ops[num_op]
            if val_op == "000":
                agregar_error(
                    loc, [f"op{num_op}"],
                    f"En {loc} ({op}): no se puede escribir en la localidad 000 (siempre vale 0).",
                    f"Cambia Op{num_op} a una localidad de datos entre 001 y 099."
                )
            elif not es_rango_datos(val_op):
                agregar_error(
                    loc, [f"op{num_op}"],
                    f"En {loc} ({op}): Op{num_op}='{val_op}' está fuera del área de datos (001–099).",
                    f"Cambia Op{num_op} a una localidad entre 001 y 099."
                )
            else:
                registrar_uso(val_op, "escritura")

        # 5. Verificar destino de salto (Op3 debe ser instrucción existente >= 101)
        if info["salto"]:
            dest = ops[3]
            if int(dest) < 101 or dest not in locs_instrucciones:
                agregar_error(
                    loc, ["op3"],
                    f"En {loc} ({op}): el salto apunta a '{dest}', pero no existe esa instrucción.",
                    "Cambia Op3 a una localidad de instrucción existente (desde 101)."
                )

        instrucciones_anotadas.append({
            "localidad": loc,
            "op": op,
            "operacion": info["nombre"],
            "op1": ops[1],
            "op2": ops[2],
            "op3": ops[3],
            "salto": info["salto"],
            "descripcion": describir_instruccion(op, ops[1], ops[2], ops[3])
        })

    if not tiene_fin:
        agregar_error(
            "101", ["s", "o"],
            "El programa no tiene ninguna instrucción de fin (+9 000 000 000).",
            "Agrega una instrucción '+ 9 000 000 000' al final del programa."
        )

    uso_memoria = sorted(memoria_info.values(), key=lambda x: int(x["localidad"]))

    return {
        "ok": len(errores) == 0,
        "errores": errores,
        "datos": datos,
        "instrucciones": instrucciones_anotadas,
        "uso_memoria": uso_memoria
    }