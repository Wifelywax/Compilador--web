from compilador.preprocesamiento import preprocesar
from compilador.lexico import analizar_lexico
from compilador.sintactico import analizar_sintactico
from compilador.semantico import analizar_semantico
from compilador.intermedio import generar_intermedio
from compilador.optimizacion import optimizar
from compilador.objeto import generar_objeto
from compilador.maquina_virtual import ejecutar_programa

EJEMPLO_OFICIAL = """
001 0 ; i
002 0 ; n
003 0 ; S
004 0 ; P
005 0 ; temp
006 0 ; A
100 -9 999 999 999 ; Delimitador
101 +0 000 000 001 ; i <- 0
102 +0 000 000 002 ; n <- 0
103 +0 000 000 003 ; S <- 0
104 +0 000 000 004 ; P <- 0
105 +0 000 000 005 ; temp <- 0
106 +0 000 000 006 ; A <- 0
107 +8 000 000 002 ; n <- teclado
108 +8 000 000 005 ; temp <- teclado
109 +5 005 000 111 ; Si temp >= 0, salta a 111
110 -1 000 005 005 ; temp <- 0 - temp
111 +6 006 001 005 ; A[i] <- temp
112 +7 001 002 108 ; i++; si i < n salta a 108
113 +0 000 000 001 ; i <- 0
114 -6 006 001 005 ; temp <- A[i]
115 +1 003 005 003 ; S <- S + temp
116 +7 001 002 114 ; i++; si i < n salta a 114
117 -2 003 002 004 ; P <- S / n
118 -8 004 000 000 ; Pantalla <- P
119 +9 000 000 000 ; Fin
"""


def ejecutar_pruebas():
    print("=== PRUEBAS AUTOMÁTICAS DEL COMPILADOR ===")

    # 1. Preprocesamiento
    r1 = preprocesar(EJEMPLO_OFICIAL)
    assert r1["ok"] and r1["estadisticas"]["lineas_resultado"] == 26
    print("[OK] Fase 1 - Preprocesamiento (26 líneas limpias)")

    # 2. Léxico
    r2 = analizar_lexico(EJEMPLO_OFICIAL)
    assert r2["ok"] and len(r2["errores"]) == 0
    print(f"[OK] Fase 2 - Léxico ({len(r2['tokens'])} tokens)")

    # 3. Sintáctico
    r3 = analizar_sintactico(EJEMPLO_OFICIAL)
    assert r3["ok"] and len(r3["errores"]) == 0
    print(f"[OK] Fase 3 - Sintáctico ({len(r3['lineas'])} nodos)")

    # 4. Semántico
    r4 = analizar_semantico(EJEMPLO_OFICIAL)
    assert r4["ok"] and len(r4["instrucciones"]) == 19
    print("[OK] Fase 4 - Semántico (19 instrucciones válidas)")

    # 5. Intermedio
    r5 = generar_intermedio(EJEMPLO_OFICIAL)
    assert r5["ok"] and r5["total"] == 19
    print("[OK] Fase 5 - Código Intermedio (19 cuádruplas)")

    # 6. Optimización
    r6 = optimizar(EJEMPLO_OFICIAL)
    assert r6["ok"] and r6["estadisticas"]["antes"] == 19 and r6["estadisticas"]["despues"] == 17
    assert set(r6["localidades_eliminadas"]) == {"102", "105"}
    print("[OK] Fase 6 - Optimización (19 -> 17 cuádruplas; eliminadas 102 y 105)")

    # 7. Objeto
    r7 = generar_objeto(EJEMPLO_OFICIAL, usar_optimizado=True)
    assert r7["ok"] and r7["total"] == 17
    print("[OK] Fase 7 - Código Objeto (17 instrucciones ensamblador)")

    # 8. Ejecución con y sin optimización
    r8_opt = ejecutar_programa(EJEMPLO_OFICIAL, "3, 4, -6, 8", usar_optimizado=True)
    assert r8_opt["ok"] and r8_opt["salidas"] == [6]
    print(f"[OK] Fase 8 - Ejecución optimizada: salida = {r8_opt['salidas']} en {r8_opt['total_pasos']} pasos")

    r8_sin = ejecutar_programa(EJEMPLO_OFICIAL, "3, 4, -6, 8", usar_optimizado=False)
    assert r8_sin["ok"] and r8_sin["salidas"] == [6]
    print(f"[OK] Fase 8 - Ejecución sin optimizar: salida = {r8_sin['salidas']} en {r8_sin['total_pasos']} pasos")

    # 9. Errores controlados
    err_sem = analizar_semantico("100 -9 999 999 999\n101 -0 000 000 001\n102 +9 000 000 000")
    assert not err_sem["ok"]
    print("[OK] Validación semántica: rechaza operación inexistente -0")

    err_div = ejecutar_programa(EJEMPLO_OFICIAL, "0, 5", usar_optimizado=True)
    assert not err_div["ok"] and err_div["errores"][0]["localidad"] == "117"
    print("[OK] Validación en ejecución: detecta división para cero en localidad 117")

    print("\n>>> TODAS LAS PRUEBAS PASARON CORRECTAMENTE <<<")


if __name__ == "__main__":
    ejecutar_pruebas()