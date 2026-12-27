import math
from compilador.objeto import generar_objeto

# =========================================================
# FASE 8: Máquina Virtual propia (solo enteros, máx 10 000 pasos)
# =========================================================

MAX_PASOS = 10000
INT32_MIN = -2147483648
INT32_MAX = 2147483647


def _verificar_desbordamiento(valor: int, loc: str):
    if valor < INT32_MIN or valor > INT32_MAX:
        raise ValueError(
            f"Desbordamiento entero en localidad {loc} (resultado {valor} fuera de rango de 32 bits)."
        )


def _parsear_entradas(entradas_str: str):
    """Convierte '3, 4, -6, 8' o líneas separadas en lista de enteros."""
    texto = (entradas_str or "").replace(",", " ").replace(";", " ")
    partes = texto.split()
    valores = []
    for p in partes:
        try:
            v = int(p)
        except ValueError:
            return None, f"Entrada no entera: '{p}'. Solo se permiten números enteros."
        if v < INT32_MIN or v > INT32_MAX:
            return None, f"Entrada '{p}' fuera del rango entero de 32 bits."
        valores.append(v)
    return valores, None


class MaquinaVirtual:
    def __init__(self, datos_iniciales: dict, instrucciones: list, entradas: list):
        self.memoria = [0] * 100  # Localidades 000..099
        for loc_str, val in datos_iniciales.items():
            idx = int(loc_str)
            if 1 <= idx <= 99:
                self.memoria[idx] = int(val)
        self.memoria[0] = 0  # Loc 000 siempre es 0

        self.instrucciones = instrucciones
        self.entradas = list(entradas)
        self.idx_entrada = 0
        self.pc = 0
        self.pasos_ejecutados = 0
        self.terminado = False
        self.salidas = []
        self.errores = []
        self.historial = []

    def _leer_mem(self, loc_str: str) -> int:
        idx = int(loc_str)
        return 0 if idx == 0 else self.memoria[idx]

    def _escribir_mem(self, loc_str: str, valor: int, loc_inst: str):
        idx = int(loc_str)
        if idx == 0:
            raise ValueError(f"Intento de escribir en la localidad fija 000 desde {loc_inst}.")
        if idx < 1 or idx > 99:
            raise ValueError(f"Dirección de memoria fuera de rango ({idx:03d}) en localidad {loc_inst}.")
        _verificar_desbordamiento(valor, loc_inst)
        self.memoria[idx] = valor

    def ejecutar_un_paso(self) -> bool:
        """Ejecuta una sola instrucción y registra el detalle del paso."""
        if self.terminado or self.errores:
            return False

        if self.pasos_ejecutados >= MAX_PASOS:
            loc_actual = self.instrucciones[self.pc]["localidad"] if 0 <= self.pc < len(self.instrucciones) else "---"
            self.errores.append({
                "localidad": loc_actual,
                "mensaje": f"Se superó el límite de {MAX_PASOS} pasos (posible ciclo infinito) en localidad {loc_actual}."
            })
            self.terminado = True
            return False

        if self.pc < 0 or self.pc >= len(self.instrucciones):
            self.terminado = True
            return False

        inst = self.instrucciones[self.pc]
        mn = inst["mnemonico"]
        loc = inst["localidad"]
        a, b, r = inst["arg1"], inst["arg2"], inst["resultado"]
        pc_actual = self.pc

        celda_modificada = None
        valor_nuevo = None
        entrada_leida = None
        salida_escrita = None
        salto_tomado = False
        siguiente_pc = self.pc + 1

        try:
            if mn == "MOVER":
                val = self._leer_mem(a)
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "SUMAR":
                val = self._leer_mem(a) + self._leer_mem(b)
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "RESTAR":
                val = self._leer_mem(a) - self._leer_mem(b)
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "MULTIPLICAR":
                val = self._leer_mem(a) * self._leer_mem(b)
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "DIVIDIR":
                div = self._leer_mem(b)
                if div == 0:
                    raise ValueError(f"División para cero en localidad {loc} (M[{b}] = 0).")
                # División entera descartando decimales (truncada hacia cero)
                val = int(self._leer_mem(a) / div)
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "CUADRADO":
                v = self._leer_mem(a)
                val = v * v
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "RAIZ":
                v = self._leer_mem(a)
                if v < 0:
                    raise ValueError(f"Raíz cuadrada de número negativo ({v}) en localidad {loc}.")
                val = math.isqrt(v)
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "SALTAR_IGUAL":
                if self._leer_mem(a) == self._leer_mem(b):
                    siguiente_pc = inst["destino_pc"]
                    salto_tomado = True

            elif mn == "SALTAR_DISTINTO":
                if self._leer_mem(a) != self._leer_mem(b):
                    siguiente_pc = inst["destino_pc"]
                    salto_tomado = True

            elif mn == "SALTAR_MAYOR_IGUAL":
                if self._leer_mem(a) >= self._leer_mem(b):
                    siguiente_pc = inst["destino_pc"]
                    salto_tomado = True

            elif mn == "SALTAR_MENOR_IGUAL":
                if self._leer_mem(a) <= self._leer_mem(b):
                    siguiente_pc = inst["destino_pc"]
                    salto_tomado = True

            elif mn == "ESC_VECTOR":
                base = int(a)
                indice = self._leer_mem(b)
                dir_final = base + 1 + indice
                if indice < 0 or dir_final > 99 or dir_final < 1:
                    raise ValueError(
                        f"Índice fuera de rango en localidad {loc}: A[{indice}] apunta a dirección {dir_final:03d} (máximo 099)."
                    )
                val = self._leer_mem(r)
                loc_dest = f"{dir_final:03d}"
                self._escribir_mem(loc_dest, val, loc)
                celda_modificada, valor_nuevo = loc_dest, val

            elif mn == "LEC_VECTOR":
                base = int(a)
                indice = self._leer_mem(b)
                dir_final = base + 1 + indice
                if indice < 0 or dir_final > 99 or dir_final < 1:
                    raise ValueError(
                        f"Índice fuera de rango en localidad {loc}: A[{indice}] apunta a dirección {dir_final:03d} (máximo 099)."
                    )
                val = self.memoria[dir_final]
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val

            elif mn == "INC_Y_SALTAR":
                nuevo_i = self._leer_mem(a) + 1
                self._escribir_mem(a, nuevo_i, loc)
                celda_modificada, valor_nuevo = a, nuevo_i
                limite = self._leer_mem(b)
                if nuevo_i < limite:
                    siguiente_pc = inst["destino_pc"]
                    salto_tomado = True

            elif mn == "LEER":
                if self.idx_entrada >= len(self.entradas):
                    raise ValueError(
                        f"Faltan datos de entrada en localidad {loc} (se pidió el dato #{self.idx_entrada + 1})."
                    )
                val = self.entradas[self.idx_entrada]
                self.idx_entrada += 1
                self._escribir_mem(r, val, loc)
                celda_modificada, valor_nuevo = r, val
                entrada_leida = val

            elif mn == "IMPRIMIR":
                val = self._leer_mem(a)
                self.salidas.append(val)
                salida_escrita = val

            elif mn == "PARAR":
                self.terminado = True

            else:
                raise ValueError(f"Instrucción desconocida '{mn}' en localidad {loc}.")

        except ValueError as ex:
            self.errores.append({"localidad": loc, "mensaje": str(ex)})
            self.terminado = True
            return False

        self.pasos_ejecutados += 1
        self.pc = siguiente_pc

        self.historial.append({
            "paso": self.pasos_ejecutados,
            "pc": pc_actual,
            "localidad": loc,
            "asm": inst["asm"],
            "celda_modificada": celda_modificada,
            "valor_nuevo": valor_nuevo,
            "entrada": entrada_leida,
            "salida": salida_escrita,
            "salto": salto_tomado
        })
        return not self.terminado

    def ejecutar_todo(self):
        while not self.terminado and not self.errores:
            self.ejecutar_un_paso()


