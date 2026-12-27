import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

from compilador.preprocesamiento import preprocesar
from compilador.lexico import analizar_lexico
from compilador.sintactico import analizar_sintactico
from compilador.semantico import analizar_semantico
from compilador.intermedio import generar_intermedio
from compilador.optimizacion import optimizar

PUERTO = 8000
CARPETA_WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")


class ManejadorCompilador(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=CARPETA_WEB, **kwargs)

    def do_GET(self):
        if self.path == "/api/info":
            self.responder_json({
                "nombre": "Compilador Didáctico",
                "lenguaje": "Python",
                "estado": "activo",
                "fases": 8
            })
            return
        super().do_GET()

    def do_POST(self):
        largo = int(self.headers.get("Content-Length", 0))
        cuerpo_texto = self.rfile.read(largo).decode("utf-8")

        if self.path == "/api/preprocesar":
            self.responder_json(preprocesar(cuerpo_texto))
            return

        if self.path == "/api/analizar-lexico":
            self.responder_json(analizar_lexico(cuerpo_texto))
            return

        if self.path == "/api/analizar-sintactico":
            self.responder_json(analizar_sintactico(cuerpo_texto))
            return

        if self.path == "/api/analizar-semantico":
            self.responder_json(analizar_semantico(cuerpo_texto))
            return

        if self.path == "/api/generar-intermedio":
            self.responder_json(generar_intermedio(cuerpo_texto))
            return

        if self.path == "/api/optimizar":
            self.responder_json(optimizar(cuerpo_texto))
            return

        self.responder_json({"ok": False, "error": f"Ruta no encontrada: {self.path}"}, codigo=404)

    def responder_json(self, datos, codigo=200):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)


if __name__ == "__main__":
    servidor = HTTPServer(("localhost", PUERTO), ManejadorCompilador)
    print(f"Servidor listo en http://localhost:{PUERTO}")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
        servidor.server_close()