from locust import HttpUser, task, between, events
import random

API_BASE = "/api"


class RecoShopUser(HttpUser):
    wait_time = between(0.5, 2.0)

    def on_start(self):
        # register unique user then login
        n = random.randint(1_000_000, 9_999_999)
        email = f"loaduser{n}@mail.com"
        password = "LoadPass!123"
        self.client.post(f"{API_BASE}/auth/register", json={"email": email, "password": password, "name": "Load User"})
        r = self.client.post(f"{API_BASE}/auth/login", data={"username": email, "password": password},
                             headers={"Content-Type": "application/x-www-form-urlencoded"})
        token = r.json().get("access_token", "")
        self.auth = {"Authorization": f"Bearer {token}"} if token else {}
        self.user_id = None
        me = self.client.get(f"{API_BASE}/auth/me", headers=self.auth)
        if me.status_code == 200:
            self.user_id = me.json()["_id"]

        # seed a small catalog for early users
        for name, cat, price in [
            ("Locust Chair", "furniture", 49.0),
            ("Locust Lamp", "lighting", 19.0),
            ("Locust Desk", "furniture", 99.0),
        ]:
            self.client.post(f"{API_BASE}/products/", json={"name": name, "category": cat, "price": price}, headers=self.auth)

    @task(3)
    def list_products(self):
        self.client.get(f"{API_BASE}/products/?limit=50&skip=0")

    @task(2)
    def search(self):
        q = random.choice(["Lamp", "Chair", "Desk", ""])
        self.client.get(f"{API_BASE}/search/?q={q}")

    @task(1)
    def interact_and_recommend(self):
        # pick one product and like it
        r = self.client.get(f"{API_BASE}/products/?limit=10")
        if r.status_code != 200 or not r.json():
            return
        pid = random.choice(r.json())["_id"]
        if self.user_id and self.auth:
            self.client.post(f"{API_BASE}/interactions/", json={"user_id": self.user_id, "product_id": pid, "type": "like"}, headers=self.auth)
            self.client.get(f"{API_BASE}/recommendations/user/{self.user_id}", headers=self.auth)


