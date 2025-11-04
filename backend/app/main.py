from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse
from .routers import auth, products, interactions, recommendations, search, user_data
from .db import get_db

app = FastAPI(title="RecoShop API", default_response_class=ORJSONResponse)

# CORS for local dev and Next.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"status": "ok"}

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(interactions.router, prefix="/api/interactions", tags=["interactions"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["recommendations"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(user_data.router, prefix="/api/user", tags=["user-data"])


@app.on_event("startup")
async def ensure_indexes():
    db = get_db()
    try:
        await db.products.create_index([("name", "text"), ("description", "text"), ("category", "text")])
        await db.users.create_index("email", unique=True)
        await db.interactions.create_index([("user_id", 1), ("product_id", 1)])
    except Exception:
        # best-effort on local dev
        pass

