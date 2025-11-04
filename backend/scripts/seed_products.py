import asyncio
import os
import random
import sys
from argparse import ArgumentParser

# Ensure 'app' package is importable when running from backend/
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.config import settings  # type: ignore
from motor.motor_asyncio import AsyncIOMotorClient
from faker import Faker


CATEGORIES = [
    "Electronics",
    "Books",
    "Home",
    "Fashion",
    "Beauty",
    "Sports",
    "Toys",
    "Grocery",
    "Automotive",
    "Pets",
]


async def seed(count: int, drop: bool = False):
    client = AsyncIOMotorClient(settings.mongodb_uri)
    db = client[settings.mongodb_db]

    if drop:
        await db.products.drop()

    # Ensure text index exists
    try:
        await db.products.create_index([
            ("name", "text"),
            ("description", "text"),
            ("category", "text"),
        ])
    except Exception:
        pass

    fake = Faker()
    docs = []
    for _ in range(count):
        name = f"{fake.color_name()} {fake.word().capitalize()} {fake.random_int(10, 9999)}"
        desc = fake.sentence(nb_words=18)
        category = random.choice(CATEGORIES)
        price = round(random.uniform(5, 999), 2)
        docs.append({
            "name": name,
            "description": desc,
            "category": category,
            "price": price,
        })

    if docs:
        await db.products.insert_many(docs)

    print(f"Inserted {len(docs)} products into '{settings.mongodb_db}.products'")


def main():
    parser = ArgumentParser(description="Seed fake products for testing")
    parser.add_argument("--count", type=int, default=100, help="Number of products to insert")
    parser.add_argument("--drop", action="store_true", help="Drop products collection before seeding")
    args = parser.parse_args()
    asyncio.run(seed(args.count, args.drop))


if __name__ == "__main__":
    main()


