import json
import secrets
from http.server import BaseHTTPRequestHandler, HTTPServer


class FakePey(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        self.rfile.read(length)
        if self.path != "/codi/qr":
            self.send_response(404)
            self.end_headers()
            return
        qr_id = "FAKE" + secrets.token_hex(4).upper()
        body = json.dumps({"id": qr_id, "qrString": f"FAKE-PEY-QR|{qr_id}"}).encode()
        self.send_response(201)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        body = json.dumps({"items": [], "nextToken": None}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 8099), FakePey).serve_forever()
