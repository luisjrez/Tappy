from pathlib import Path

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates

from tappy.platform.pages import secured_page
from tappy.sales.attempts import LINK_BACK_PATH, LINK_SUCCESS_PATH

router = APIRouter(include_in_schema=False)
templates = Jinja2Templates(directory=Path(__file__).parent / "templates")
CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"


def return_page(request: Request, heading: str) -> HTMLResponse:
    response = templates.TemplateResponse(
        request=request, name="link_return.html", context={"heading": heading}
    )
    return secured_page(response, csp=CSP, referrer="no-referrer")


@router.get(LINK_SUCCESS_PATH, response_class=HTMLResponse)
def success(request: Request) -> HTMLResponse:
    return return_page(request, "We are checking your payment")


@router.get(LINK_BACK_PATH, response_class=HTMLResponse)
def back(request: Request) -> HTMLResponse:
    return return_page(request, "You left the payment page")
