from __future__ import annotations

from collections import defaultdict
from typing import Dict, Iterable, Tuple
import numpy as np


def cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
    denom = (np.linalg.norm(vec_a) * np.linalg.norm(vec_b))
    if denom == 0:
        return 0.0
    return float(np.dot(vec_a, vec_b) / denom)


def build_user_item_matrix(events: Iterable[Tuple[str, str, float]]):
    users: Dict[str, int] = {}
    items: Dict[str, int] = {}
    rows: Dict[int, Dict[int, float]] = defaultdict(dict)

    for u, i, v in events:
        if u not in users:
            users[u] = len(users)
        if i not in items:
            items[i] = len(items)
        rows[users[u]][items[i]] = rows[users[u]].get(items[i], 0.0) + float(v)

    num_users = len(users)
    num_items = len(items)
    mat = np.zeros((num_users, num_items), dtype=float)
    for r, cols in rows.items():
        for c, val in cols.items():
            mat[r, c] = val
    return mat, users, items


def recommend_for_user_user_cf(user_id: str, events: Iterable[Tuple[str, str, float]], top_k_neighbors: int = 20, top_n: int = 20):
    mat, user_index, item_index = build_user_item_matrix(events)
    if user_id not in user_index:
        return []
    inv_item_index = {v: k for k, v in item_index.items()}
    target_row = mat[user_index[user_id]]
    sims = []
    for uid, idx in user_index.items():
        if uid == user_id:
            continue
        sim = cosine_similarity(target_row, mat[idx])
        if sim > 0:
            sims.append((idx, sim))
    sims.sort(key=lambda x: x[1], reverse=True)
    sims = sims[:top_k_neighbors]

    scores = np.zeros(mat.shape[1])
    sim_sum = np.zeros(mat.shape[1])
    for idx, sim in sims:
        scores += sim * mat[idx]
        sim_sum += (mat[idx] > 0).astype(float) * sim
    with np.errstate(divide='ignore', invalid='ignore'):
        recs = np.divide(scores, sim_sum, out=np.zeros_like(scores), where=sim_sum != 0)

    owned = set(np.where(target_row > 0)[0])
    ranked = [(inv_item_index[i], float(score)) for i, score in enumerate(recs) if i not in owned and score > 0]
    ranked.sort(key=lambda x: x[1], reverse=True)
    return ranked[:top_n]


