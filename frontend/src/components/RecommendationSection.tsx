"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { recommendForUser, listProducts, createInteraction, getToken, addToCart, removeFromCart, likeProduct, unlikeProduct, getProductsByIds } from "@/lib/api";
import Carousel from "./Carousel";

export default function RecommendationSection({ userId, likedIds = [], cartIds = [], cartQtyMap = {}, onToggleLike, onAddCart, onRemoveCart, onQtyChange }: { userId?: string; likedIds?: string[]; cartIds?: string[]; cartQtyMap?: Record<string, number>; onToggleLike?: (p: any, liked: boolean) => void; onAddCart?: (p: any) => void; onRemoveCart?: (p: any) => void; onQtyChange?: (p: any, qty: number) => void; }) {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      if (!userId) return; // show section only for authorized users
      try {
        const recs = (await recommendForUser(userId)) as any[];
        if (!recs || !(recs as any[]).length) {
          // Fallback: show a small curated/random set so section is visible
          const fallback = (await listProducts(6)) as any[];
          setItems(fallback);
          return;
        }
        const ids = (recs as any[]).map((r: any) => r.product_id).slice(0, 12);
        const ordered = await getProductsByIds(ids);
        setItems((ordered as any[]).slice(0, 6));
      } catch {
        // On any error, still try to show something useful
        const fallback = (await listProducts(6)) as any[];
        setItems(fallback);
      }
    }
    load();
  }, [userId]);

  if (!userId) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Recommended for you</h3>
      <Carousel>
        {items.map((p) => (
          <div key={p._id} className="relative min-w-[300px] flex h-full flex-shrink-0 flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            {/* Heart toggle */}
            <button
              aria-label={likedIds.includes(p._id) ? "Remove like" : "Add like"}
              onClick={async () => {
                if (!getToken()) return;
                if (likedIds.includes(p._id)) { await unlikeProduct(userId!, p._id); onToggleLike?.(p, false); }
                else { await likeProduct(userId!, p._id); onToggleLike?.(p, true); }
              }}
              className={`absolute right-3 top-3 rounded-full p-1 transition-colors ${likedIds.includes(p._id) ? "text-red-500" : "text-zinc-400 hover:text-red-400"}`}
            >
              {likedIds.includes(p._id) ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                  <path d="M11.645 20.91l-.007-.003-.022-.011a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.194 3 12.94 3 10.5A5.5 5.5 0 0113 7.144 5.5 5.5 0 0121 10.5c0 2.44-1.688 4.694-3.989 7.008a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.218l-.022.011-.007.003-.003.002a.75.75 0 01-.694 0l-.003-.002z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              )}
            </button>
            <div className="mb-2 text-sm text-zinc-500">{p.category || ""}</div>
            <div className="mb-1 text-base font-semibold">{p.name}</div>
            <div className="mb-3 text-sm text-zinc-600">${p.price}</div>
            <div className="mt-auto flex items-center gap-2">
              <Link href={`/product/${p._id}`} onClick={() => userId && getToken() && createInteraction({ user_id: userId, product_id: p._id, type: "view" })} className="rounded-md border px-3 py-1 text-sm dark:border-zinc-700">Открыть</Link>
              {cartIds.includes(p._id) ? (
                <div className="flex items-center gap-2">
                  <button onClick={async () => { if (!getToken()) return; const res:any = await import("@/lib/api").then(m => m.updateCartQty(userId!, p._id, -1)); onQtyChange?.(p, res.qty); if (res.qty === 0) onRemoveCart?.(p); }} className="rounded-md border px-2 py-1 text-sm dark:border-zinc-700">-</button>
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">{cartQtyMap[p._id] || 1}</span>
                  <button onClick={async () => { if (!getToken()) return; const res:any = await import("@/lib/api").then(m => m.updateCartQty(userId!, p._id, 1)); onQtyChange?.(p, res.qty); }} className="rounded-md border px-2 py-1 text-sm dark:border-zinc-700">+</button>
                  <button onClick={async () => { if (!getToken()) return; await removeFromCart(userId!, p._id); onRemoveCart?.(p); }} className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700">Remove</button>
                </div>
              ) : (
                <button onClick={async () => { if (!getToken()) return; await addToCart(userId!, p._id); onAddCart?.(p); }} className="rounded-md bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-700">Cart</button>
              )}
            </div>
          </div>
        ))}
      </Carousel>
    </div>
  );
}


