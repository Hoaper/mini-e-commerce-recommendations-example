# RecoShop

Full-stack e-commerce demo with recommendations.

Structure:
- `backend`: FastAPI + MongoDB + collaborative filtering
- `frontend`: Next.js (TypeScript, Tailwind) with a rich home UX

## Quick Start

Prereqs: Python 3.11+, Node 18+, MongoDB running locally at `mongodb://localhost:27017`.

### Backend

```bash
cd backend
python -m venv .venv
. .venv/Scripts/Activate  # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API: `http://localhost:8000` → `/docs` for Swagger.

### Frontend

```bash
cd frontend
npm run dev
```

App: `http://localhost:3000`

### Environment
- Frontend uses `NEXT_PUBLIC_API_BASE` (defaults to `http://localhost:8000`).
- Backend uses `.env` (optional) for overrides: `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`.

## Features
- User registration/login (JWT)
- Product catalog (CRUD minimal read) and flexible text search (case-insensitive partial match by title, with optional category and price filters)
- Track interactions: views, likes, cart, purchases (+ explicit value if present)
- Recommendations: hybrid (user-based CF(Collaborative Filtering) + content-based expansion + popular fallback)
- Modern UI with registration, search (with category/price), infinite scroll, likes/cart, and recommendations on the home page

## Data Model
- `users`: `{ _id, email, name, password }`
- `products`: `{ _id, name, description, category, price }` (text index: name, description, category)
- `interactions`: `{ user_id, product_id, type, value, created_at }`

## Recommendation Algorithm (current)

Hybrid pipeline that merges collaborative filtering with content-based expansion and a robust fallback.

1) Signals (implicit feedback)
- Source: `interactions` collection (`user_id`, `product_id`, `type`, optional `value`).
- Event weights:
  - if `value` is provided → use it as weight;
  - otherwise: `view=1`, `like=3`, `cart/purchase=5`, `unlike=-3`.

2) User-based Collaborative Filtering (CF)
- Build user×item matrix from weighted events.
- Compute cosine similarity between target user and others; take top-K neighbors (K=20).
- Aggregate scores for items from neighbors; normalize by neighbor support.
- Exclude items the user already interacted with.
- Produce ranked list `(product_id, score)`.

3) Content-based Expansion (similar title/category)
- Take up to 10 recent items the user touched.
- Extract category and 2–3 key tokens from the title (≥4 characters).
- Query for other products with same category and title containing any tokens (case-insensitive regex).
- Exclude already-interacted items.
- Score: base 1.0 +0.5 if category matches +0.3 per matched token in title.

4) Merge & Fallback
- If CF empty → return popular items by positive interaction weight (cart/purchase>like>view).
- Else: start with CF list, then append unique content-based items until reaching 20.
- API returns ordered IDs with scores; frontend fetches details via `/api/products/by_ids` to preserve order.

Endpoints involved
- `GET /api/recommendations/user/{user_id}` — builds the list as выше.
- `GET /api/products/by_ids?ids=...` — возвращает товары по списку ID в исходном порядке.

Frontend flow
- `RecommendationSection` → fetch recommendations → fetch product details by IDs → render up to 6.
- User actions (view/like/cart) пишут события, улучшая персонализацию.

## Performance Notes
- Indexes created on startup for `products` (text), `users.email`, `interactions(user_id,product_id)`
- For scale: precompute sparse matrices, cache top-N per user, stream results, add pagination

## Scripts (Suggested)
- Seed products (add your own quick script)
- Simple load test (e.g., autocannon or k6) against `/api/recommendations/user/:id`

## Proposal (Design Choices)
- DB: MongoDB for flexible document modeling and fast text search
- Data modeling favors read patterns for search and recommendations
- CF: simple, transparent user-user with cosine; can swap to item-item or matrix factorization later

```text
Deliverables
- Proposal: see section above (expand in your report)
- Working app: backend + frontend
- Setup docs: this README
- Performance analysis: add a small report after running load tests
- Presentation: demo flows (register, search, interact, recommend)
```

