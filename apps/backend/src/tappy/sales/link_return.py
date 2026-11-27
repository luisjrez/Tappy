from pathlib import Path

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates

router = APIRouter(prefix="/payment-links", include_in_schema=False)
templates = Jinja2Templates(directory=Path(__file__).parent / "templates")
HEADINGS = {
    "success": "We are checking your payment",
    "back": "You left the payment page",
}


def return_page(request: Request, outcome: str) -> HTMLResponse:
    response = templates.TemplateResponse(
        request=request, name="link_return.html", context={"heading": HEADINGS[outcome]}
    )
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Content-Security-Policy"] = (
        "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"
    )
    return response


@router.get("/success", response_class=HTMLResponse)
def success(request: Request) -> HTMLResponse:
    return return_page(request, "success")


@router.get("/back", response_class=HTMLResponse)
def back(request: Request) -> HTMLResponse:
    return return_page(request, "back")
