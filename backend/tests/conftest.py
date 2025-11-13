import asyncio
import pytest
from fastapi.testclient import TestClient
from mongomock_motor import AsyncMongoMockClient

from app.main import app
from app.db import get_db


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session")
def test_db():
    client = AsyncMongoMockClient()
    db = client["recoshop_test"]
    return db


@pytest.fixture(scope="session")
def client(test_db):
    # Override the app's DB dependency to use mongomock for tests
    def _override_db():
        return test_db

    app.dependency_overrides[get_db] = _override_db
    with TestClient(app) as c:
        yield c


