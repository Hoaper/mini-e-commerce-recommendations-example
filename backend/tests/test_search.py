from .utils import register_and_login


def test_search_by_name_and_filters(client):
    _, token = register_and_login(client)
    auth = {"Authorization": f"Bearer {token}"}
    # seed products
    client.post("/api/products/", json={"name": "Yellow Chair", "category": "furniture", "price": 49.0}, headers=auth)
    client.post("/api/products/", json={"name": "Soft Yellow Lamp", "category": "lighting", "price": 19.0}, headers=auth)
    client.post("/api/products/", json={"name": "Blue Sofa", "category": "furniture", "price": 199.0}, headers=auth)
    # search partial, case-insensitive
    r = client.get("/api/search/?q=Yell")
    assert r.status_code == 200
    names = [i["name"] for i in r.json()]
    assert any("Yellow" in n for n in names)
    # filter by category
    r = client.get("/api/search/?q=Yellow&category=lighting")
    assert r.status_code == 200
    items = r.json()
    assert all(i["category"] == "lighting" for i in items)
    # price range
    r = client.get("/api/search/?min_price=20&max_price=1000&category=furniture")
    assert r.status_code == 200
    items = r.json()
    assert all(20.0 <= float(i["price"]) <= 1000.0 for i in items)


