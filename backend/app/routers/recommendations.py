from fastapi import APIRouter, Depends
from bson import ObjectId

from ..db import get_db
from ..schemas import Recommendation
from .auth import get_current_user
from ..utils.recommender import recommend_for_user_user_cf

router = APIRouter()


@router.get("/user/{user_id}", response_model=list[Recommendation])
async def recommend_for_user(user_id: str, _=Depends(get_current_user)):
    db = get_db()
    # Load interactions as (user_id, product_id, weight)
    events = []
    async for it in db.interactions.find({}):
        u = str(it.get("user_id"))
        p = str(it.get("product_id"))
        t = (it.get("type") or "view").lower()
        # If value explicitly stored, use it; otherwise derive from type
        if it.get("value") is not None:
            val = float(it.get("value"))
        else:
            base = 1.0 if t == "view" else 3.0 if t == "like" else -3.0 if t == "unlike" else 5.0 if t in ("purchase", "cart") else 1.0
            val = base
        events.append((u, p, val))
    ranked = recommend_for_user_user_cf(user_id, events)

    # Collect user's interacted items to avoid recommending only the same ones
    interacted_ids: set[str] = set()
    async for it in db.interactions.find({"user_id": ObjectId(user_id)}):
        pid = str(it.get("product_id"))
        interacted_ids.add(pid)

    print("ЕСТЬ РАНКЕД!!!!")
    # Fallback: if no personalized recs, return popular items by positive interaction weight
    if not ranked:
        pipeline = [
            {"$group": {"_id": "$product_id", "score": {"$sum": {"$cond": [
                {"$in": ["$type", ["cart", "purchase", "like", "view"]]},
                {"$switch": {"branches": [
                    {"case": {"$in": ["$type", ["cart", "purchase"]]}, "then": 5},
                    {"case": {"$eq": ["$type", "like"]}, "then": 3},
                    {"case": {"$eq": ["$type", "view"]}, "then": 1},
                ], "default": 0}}, 0]}}}},
            {"$sort": {"score": -1}},
            {"$limit": 20},
        ]
        popular = [
            {"product_id": str(d["_id"]), "score": float(d.get("score", 0))}
            async for d in db.interactions.aggregate(pipeline)
        ]
        return popular

    # Content-based expansion: similar title/category, excluding already interacted
    # 1) Fetch a few seed products the user touched (most recent likes/cart/view)
    seeds: list[dict] = []
    async for d in db.interactions.find({"user_id": ObjectId(user_id)}).sort("_id", -1).limit(10):
        prod = await db.products.find_one({"_id": ObjectId(d["product_id"])})
        if not prod:
            continue
        prod["_id"] = str(prod["_id"])  # normalize
        seeds.append(prod)

    content_scores: dict[str, float] = {}
    for s in seeds:
        name: str = (s.get("name") or "")
        category: str | None = s.get("category")
        tokens = [w for w in name.replace("_", " ").split() if len(w) >= 4][:3]
        if not tokens and not category:
            continue
        regex = "|".join(tokens) if tokens else None
        cond: dict = {}
        ands = []
        if category:
            ands.append({"category": category})
        if regex:
            ands.append({"name": {"$regex": regex, "$options": "i"}})
        if ands:
            cond["$and"] = ands
        else:
            continue
        async for p in db.products.find(cond).limit(50):
            pid = str(p["_id"]) if isinstance(p.get("_id"), ObjectId) else str(p.get("_id"))
            if pid in interacted_ids:
                continue
            score = 1.0
            # small boost if category matches
            if category and p.get("category") == category:
                score += 0.5
            # boost by number of matched tokens in name
            title = (p.get("name") or "").lower()
            score += sum(0.3 for t in tokens if t.lower() in title)
            content_scores[pid] = max(content_scores.get(pid, 0), score)

    # Merge CF with content-based; CF first, then fill with content-based uniques
    merged: list[dict] = []
    seen: set[str] = set()
    for pid, score in ranked:
        if pid in seen:
            continue
        merged.append({"product_id": pid, "score": score})
        seen.add(pid)
    # append content based
    for pid, score in sorted(content_scores.items(), key=lambda x: x[1], reverse=True):
        if pid in seen:
            continue
        merged.append({"product_id": pid, "score": score})
        if len(merged) >= 20:
            break

    return merged or [{"product_id": pid, "score": score} for pid, score in ranked]


