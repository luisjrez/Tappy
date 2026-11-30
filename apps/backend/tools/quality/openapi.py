import json
from pathlib import Path

from pydantic import SecretStr

from quality.api_snapshots import CONTRACT_SECRET, UNREACHABLE_DATABASE_URL
from tappy.main import create_app
from tappy.platform.config import Settings

OPENAPI = Path(__file__).parents[2] / "contracts" / "api" / "openapi.json"


def application_openapi() -> str:
    settings = Settings(
        environment="contract",
        secret_key=CONTRACT_SECRET,
        database_url=SecretStr(UNREACHABLE_DATABASE_URL),
    )
    return json.dumps(create_app(settings).openapi(), indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    OPENAPI.write_text(application_openapi())
