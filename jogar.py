"""Start the local game in the default browser. Requires Python 3."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


def main():
    root = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    # The browser keys career saves by origin, including the port.
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 8765), handler)
    except OSError as exc:
        print(f"Não foi possível iniciar na porta 8765. Feche a partida anterior e tente novamente. {exc}")
        raise SystemExit(1) from exc
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"AutoramaWar | Ashford   {url}", flush=True)
        print("Mantenha esta janela aberta. Ctrl+C para encerrar.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
