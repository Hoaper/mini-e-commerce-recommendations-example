"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import AuthCard from "@/components/AuthCard";
import SearchBar from "@/components/SearchBar";
import ProductGrid from "@/components/ProductGrid";
import RecommendationSection from "@/components/RecommendationSection";
import { me, searchProducts, listProducts, setToken, getLikes, getCart } from "@/lib/api";
import Modal from "@/components/Modal";
import Link from "next/link";

export default function Home() {
  const [user, setUser] = useState<any | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [cartQtyMap, setCartQtyMap] = useState<Record<string, number>>({});
  const [likesOpen, setLikesOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<{ q?: string; category?: string; min_price?: number; max_price?: number }>({});
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [skipCount, setSkipCount] = useState(0);
  const pageSize = 12;
  const uniqueById = (arr: any[]) => {
    const seen = new Set<string>();
    const out: any[] = [];
    for (const it of arr) {
      const id = it?._id ?? it?.id;
      if (id && !seen.has(id)) {
        seen.add(id);
        out.push(it);
      }
    }
    return out;
  };
  const ioRef = useRef<IntersectionObserver | null>(null);
  const loadingRef = useRef(false);
  const didInit = useRef(false);
  const sentinelRef = (node: HTMLDivElement | null) => {
    if (ioRef.current) {
      ioRef.current.disconnect();
      ioRef.current = null;
    }
    if (!node) return;
    ioRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            void loadMore();
          }
        });
      },
      { root: null, rootMargin: "100px 0px", threshold: 0 }
    );
    ioRef.current.observe(node);
  };

  async function loadUser() {
    try {
      const u = await me() as any;
      setUser(u);
      try {
        const [likes, cart] = await Promise.all([getLikes(u._id), getCart(u._id)]) as any;
        setLikedIds(likes?.ids ?? []);
        setCartIds(cart?.ids ?? []);
        // maintain qty map
        const qtyMap: Record<string, number> = {};
        ((cart as any)?.items || []).forEach((p: any) => { qtyMap[p._id] = p.qty || 1; });
        setCartQtyMap(qtyMap);
      } catch {}
    } catch {
      setUser(null);
    }
  }

  async function loadInitial() {
    const items = await listProducts(pageSize, 0) as any[];
    setProducts(uniqueById(items));
    setHasMore(items.length === pageSize);
    setSkipCount(items.length);
  }

  const loadMore = useCallback(async () => {
    if (loadingRef.current || loadingMore || !hasMore) return;
    loadingRef.current = true;
    setLoadingMore(true);
    try {
      const skip = skipCount;
      const useFilters = filters.q || filters.category || filters.min_price !== undefined || filters.max_price !== undefined;
      const more = (useFilters
        ? await searchProducts({ ...filters, limit: pageSize, skip })
        : await listProducts(pageSize, skip)) as any[];
      if (more.length === 0) {
        setHasMore(false);
        return;
      }
      setProducts((p) => uniqueById([...p, ...more]));
      setSkipCount((s) => s + more.length);
      if (more.length < pageSize) setHasMore(false);
    } finally {
      setLoadingMore(false);
      loadingRef.current = false;
    }
  }, [loadingMore, hasMore, skipCount, filters, pageSize]);

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    loadUser();
    loadInitial();
  }, []);

  async function handleSearch(params: { q?: string; category?: string; min_price?: number; max_price?: number }) {
    setFilters(params);
    setQ(params.q || "");
    // allow infinite scroll to trigger for a new query set
    setHasMore(true);
    if (!params.q && !params.category && params.min_price === undefined && params.max_price === undefined) {
      await loadInitial();
      return;
    }
    const res = await searchProducts({ ...params, limit: pageSize, skip: 0 }) as any[];
    setProducts(uniqueById(res));
    setHasMore(res.length === pageSize);
    setSkipCount(res.length);
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-zinc-50 to-white p-6 dark:from-black dark:to-zinc-950">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex items-center justify-between">
          <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Super-Puper Shop</div>
          <div className="flex items-center gap-4">
            <div className="hidden text-sm text-zinc-600 dark:text-zinc-400 md:block">Smart recommendations for every taste</div>
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-zinc-400">{user.email}</span>
                <Link href="/likes" className="rounded-md border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800">Likes ({likedIds.length})</Link>
                <Link href="/cart" className="rounded-md border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800">Cart ({cartIds.length})</Link>
                <button
                  onClick={() => { setToken(null); setUser(null); }}
                  className="rounded-md border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button onClick={() => { setAuthMode("login"); setAuthOpen(true); }} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">Login</button>
                <button onClick={() => { setAuthMode("register"); setAuthOpen(true); }} className="rounded-md border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-950/30">Register</button>
              </div>
            )}
          </div>
        </header>

        {/* Authorized: show recommendations above search, hide auth card */}
        {user ? (
          <div className="space-y-8">
            <RecommendationSection
              userId={user._id}
              likedIds={likedIds}
              cartIds={cartIds}
              cartQtyMap={cartQtyMap}
              onToggleLike={(p, liked) => setLikedIds((ids) => liked ? Array.from(new Set([...ids, p._id])) : ids.filter((id) => id !== p._id))}
              onAddCart={(p) => setCartIds((ids) => Array.from(new Set([...ids, p._id])))}
              onRemoveCart={(p) => setCartIds((ids) => ids.filter((id) => id !== p._id))}
              onQtyChange={(p, qty) => setCartQtyMap((m) => { const next = { ...m }; if (qty <= 0) delete next[p._id]; else next[p._id] = qty; return next; })}
            />
            <div className="mt-6 space-y-6">
              <SearchBar onSearch={handleSearch} />
              <ProductGrid
                products={products}
                currentUserId={user._id}
                likedIds={likedIds}
                cartIds={cartIds}
                cartQtyMap={cartQtyMap}
                onToggleLike={(p, liked) => setLikedIds((ids) => liked ? Array.from(new Set([...ids, p._id])) : ids.filter((id) => id !== p._id))}
                onAddCart={(p) => setCartIds((ids) => Array.from(new Set([...ids, p._id])))}
                onRemoveCart={(p) => setCartIds((ids) => ids.filter((id) => id !== p._id))}
                onQtyChange={(p, qty) => setCartQtyMap((m) => { const next = { ...m }; if (qty <= 0) delete next[p._id]; else next[p._id] = qty; return next; })}
              />
              <div ref={sentinelRef} />
              {loadingMore && <div className="text-center text-sm text-zinc-500">Loading more...</div>}
              {hasMore && !loadingMore && (
                <div className="mt-2 flex justify-center">
                  <button onClick={() => void loadMore()} className="rounded-md border px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">Load more</button>
                </div>
              )}
            </div>
          </div>
        ) : (
          // Guest: only search and products; auth via header modal
          <div className="space-y-6">
            <SearchBar onSearch={handleSearch} />
            <ProductGrid products={products} />
            <div ref={sentinelRef} />
            {loadingMore && <div className="text-center text-sm text-zinc-500">Loading more...</div>}
            {hasMore && !loadingMore && (
              <div className="mt-2 flex justify-center">
                <button onClick={() => void loadMore()} className="rounded-md border px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">Load more</button>
              </div>
            )}
          </div>
        )}

        <Modal open={authOpen} onClose={() => setAuthOpen(false)} title={authMode === "login" ? "Login" : "Register"}>
          <AuthCard initialMode={authMode} onAuthed={() => { setAuthOpen(false); loadUser(); }} />
        </Modal>

        <Modal open={likesOpen} onClose={() => setLikesOpen(false)} title="Liked items">
          {likedIds.length === 0 ? (
            <div className="text-sm text-zinc-400">No likes yet.</div>
          ) : (
            <ul className="space-y-2">
              {products.filter((p) => likedIds.includes(p._id)).map((p) => (
                <li key={p._id} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-200">{p.name}</span>
                  <span className="text-zinc-500">${p.price}</span>
                </li>
              ))}
            </ul>
          )}
        </Modal>

        <Modal open={cartOpen} onClose={() => setCartOpen(false)} title="Cart">
          {cartIds.length === 0 ? (
            <div className="text-sm text-zinc-400">Your cart is empty.</div>
          ) : (
            <ul className="space-y-2">
              {products.filter((p) => cartIds.includes(p._id)).map((p) => (
                <li key={p._id} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-200">{p.name}</span>
                  <span className="text-zinc-500">${p.price}</span>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      </div>
    </div>
  );
}
