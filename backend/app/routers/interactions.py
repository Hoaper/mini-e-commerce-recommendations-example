from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from datetime import datetime

from ..db import get_db
from ..schemas import InteractionCreate
from .auth import get_current_user

router = APIRouter()


@router.post("/")
async def create_interaction(payload: InteractionCreate, _=Depends(get_current_user)):
    db = get_db()
    try:
        user_id = ObjectId(payload.user_id)
        product_id = ObjectId(payload.product_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid ids")
    # Weight mapping by event type; negative for unlike to offset prior likes
    t = payload.type.lower()
    base = 1.0 if t == "view" else 3.0 if t == "like" else -3.0 if t == "unlike" else 5.0 if t in ("purchase", "cart") else 1.0
    doc = {
        "user_id": user_id,
        "product_id": product_id,
        "type": t,
        "value": payload.value if payload.value is not None else base,
        "created_at": datetime.utcnow(),
    }
    await db.interactions.insert_one(doc)
    return {"ok": True}


@router.get("/likes/{user_id}")
async def get_likes(user_id: str, _=Depends(get_current_user)):
    db = get_db()
    try:
        uid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user id")

    pipeline = [
        {"$match": {"user_id": uid, "type": {"$in": ["like", "unlike"]}}},
        {"$group": {"_id": "$product_id", "score": {"$sum": {"$cond": [{"$eq": ["$type", "like"]}, 1, -1]}}}},
        {"$match": {"score": {"$gt": 0}}},
    ]
    liked_ids = [doc["_id"] async for doc in db.interactions.aggregate(pipeline)]
    if not liked_ids:
        return {"items": [], "ids": []}
    cursor = db.products.find({"_id": {"$in": liked_ids}})
    items = []
    async for d in cursor:
        d["_id"] = str(d["_id"]) 
        items.append(d)
    ids = [d["_id"] for d in items]
    return {"items": items, "ids": ids}


@router.get("/cart/{user_id}")
async def get_cart(user_id: str, _=Depends(get_current_user)):
    db = get_db()
    try:
        uid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user id")

    pipeline = [
        {"$match": {"user_id": uid, "type": {"$in": ["cart", "uncart"]}}},
        {"$group": {"_id": "$product_id", "score": {"$sum": {"$cond": [{"$eq": ["$type", "cart"]}, 1, -1]}}}},
        {"$match": {"score": {"$gt": 0}}},
    ]
    cart_ids = [doc["_id"] async for doc in db.interactions.aggregate(pipeline)]
    if not cart_ids:
        return {"items": [], "ids": [], "total": 0}
    cursor = db.products.find({"_id": {"$in": cart_ids}})
    items = []
    total = 0.0
    async for d in cursor:
        total += float(d.get("price", 0))
        d["_id"] = str(d["_id"]) 
        items.append(d)
    ids = [d["_id"] for d in items]
    return {"items": items, "ids": ids, "total": round(total, 2)}


