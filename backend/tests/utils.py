from typing import Tuple
import uuid

def register_and_login(client) -> Tuple[str, str]:
    # Generate a unique email per call to avoid clashes across tests
    email = f"test_user_{uuid.uuid4().hex[:8]}@mail.com"
    password = "StrongPass!123"
    name = "Test User"
    r = client.post("/api/auth/register", json={"email": email, "password": password, "name": name})
    assert r.status_code == 200, r.text
    user_id = r.json()["_id"]
    r = client.post("/api/auth/login", data={"username": email, "password": password}, headers={"Content-Type": "application/x-www-form-urlencoded"})
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return user_id, token


