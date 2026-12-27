# Compilador--web

## 1. Arquitectura general del proyecto
- **Backend (Python 3 puro, sin librerías externas):** todo el compilador corre en `servidor.py` (usando `http.server` y `json`) y está separado en un archivo por fase dentro de la carpeta `compilador/`.
- **Frontend (HTML, CSS y JS puros):** vive en `web/`. El editor es una tabla tipo Excel que simula la memoria RAM (`000–099` para datos, `100` delimitador fijo y `101+` instrucciones).
- **Regla de parada:** si una fase detecta un error, las fases siguientes no se ejecutan y se informa la localidad exacta.

---

## 2. Resumen de las 8 fases (qué recibe, qué hace, qué entrega y dónde está)

| Fase | Archivo en Python | Qué recibe | Qué hace | Qué entrega |
|---|---|---|---|---|
| **1. Preprocesamiento** | `compilador/preprocesamiento.py` | Código fuente en texto plano | Quita comentarios (`; ...`), líneas vacías y espacios sobrantes | Texto limpio + contadores |
| **2. Análisis Léxico** | `compilador/lexico.py` | Texto limpio de Fase 1 | Recorre carácter por carácter con un **AFD** programado a mano usando `TABLA_TRANSICIONES` | Lista de tokens (`LOCALIDAD`, `ENTERO`, `SIGNO`, `ERROR`) + pasos para animar el grafo |
| **3. Análisis Sintáctico** | `compilador/sintactico.py` | Lista de tokens de Fase 2 | Valida la estructura de cada línea con una **gramática BNF** y un parser **descendente recursivo** (`Parser`) | Árbol sintáctico desplegable + líneas clasificadas (`DATO`, `DELIMITADOR`, `INSTRUCCION`) |
| **4. Análisis Semántico** | `compilador/semantico.py` | Líneas parseadas de Fase 3 | Valida en **dos pasadas**: que no existan `-0`/`-7`, operandos `000` obligatorios, no escribir en `000`, saltos a instrucciones existentes `>= 101`, un solo delimitador y al menos un `+9` | Instrucciones anotadas + tabla de uso de memoria + errores con celda exacta |
| **5. Código Intermedio** | `compilador/intermedio.py` | Instrucciones válidas de Fase 4 | Traduce cada instrucción a una **cuádrupla** `(Operador, Arg1, Arg2, Resultado)` y código de tres direcciones (TAC) | Lista de cuádruplas (19 en el ejemplo oficial; el delimitador no genera cuádrupla) |
| **6. Optimización** | `compilador/optimizacion.py` | Cuádruplas de Fase 5 | Construye el grafo de flujo (CFG) para borrar **código inalcanzable** y aplica análisis de **variables vivas** para borrar **asignaciones muertas** (siendo conservador con vectores) | Cuádruplas optimizadas + motivo de cada eliminación (en el ejemplo pasa de 19 a 17, quitando `102` y `105`) |
| **7. Código Objeto** | `compilador/objeto.py` | Cuádruplas (optimizadas o sin optimizar) | Traduce a **ensamblador propio** (`MOVER`, `SUMAR`, `SALTAR_MAYOR_IGUAL`, `ESC_VECTOR`, `PARAR`, etc.) y resuelve cada salto a su índice `PC` | Programa en ensamblador recordando la localidad de origen de cada instrucción |
| **8. Ejecución (VM)** | `compilador/maquina_virtual.py` | Datos iniciales + código objeto + entradas | Ejecuta paso a paso en una **Máquina Virtual** de enteros (`MaquinaVirtual`), controlando división para cero, raíz de negativo, índice `> 099`, desbordamiento y tope de 10 000 pasos | Salida en pantalla, memoria final e historial paso a paso para animar la RAM |

---

