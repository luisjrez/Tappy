from http import HTTPStatus
from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel

from tappy.platform.diagnostics import HEADER as REQUEST_ID

SCHEMAS = "#/components/schemas/"
JSON = "application/json"
INVALID_REQUEST = "InvalidRequest"
UNPROCESSABLE = str(HTTPStatus.UNPROCESSABLE_CONTENT.value)
INTERNAL = str(HTTPStatus.INTERNAL_SERVER_ERROR.value)


class ErrorResponse(BaseModel):
    detail: str


class InternalErrorResponse(BaseModel):
    detail: str
    reference: str


class ValidationIssue(BaseModel):
    type: str
    loc: list[str | int]
    msg: str


class ValidationErrorResponse(BaseModel):
    detail: list[ValidationIssue]


def failure(description: str) -> dict[str, Any]:
    return {"model": ErrorResponse, "description": description}


AUTHENTICATED: dict[int | str, dict[str, Any]] = {
    HTTPStatus.UNAUTHORIZED: failure("Not authenticated")
}
ADMINISTRATOR: dict[int | str, dict[str, Any]] = {
    **AUTHENTICATED,
    HTTPStatus.FORBIDDEN: failure("Administrator role required"),
}
OPERATOR: dict[int | str, dict[str, Any]] = {
    **AUTHENTICATED,
    HTTPStatus.FORBIDDEN: failure("Operator role required"),
}


def invalid_request_schemas() -> dict[str, Any]:
    issues = ValidationErrorResponse.model_json_schema(ref_template=SCHEMAS + "{model}")
    return {
        **issues.pop("$defs"),
        "ValidationErrorResponse": issues,
        "ErrorResponse": ErrorResponse.model_json_schema(),
        "InternalErrorResponse": InternalErrorResponse.model_json_schema(),
        INVALID_REQUEST: {
            "title": "InvalidRequest",
            "anyOf": [
                {"$ref": SCHEMAS + "ValidationErrorResponse"},
                {"$ref": SCHEMAS + "ErrorResponse"},
            ],
        },
    }


def unexpected_error() -> dict[str, Any]:
    return {
        "description": "Unexpected error; the reference identifies the request in the server logs",
        "headers": {
            REQUEST_ID: {
                "description": "Reference of the request, also sent on every other answer",
                "schema": {"type": "string"},
            }
        },
        "content": {JSON: {"schema": {"$ref": SCHEMAS + "InternalErrorResponse"}}},
    }


def documented(contract: dict[str, Any]) -> dict[str, Any]:
    schemas = contract["components"]["schemas"]
    schemas.pop("ValidationError")
    schemas.pop("HTTPValidationError")
    schemas.update(invalid_request_schemas())
    for methods in contract["paths"].values():
        for operation in methods.values():
            responses = operation["responses"]
            if UNPROCESSABLE in responses:
                responses[UNPROCESSABLE]["content"] = {
                    JSON: {"schema": {"$ref": SCHEMAS + INVALID_REQUEST}}
                }
            responses[INTERNAL] = unexpected_error()
    return contract


class TappyApi(FastAPI):
    def openapi(self) -> dict[str, Any]:
        if self.openapi_schema is None:
            try:
                self.openapi_schema = documented(super().openapi())
            except Exception:
                self.openapi_schema = None
                raise
        return self.openapi_schema
