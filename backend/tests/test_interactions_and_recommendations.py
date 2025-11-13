from bson import ObjectId
from .utils import register_and_login


def test_interactions_likes_cart_and_recommendations(client):
    user_id, token = register_and_login(client)
    auth = {"Authorization": f"Bearer {token}"}
    # seed products
    pids = []
    for name, cat, price in [
        ("Comfy Chair", "furniture", 49.0),
        ("Ergo Desk", "furniture", 149.0),
        ("Soft Yellow Lamp", "lighting", 19.0),
        ("Blue Lamp", "lighting", 9.0),
    ]:
        r = client.post("/api/products/", json={"name": name, "category": cat, "price": price}, headers=auth)
        assert r.status_code == 200
        pids.append(r.json()["_id"])
    # interactions: like two, cart one, view one
    def create_interaction(pid, t):
        r = client.post("/api/interactions/", json={"user_id": user_id, "product_id": pid, "type": t}, headers=auth)
        assert r.status_code == 200
    create_interaction(pids[0], "like")
    create_interaction(pids[1], "cart")
    create_interaction(pids[2], "view")
    create_interaction(pids[3], "like")
    # likes
    r = client.get(f"/api/interactions/likes/{user_id}", headers=auth)
    assert r.status_code == 200
    liked_ids = r.json()["ids"]
    assert set(liked_ids) == {pids[0], pids[3]}
    # cart
    r = client.get(f"/api/interactions/cart/{user_id}", headers=auth)
    assert r.status_code == 200
    cart_ids = r.json()["ids"]
    assert set(cart_ids) == {pids[1]}
    # recommendations should return a list
    r = client.get(f"/api/recommendations/user/{user_id}", headers=auth)
    assert r.status_code == 200
    recs = r.json()
    assert isinstance(recs, list)
    assert all("product_id" in x and "score" in x for x in recs)


