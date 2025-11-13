from .utils import register_and_login
import uuid


def test_register_login_me(client):
    # register + login
    user_id, token = register_and_login(client)
    assert user_id
    assert token
    # me
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    data = r.json()
    assert data["_id"] == user_id
    # email should be present and look like an email
    assert "@" in data["email"]


def test_register_duplicate_email(client):
    # use unique email and attempt to register twice
    email = f"dup_{uuid.uuid4().hex[:8]}@mail.com"
    r1 = client.post("/api/auth/register", json={"email": email, "password": "x", "name": "Dup"})
    assert r1.status_code == 200, r1.text
    r2 = client.post("/api/auth/register", json={"email": email, "password": "x", "name": "Dup"})
    assert r2.status_code == 400
    assert "already" in r2.json()["detail"].lower()


def test_login_invalid_credentials(client):
    r = client.post("/api/auth/login", data={"username": "nope@mail.com", "password": "bad"}, headers={"Content-Type": "application/x-www-form-urlencoded"})
    assert r.status_code == 400


