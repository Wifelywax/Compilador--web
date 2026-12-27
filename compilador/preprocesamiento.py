import re


def preprocesar(codigo_fuente: str) -> dict:
    """
    Fase 1 - Preprocesamiento:
    Quita comentarios (; ...), líneas vacías y espacios sobrantes.
    Devuelve el texto original, el texto limpio, los contadores y el detalle por línea.
    """
    lineas_originales = codigo_fuente.splitlines()
    lineas_limpias = []
    detalle_lineas = []

    comentarios_eliminados = 0
    lineas_vacias_eliminadas = 0
    espacios_reducidos = 0

    for num_linea, linea in enumerate(lineas_originales, start=1):
        sin_comentario = linea

        # 1. Quitar comentarios desde ';' hasta el final de la línea
        if ";" in sin_comentario:
            pos = sin_comentario.index(";")
            sin_comentario = sin_comentario[:pos]
            comentarios_eliminados += 1

        # 2. Quitar espacios al inicio/fin y colapsar espacios internos múltiples
        antes_espacios = sin_comentario
        limpia = re.sub(r"[ \t]+", " ", sin_comentario).strip()
        if len(limpia) < len(antes_espacios):
            espacios_reducidos += len(antes_espacios) - len(limpia)

        # 3. Descartar líneas vacías
        if not limpia:
            lineas_vacias_eliminadas += 1
            continue

        lineas_limpias.append(limpia)
        detalle_lineas.append({
            "linea_original": num_linea,
            "texto": limpia
        })

    return {
        "ok": True,
        "antes": codigo_fuente,
        "despues": "\n".join(lineas_limpias),
        "lineas": detalle_lineas,
        "estadisticas": {
            "lineas_originales": len(lineas_originales),
            "lineas_resultado": len(lineas_limpias),
            "comentarios_eliminados": comentarios_eliminados,
            "lineas_vacias_eliminadas": lineas_vacias_eliminadas,
            "espacios_reducidos": espacios_reducidos
        }
    }