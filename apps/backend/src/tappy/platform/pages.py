from fastapi.responses import HTMLResponse


def secured_page(response: HTMLResponse, csp: str, referrer: str) -> HTMLResponse:
    response.headers["Referrer-Policy"] = referrer
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Content-Security-Policy"] = csp
    return response
