from http import HTTPStatus
from typing import Any

from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi
from pydantic import BaseModel

SCHEMAS = "#/components/schemas/"
JSON = "application/json"
INVALID_REQUEST = "HTTPValidationError"
UNPROCESSABLE = str(HTTPStatus.UNPROCESSABLE_CONTENT.value)


class ErrorResponse(BaseModel):
    detail: str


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
        INVALID_REQUEST: {
            "title": "InvalidRequest",
            "anyOf": [
                {"$ref": SCHEMAS + "ValidationErrorResponse"},
                {"$ref": SCHEMAS + "ErrorResponse"},
            ],
        },
    }


class TappyApi(FastAPI):
    def openapi(self) -> dict[str, Any]:
        if self.openapi_schema is None:
            contract = get_openapi(title=self.title, version=self.version, routes=self.routes)
            schemas = contract["components"]["schemas"]
            schemas.pop("ValidationError")
            schemas.update(invalid_request_schemas())
            for methods in contract["paths"].values():
                for operation in methods.values():
                    answer = operation["responses"].get(UNPROCESSABLE)
                    if answer is not None:
                        answer["content"] = {JSON: {"schema": {"$ref": SCHEMAS + INVALID_REQUEST}}}
            self.openapi_schema = contract
        return self.openapi_schema
