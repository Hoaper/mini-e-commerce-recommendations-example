from fastapi import APIRouter
from ..db import get_db

router = APIRouter()


@router.get("/")
async def search(q: str | None = None, category: str | None = None, min_price: float | None = None, max_price: float | None = None, limit: int = 20, skip: int = 0):
    db = get_db()
    cond: dict = {}
    if q:
        # Flexible, case-insensitive search by product title only (field: name)
        # - Splits by whitespace and matches all terms as substrings
        # - Example: "Yell" will match "Yellow", "Soft Yellow Lamp", etc.
        terms = [t for t in q.strip().split() if t]
        if len(terms) == 1:
            cond["name"] = {"$regex": terms[0], "$options": "i"}
        elif terms:
            cond["$and"] = [{"name": {"$regex": t, "$options": "i"}} for t in terms]
    if category:
        cond["category"] = category
    price: dict = {}
    if min_price is not None:
        price["$gte"] = float(min_price)
    if max_price is not None:
        price["$lte"] = float(max_price)
    if price:
        cond["price"] = price

    cursor = db.products.find(cond).sort("_id", 1).skip(skip).limit(limit)
    items = []
    async for d in cursor:
        d["_id"] = str(d["_id"]) 
        items.append(d)
    return items


