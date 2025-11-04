from fastapi import APIRouter, HTTPException, Depends, Path
from bson import ObjectId

from ..db import get_db
from ..schemas import ProductCreate, ProductPublic
from .auth import get_current_user

router = APIRouter()


@router.post("/", response_model=ProductPublic)
async def create_product(payload: ProductCreate, _=Depends(get_current_user)):
    db = get_db()
    doc = payload.model_dump()
    res = await db.products.insert_one(doc)
    doc["_id"] = str(res.inserted_id)
    return doc


@router.get("/", response_model=list[ProductPublic])
async def list_products(limit: int = 50, skip: int = 0):
    db = get_db()
    cursor = db.products.find({}).sort("_id", 1).skip(skip).limit(limit)
    items = []
    async for d in cursor:
        d["_id"] = str(d["_id"]) 
        items.append(d)
    return items


@router.get("/categories", response_model=list[str])
async def list_categories():
    db = get_db()
    # Distinct values of category; filter out empty/null and sort alphabetically
    cats = await db.products.distinct("category")
    clean = sorted([c for c in cats if isinstance(c, str) and c.strip()], key=lambda s: s.lower())
    return clean


@router.get("/by_ids", response_model=list[ProductPublic])
async def get_products_by_ids(ids: str):
    """Return products by comma-separated ids in the same order."""
    db = get_db()
    raw_ids = [s.strip() for s in ids.split(",") if s.strip()]
    oid_map = {}
    for s in raw_ids:
        try:
            oid_map[s] = ObjectId(s)
        except Exception:
            continue
    if not oid_map:
        return []
    found: dict[str, dict] = {}
    async for d in db.products.find({"_id": {"$in": list(oid_map.values())}}):
        d["_id"] = str(d["_id"]) 
        found[d["_id"]] = d
    return [found[i] for i in raw_ids if i in found]


@router.get("/{product_id}", response_model=ProductPublic)
async def get_product(product_id: str = Path(..., pattern=r"^[0-9a-fA-F]{24}$")):
    db = get_db()
    try:
        doc = await db.products.find_one({"_id": ObjectId(product_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    doc["_id"] = str(doc["_id"]) 
    return doc