def ejecutar_programa(codigo_fuente: str, entradas_str: str = "", usar_optimizado: bool = True) -> dict:
    """Encadena Generación de Objeto -> Ejecución en Máquina Virtual."""
    obj = generar_objeto(codigo_fuente, usar_optimizado=usar_optimizado)
    if not obj["ok"]:
        return {
            "ok": False,
            "errores": obj["errores"],
            "salidas": [],
            "pasos": [],
            "memoria": {},
            "optimizado": usar_optimizado,
            "detenido_en": obj.get("detenido_en", "objeto")
        }

    entradas, err_ent = _parsear_entradas(entradas_str)
    if err_ent is not None:
        return {
            "ok": False,
            "errores": [{"localidad": "E/S", "mensaje": err_ent}],
            "salidas": [],
            "pasos": [],
            "memoria": {},
            "optimizado": usar_optimizado
        }

    vm = MaquinaVirtual(obj["datos"], obj["instrucciones"], entradas)
    vm.ejecutar_todo()

    # Solo devolvemos las celdas de datos usadas o declaradas (más limpio)
    celdas_activas = set(obj["datos"].keys()) | {"000"}
    for h in vm.historial:
        if h["celda_modificada"]:
            celdas_activas.add(h["celda_modificada"])
    memoria_final = {
        loc: vm.memoria[int(loc)]
        for loc in sorted(celdas_activas, key=int)
    }

    return {
        "ok": len(vm.errores) == 0,
        "errores": vm.errores,
        "optimizado": usar_optimizado,
        "salidas": vm.salidas,
        "total_pasos": vm.pasos_ejecutados,
        "pasos": vm.historial,
        "memoria": memoria_final,
        "datos_iniciales": obj["datos"]
    }