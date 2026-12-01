import re

from fastapi.testclient import TestClient

from tests.sales.support import ADMIN, PASSWORD

CSRF_FIELD = re.compile(r'name="csrftoken" value="([^"]+)"')


def csrf(client: TestClient, path: str) -> str:
    match = CSRF_FIELD.search(client.get(path).text)
    assert match is not None
    return match.group(1)


def sign_in(client: TestClient, email: str = ADMIN) -> None:
    client.post(
        "/admin/login",
        data={"username": email, "password": PASSWORD, "csrftoken": csrf(client, "/admin/login")},
    )
