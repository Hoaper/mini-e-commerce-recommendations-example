from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None


class UserPublic(BaseModel):
    id: str = Field(alias="_id")
    email: EmailStr
    name: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    price: float


class ProductPublic(BaseModel):
    id: str = Field(alias="_id")
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    price: float


class InteractionCreate(BaseModel):
    user_id: str
    product_id: str
    type: str  # view | like | unlike | purchase | cart
    value: float | None = None


class Recommendation(BaseModel):
    product_id: str
    score: float


class SearchQuery(BaseModel):
    q: Optional[str] = None
    category: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    limit: int = 20


