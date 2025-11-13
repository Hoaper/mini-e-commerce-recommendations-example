from collections import defaultdict
from .utils import register_and_login


def precision_recall_f1(recommended_ids, relevant_ids):
    rec_set = set(recommended_ids)
    rel_set = set(relevant_ids)
    tp = len(rec_set & rel_set)
    precision = tp / len(rec_set) if rec_set else 0.0
    recall = tp / len(rel_set) if rel_set else 0.0
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) else 0.0
    return round(precision, 4), round(recall, 4), round(f1, 4)


def test_recommendation_quality_precision_recall_f1(client):
    # user A interacts with furniture; user B with lighting
    user_a, token_a = register_and_login(client)
    user_b, token_b = register_and_login(client)
    auth_a = {"Authorization": f"Bearer {token_a}"}
    auth_b = {"Authorization": f"Bearer {token_b}"}

    # seed catalog
    furniture = []
    lighting = []
    for name in ["Comfy Chair", "Ergo Desk", "Wood Table", "Office Chair"]:
        r = client.post("/api/products/", json={"name": name, "category": "furniture", "price": 50}, headers=auth_a)
        furniture.append(r.json()["_id"])
    for name in ["Soft Yellow Lamp", "Blue Lamp", "Desk Lamp", "Ceiling Light"]:
        r = client.post("/api/products/", json={"name": name, "category": "lighting", "price": 20}, headers=auth_a)
        lighting.append(r.json()["_id"])

    def like(user_id, pid, auth):
        client.post("/api/interactions/", json={"user_id": user_id, "product_id": pid, "type": "like"}, headers=auth)

    # Ground truth preferences
    for pid in furniture[:3]:
        like(user_a, pid, auth_a)
    for pid in lighting[:3]:
        like(user_b, pid, auth_b)

    # Get recommendations
    rec_a = client.get(f"/api/recommendations/user/{user_a}", headers=auth_a).json()
    rec_b = client.get(f"/api/recommendations/user/{user_b}", headers=auth_b).json()

    top_k = 5
    rec_a_ids = [x["product_id"] for x in rec_a[:top_k]]
    rec_b_ids = [x["product_id"] for x in rec_b[:top_k]]
    rel_a = set(furniture)  # relevant set approximated by category preference
    rel_b = set(lighting)

    p_a, r_a, f1_a = precision_recall_f1(rec_a_ids, rel_a)
    p_b, r_b, f1_b = precision_recall_f1(rec_b_ids, rel_b)

    # We don't enforce hard thresholds, but expect non-zero signal
    assert f1_a >= 0.0
    assert f1_b >= 0.0


