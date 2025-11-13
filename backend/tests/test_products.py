from .utils import register_and_login


def test_create_list_get_products(client):
    user_id, token = register_and_login(client)
    auth = {"Authorization": f"Bearer {token}"}
    # create
    body = {"name": "Soft Yellow Lamp", "description": "A cozy lamp", "category": "lighting", "price": 19.99}
    r = client.post("/api/products/", json=body, headers=auth)
    assert r.status_code == 200, r.text
    prod = r.json()
    pid = prod["_id"]
    assert prod["name"] == body["name"]
    # list
    r = client.get("/api/products/?limit=10&skip=0")
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 1
    # get by id
    r = client.get(f"/api/products/{pid}")
    assert r.status_code == 200
    assert r.json()["_id"] == pid
    # categories
    r = client.get("/api/products/categories")
    assert r.status_code == 200
    assert "lighting" in r.json()
    # by_ids preserves order
    # create another
    r2 = client.post("/api/products/", json={"name": "Blue Lamp", "category": "lighting", "price": 9.99}, headers=auth)
    assert r2.status_code == 200
    pid2 = r2.json()["_id"]
    r = client.get(f"/api/products/by_ids?ids={pid2},{pid}")
    assert r.status_code == 200
    arr = r.json()
    assert [arr[0]["_id"], arr[1]["_id"]] == [pid2, pid]


def test_product_errors(client):
    # invalid id format
    r = client.get("/api/products/NOTANID")
    # FastAPI validation for path param (regex) returns 422
    assert r.status_code == 422
    # not found valid hex
    r = client.get("/api/products/000000000000000000000000")
    assert r.status_code == 404


