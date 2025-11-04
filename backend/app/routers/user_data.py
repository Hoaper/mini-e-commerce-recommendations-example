from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId

from ..db import get_db
from .auth import get_current_user

router = APIRouter()


def _oid(id_str: str) -> ObjectId:
    try:
        return ObjectId(id_str)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")


# Likes
@router.get("/likes/{user_id}")
async def get_likes(user_id: str, _=Depends(get_current_user)):
    db = get_db()
    uid = _oid(user_id)
    cursor = db.user_likes.find({"user_id": uid})
    product_ids = [doc["product_id"] async for doc in cursor]
    if not product_ids:
        return {"items": [], "ids": []}
    products_cursor = db.products.find({"_id": {"$in": product_ids}})
    items = []
    async for d in products_cursor:
        d["_id"] = str(d["_id"])  
        items.append(d)
    ids = [d["_id"] for d in items]
    return {"items": items, "ids": ids}


@router.post("/likes/{user_id}/{product_id}")
async def add_like(user_id: str, product_id: str, _=Depends(get_current_user)):
    db = get_db()
    uid = _oid(user_id)
    pid = _oid(product_id)
    await db.user_likes.update_one({"user_id": uid, "product_id": pid}, {"$set": {"user_id": uid, "product_id": pid}}, upsert=True)
    return {"ok": True}


@router.delete("/likes/{user_id}/{product_id}")
async def remove_like(user_id: str, product_id: str, _=Depends(get_current_user)):
    db = get_db()
    uid = _oid(user_id)
    pid = _oid(product_id)
    await db.user_likes.delete_one({"user_id": uid, "product_id": pid})
    return {"ok": True}


# Cart
@router.get("/cart/{user_id}")
async def get_cart(user_id: str, _=Depends(get_current_user)):
    db = get_db()
    uid = _oid(user_id)
    cursor = db.user_cart.find({"user_id": uid})
    product_ids = []
    qty_map = {}
    async for doc in cursor:
        product_ids.append(doc["product_id"])
        qty_map[str(doc["product_id"])] = int(doc.get("qty", 1))
    if not product_ids:
        return {"items": [], "ids": [], "total": 0}
    products_cursor = db.products.find({"_id": {"$in": product_ids}})
    items = []
    total = 0.0
    async for d in products_cursor:
        d_id = str(d["_id"])
        q = qty_map.get(d_id, 1)
        total += float(d.get("price", 0)) * q
        d["_id"] = d_id
        d["qty"] = q
        items.append(d)
    ids = [d["_id"] for d in items]
    return {"items": items, "ids": ids, "total": round(total, 2)}


@router.post("/cart/{user_id}/{product_id}")
async def add_cart(user_id: str, product_id: str, _=Depends(get_current_user)):
    db = get_db()
    uid = _oid(user_id)
    pid = _oid(product_id)
    await db.user_cart.update_one({"user_id": uid, "product_id": pid}, {"$inc": {"qty": 1}, "$setOnInsert": {"user_id": uid, "product_id": pid}}, upsert=True)
    return {"ok": True}


@router.delete("/cart/{user_id}/{product_id}")
async def remove_cart(user_id: str, product_id: str, _=Depends(get_current_user)):
    db = get_db()
    uid = _oid(user_id)
    pid = _oid(product_id)
    await db.user_cart.delete_one({"user_id": uid, "product_id": pid})
    return {"ok": True}


@router.patch("/cart/{user_id}/{product_id}")
async def update_cart_qty(user_id: str, product_id: str, delta: int = 0, _=Depends(get_current_user)):
    """Increment or decrement quantity by delta. If resulting qty <= 0, remove item."""
    db = get_db()
    uid = _oid(user_id)
    pid = _oid(product_id)
    if delta == 0:
        return {"ok": True}
    if delta > 0:
        await db.user_cart.update_one({"user_id": uid, "product_id": pid}, {"$inc": {"qty": delta}, "$setOnInsert": {"user_id": uid, "product_id": pid}}, upsert=True)
        doc = await db.user_cart.find_one({"user_id": uid, "product_id": pid})
        return {"ok": True, "qty": int(doc.get("qty", 1))}
    # delta < 0
    doc = await db.user_cart.find_one({"user_id": uid, "product_id": pid})
    if not doc:
        return {"ok": True, "qty": 0}
    new_qty = int(doc.get("qty", 1)) + delta
    if new_qty <= 0:
        await db.user_cart.delete_one({"user_id": uid, "product_id": pid})
        return {"ok": True, "qty": 0}
    await db.user_cart.update_one({"user_id": uid, "product_id": pid}, {"$set": {"qty": new_qty}})
    return {"ok": True, "qty": new_qty}