## 3. Recorrido de un dato por las 8 fases (ejemplo: instrucción `110 -1 000 005 005 ; temp <- 0 - temp`)
1. **Preprocesamiento:** borra `; temp <- 0 - temp` y deja `110 -1 000 005 005`.
2. **Léxico (AFD):** lee carácter por carácter y emite `LOCALIDAD("110")`, `SIGNO("-")`, `ENTERO("1")`, `LOCALIDAD("000")`, `LOCALIDAD("005")`, `LOCALIDAD("005")`.
3. **Sintáctico:** verifica que cumple `<LOCALIDAD> <SIGNO> <CODIGO> <OP1> <OP2> <OP3>` y crea el nodo `INSTRUCCION` en el árbol.
4. **Semántico:** confirma que `-1` (RESTA) existe, que `000` y `005` están en rango de datos y que no intenta escribir en `000`.
5. **Intermedio:** genera la cuádrupla `(SUB, 000, 005, 005)` → `M[005] = M[000] - M[005]`.
6. **Optimización:** comprueba que `005` sí se lee en la instrucción siguiente (`111`), por lo tanto está viva y **no** se elimina.
7. **Objeto:** genera `RESTAR M[005], M[000], M[005]` guardando su origen `[L110]`.
8. **Ejecución (VM):** cuando entra `-6` en `005`, calcula `0 - (-6) = 6`, escribe `6` en `M[005]` y enciende el destello verde en la tabla RAM.

---

## 4. Preguntas probables del profesor (y cómo responder)

1. **¿Por qué el optimizador eliminó las instrucciones `102` y `105` en el ejemplo?**
   - Porque `102` pone `n = 0` (`002`) y `105` pone `temp = 0` (`005`), pero inmediatamente en `107` y `108` el programa lee desde teclado y sobrescribe `002` y `005` sin haber leído esos ceros antes. Son **asignaciones muertas**.
2. **¿Cómo garantizan que la optimización no dañe los vectores (`+6` / `-6`)?**
   - En `optimizacion.py`, cuando aparece una lectura de vector (`VEC_LOAD`), el análisis de variables vivas es **conservador**: marca todas las celdas de datos como potencialmente vivas para no borrar por error un valor que el vector vaya a leer.
3. **¿Cómo se calcula la dirección de `A[i]` en memoria?**
   - Según la especificación, `006` es la base del vector y `A[0]` empieza en `007`, así que la fórmula es `base + 1 + contenido(iii)`, validando que nunca pase de `099`.
4. **¿Qué diferencia hay entre un error léxico, uno sintáctico y uno semántico en su compilador?**
   - **Léxico:** carácter ilegal (ej. escribir una letra `a` en un operando).
   - **Sintáctico:** estructura incompleta o mal formada (ej. borrar `Op3` de una instrucción).
   - **Semántico:** la estructura está bien, pero viola reglas del lenguaje (ej. usar `-0` o `-7`, escribir en `000`, o saltar a una instrucción que no existe).
5. **¿Usaron librerías externas o generadores como Lex/Yacc?**
   - No. Todo el AFD, el parser descendente recursivo, el optimizador y la máquina virtual están programados desde cero en Python puro, y el servidor usa solo `http.server` de la librería estándar.

---

## 5. Guion de demostración en vivo (3–5 minutos)
1. **Arranque:** abrir la app con `run.bat`, mostrar el LED verde y la interfaz estilo RAM.
2. **Editor:** clic en **Cargar ejemplo** → mostrar filas fantasma (`001–006`), delimitador fijo (`100`) y clic en **Ver fuente**.
3. **Compilación completa:** clic en **Compilar** y recorrer rápido las pestañas:
   - **1. Preproc.:** antes/después sin comentarios.
   - **2. Léxico:** darle a **▶ Reproducir** en el diagrama AFD unos segundos.
   - **3. Sintáctico:** expandir una instrucción en el árbol desplegable.
   - **4. Semántico:** mostrar instrucciones anotadas y tabla de uso de memoria.
   - **5. Intermedio:** mostrar las 19 cuádruplas.
   - **6. Optimización:** mostrar que bajó de 19 a 17 (quitando `102` y `105`) y que en el editor salen atenuadas.
   - **7. Objeto:** mostrar el ensamblador propio con `PC` y `Loc origen`.
4. **Ejecución visual:** ir a **8. Ejecución**, dejar `3, 4, -6, 8`, clic en **⚡ Ejecutar VM** y luego **▶ Reproducir en RAM** para que el profe vea nacer `007=4`, `008=6`, `009=8` e imprimirse `6`.
5. **Prueba rápida de optimización y error:** desmarcar *"Usar código optimizado"* y ejecutar de nuevo (vuelve a dar `6`). Luego cambiar la entrada a `0` y ejecutar para mostrar el error de división para cero en localidad `117`.