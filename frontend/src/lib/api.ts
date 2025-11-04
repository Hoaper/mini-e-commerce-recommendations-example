export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json();
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export async function register(data: { email: string; password: string; name?: string }) {
  return request("/api/auth/register", { method: "POST", body: JSON.stringify(data) });
}

export async function login(data: { email: string; password: string }) {
  const form = new URLSearchParams();
  form.append("username", data.email);
  form.append("password", data.password);
  const res = await fetch(`${API_BASE}/api/auth/login`, { method: "POST", body: form });
  if (!res.ok) throw new Error("Login failed");
  return res.json();
}

export async function me() {
  const token = getToken();
  return request("/api/auth/me", { headers: { Authorization: token ? `Bearer ${token}` : "" } });
}

export async function createInteraction(payload: { user_id: string; product_id: string; type: string; value?: number }) {
  const token = getToken();
  return request("/api/interactions/", {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { Authorization: token ? `Bearer ${token}` : "" },
  });
}

export async function listProducts(limit = 20, skip = 0) {
  return request(`/api/products/?limit=${limit}&skip=${skip}`);
}

export async function getProduct(productId: string) {
  return request(`/api/products/${productId}`);
}

export async function listCategories() {
  return request(`/api/products/categories`);
}

export async function getProductsByIds(ids: string[]) {
  if (!ids || ids.length === 0) return [] as any[];
  const qs = encodeURIComponent(ids.join(","));
  return request(`/api/products/by_ids?ids=${qs}`);
}

export async function searchProducts(params: { q?: string; category?: string; min_price?: number; max_price?: number; limit?: number; skip?: number }) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.append(k, String(v));
  });
  return request(`/api/search?${sp.toString()}`);
}

export async function recommendForUser(userId: string) {
  const token = getToken();
  return request(`/api/recommendations/user/${userId}`, { headers: { Authorization: token ? `Bearer ${token}` : "" } });
}

export async function getLikes(userId: string) {
  const token = getToken();
  return request(`/api/user/likes/${userId}`, { headers: { Authorization: token ? `Bearer ${token}` : "" } });
}

export async function getCart(userId: string) {
  const token = getToken();
  return request(`/api/user/cart/${userId}`, { headers: { Authorization: token ? `Bearer ${token}` : "" } });
}

export async function likeProduct(userId: string, productId: string) {
  const token = getToken();
  await request(`/api/user/likes/${userId}/${productId}`, { method: "POST", headers: { Authorization: token ? `Bearer ${token}` : "" } });
  // log interaction for recommender
  await createInteraction({ user_id: userId, product_id: productId, type: "like" });
}

export async function unlikeProduct(userId: string, productId: string) {
  const token = getToken();
  await request(`/api/user/likes/${userId}/${productId}`, { method: "DELETE", headers: { Authorization: token ? `Bearer ${token}` : "" } });
  await createInteraction({ user_id: userId, product_id: productId, type: "unlike" });
}

export async function addToCart(userId: string, productId: string) {
  const token = getToken();
  await request(`/api/user/cart/${userId}/${productId}`, { method: "POST", headers: { Authorization: token ? `Bearer ${token}` : "" } });
  await createInteraction({ user_id: userId, product_id: productId, type: "cart" });
}

export async function removeFromCart(userId: string, productId: string) {
  const token = getToken();
  await request(`/api/user/cart/${userId}/${productId}`, { method: "DELETE", headers: { Authorization: token ? `Bearer ${token}` : "" } });
  await createInteraction({ user_id: userId, product_id: productId, type: "uncart" });
}

export async function updateCartQty(userId: string, productId: string, delta: number) {
  const token = getToken();
  return request(`/api/user/cart/${userId}/${productId}?delta=${delta}`, { method: "PATCH", headers: { Authorization: token ? `Bearer ${token}` : "" } });
}


