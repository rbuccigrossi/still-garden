"""Local launcher. Serve only the game, always on the same browser origin."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import webbrowser


class GameHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".js": "text/javascript",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
    }


def main():
    root = Path(__file__).resolve().parents[1] / "dist"
    address = ("127.0.0.1", 8230)
    url = "http://%s:%d/" % address
    try:
        server = ThreadingHTTPServer(address, partial(GameHandler, directory=str(root)))
    except OSError as error:
        sys.exit(f"Cannot start Still Garden at {url}. Check for an open game window. {error}")
    with server:
        print(f"Still Garden is at {url}. Keep this window open while playing.")
        if "--no-browser" not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
