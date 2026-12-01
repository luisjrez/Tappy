import re
from collections.abc import Iterator
from http import HTTPStatus
from urllib.parse import urljoin, urlsplit

import pytest
from fastapi.testclient import TestClient

from tappy.identity.models import Role
from tappy.main import create_app
from tests.backoffice.panel_support import sign_in
from tests.payments.pey_support import FakePey
from tests.payments.webhook_support import settings_for
from tests.sales.incident_support import short_payment
from tests.sales.support import ADMIN, OPERATOR_A, PASSWORD
from tests.support import create_identity

ORIGIN = "https://testserver"
PUBLIC_PAGES = ("/admin/login", "/admin/forgot-password")
PANEL_PAGES = ("/admin/sales", "/admin/exceptions")
LINKED = re.compile(r"""(?:href|src)=["']([^"']+)["']""")
CSS_URL = re.compile(r"""(?:@import\s+url|url)\(\s*["']?([^"')]+)["']?\s*\)""")
STYLESHEET = re.compile(r"""<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["']""")
SYSTEM_FONTS = "-apple-system, BlinkMacSystemFont"
FIRST_PARTY_SOURCES = {"'self'", "'none'", "'unsafe-inline'", "data:"}


@pytest.fixture
def client(migrated_database_url: str) -> Iterator[TestClient]:
    for email, role in ((ADMIN, Role.ADMIN), (OPERATOR_A, Role.OPERATOR)):
        create_identity(migrated_database_url, email, PASSWORD, role=role)
    app = create_app(settings_for(migrated_database_url), qr_provider=FakePey().provider())
    with TestClient(app, base_url=ORIGIN) as started:
        yield started


def foreign(reference: str, base: str) -> bool:
    if reference.startswith(("data:", "#", "javascript:")):
        return False
    target = urlsplit(urljoin(base, reference))
    return target.scheme in {"http", "https"} and f"{target.scheme}://{target.netloc}" != ORIGIN


def policy_directives(policy: str) -> dict[str, str]:
    parts = (item.strip().partition(" ") for item in policy.split(";"))
    return {name: value for name, _, value in parts if name}


def panel_paths(client: TestClient, database_url: str) -> tuple[str, ...]:
    sale, exception_id = short_payment(client, database_url)
    return (*PANEL_PAGES, f"/admin/sales/{sale['id']}", f"/admin/exceptions/{exception_id}")


def fetched(client: TestClient, paths: tuple[str, ...]) -> dict[str, str]:
    responses = {path: client.get(path) for path in paths}
    assert {path: response.status_code for path, response in responses.items()} == dict.fromkeys(
        paths, HTTPStatus.OK
    )
    assert all(response.url.path == path for path, response in responses.items())
    return {path: response.text for path, response in responses.items()}


def panel_pages(client: TestClient, database_url: str) -> dict[str, str]:
    private = panel_paths(client, database_url)
    pages = fetched(client, PUBLIC_PAGES)
    sign_in(client)
    return pages | fetched(client, private)


def test_the_panel_references_only_its_own_origin(
    client: TestClient, migrated_database_url: str
) -> None:
    pages = panel_pages(client, migrated_database_url)
    stylesheets = {
        urljoin(f"{ORIGIN}{path}", href)
        for path, html in pages.items()
        for href in STYLESHEET.findall(html)
    }
    styles = {sheet: client.get(sheet).text for sheet in stylesheets}

    in_pages = [
        (path, reference)
        for path, html in pages.items()
        for reference in LINKED.findall(html) + CSS_URL.findall(html)
        if foreign(reference, f"{ORIGIN}{path}")
    ]
    in_styles = [
        (sheet, reference)
        for sheet, css in styles.items()
        for reference in CSS_URL.findall(css)
        if foreign(reference, sheet)
    ]

    assert stylesheets
    assert in_pages == []
    assert in_styles == []


def test_the_panel_uses_system_fonts_and_every_linked_asset_is_served(
    client: TestClient, migrated_database_url: str
) -> None:
    pages = panel_pages(client, migrated_database_url)
    assets = {
        urljoin(f"{ORIGIN}{path}", reference)
        for path, html in pages.items()
        for reference in LINKED.findall(html)
        if "/admin/static/" in urljoin(f"{ORIGIN}{path}", reference)
    }

    assert all(SYSTEM_FONTS in html and "Inter Var" not in html for html in pages.values())
    assert assets
    assert {asset: client.get(asset).status_code for asset in assets} == dict.fromkeys(
        assets, HTTPStatus.OK
    )


def test_panel_pages_restrict_styles_and_fonts_to_their_own_origin(
    client: TestClient, migrated_database_url: str
) -> None:
    paths = (*PUBLIC_PAGES, *panel_paths(client, migrated_database_url))
    sign_in(client)
    policies = {path: client.get(path).headers.get("content-security-policy", "") for path in paths}
    reset = client.get("/password-reset").headers["content-security-policy"]

    for path, policy in policies.items():
        directives = policy_directives(policy)
        sources = {source for value in directives.values() for source in value.split()}
        assert sources <= FIRST_PARTY_SOURCES, path
        assert directives.get("default-src") == "'self'", path
        assert directives.get("font-src") == "'self'", path
        assert directives.get("style-src", "").startswith("'self'"), path
        assert directives.get("frame-ancestors") == "'none'", path
    assert reset.startswith("default-src 'none'; script-src 'nonce-")
