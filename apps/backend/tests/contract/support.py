import json
from pathlib import Path
from typing import Any

from jsonschema import Draft202012Validator

from tappy.main import create_app
from tests.support import build_settings

CONTRACT = Path(__file__).parents[2] / "contracts" / "api"
OPENAPI_PATH = CONTRACT / "openapi.json"
EXAMPLES = CONTRACT / "examples"
JSON = "application/json"


def application_contract() -> dict[str, Any]:
    return create_app(build_settings()).openapi()


def published_contract() -> dict[str, Any]:
    contract: dict[str, Any] = json.loads(OPENAPI_PATH.read_text())
    return contract


def canonical_examples() -> dict[str, dict[str, Any]]:
    return {path.stem: json.loads(path.read_text()) for path in sorted(EXAMPLES.glob("*.json"))}


def operations(contract: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
    return [
        (f"{method.upper()} {path}", operation)
        for path, methods in contract["paths"].items()
        for method, operation in methods.items()
    ]


def response_schema(contract: dict[str, Any], operation: str, status: int) -> dict[str, Any]:
    method, path = operation.split(" ", 1)
    answer = contract["paths"][path][method.lower()]["responses"][str(status)]
    schema: dict[str, Any] = answer["content"][JSON]["schema"]
    return schema


def violations(contract: dict[str, Any], operation: str, status: int, body: object) -> list[str]:
    schema = {**response_schema(contract, operation, status), "components": contract["components"]}
    validator = Draft202012Validator(schema)
    return [
        f"{list(error.absolute_path)}: {error.message}" for error in validator.iter_errors(body)
    ]


def shape(value: object) -> object:
    if isinstance(value, dict):
        return {key: shape(item) for key, item in value.items()}
    if isinstance(value, list) and value:
        return [shape(value[0])]
    return None
