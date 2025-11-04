"use client";
import { useState } from "react";
import Link from "next/link";
import { createInteraction, getToken, likeProduct, unlikeProduct, addToCart, removeFromCart, updateCartQty } from "@/lib/api";

type GridProps = {
  products: any[];
  currentUserId?: string;
  likedIds?: string[];
  cartIds?: string[];
  cartQtyMap?: Record<string, number>;
  onToggleLike?: (product: any, liked: boolean) => void;
  onAddCart?: (product: any) => void;
  onRemoveCart?: (product: any) => void;
  onQtyChange?: (product: any, qty: number) => void;
};

export default function ProductGrid({ products, currentUserId, likedIds = [], cartIds = [], cartQtyMap = {}, onToggleLike, onAddCart, onRemoveCart, onQtyChange }: GridProps) {
  const [loadingIds, setLoadingIds] = useState<Record<string, string | undefined>>({}); // id -> action

  async function interact(product: any, type: string) {
    if (!currentUserId || !getToken()) return;
    setLoadingIds((s) => ({ ...s, [product._id]: type }));
    try {
      if (type === "like") { await likeProduct(currentUserId, product._id); onToggleLike?.(product, true); }
      else if (type === "unlike") { await unlikeProduct(currentUserId, product._id); onToggleLike?.(product, false); }
      else if (type === "cart") { await addToCart(currentUserId, product._id); onAddCart?.(product); }
      else if (type === "uncart") { await removeFromCart(currentUserId, product._id); onRemoveCart?.(product); }
    } finally {
      setLoadingIds((s) => ({ ...s, [product._id]: undefined }));
    }
  }

  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => {
        const liked = likedIds.includes(p._id);
        const inCart = cartIds.includes(p._id);
        const qty = cartQtyMap[p._id] || (inCart ? 1 : 0);
        const busy = Boolean(loadingIds[p._id]);
        return (
          <div key={p._id} className="relative flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <button
              aria-label={liked ? "Remove like" : "Add like"}
              onClick={() => interact(p, liked ? "unlike" : "like")}
              className={`absolute right-3 top-3 rounded-full p-1 transition-colors ${liked ? "text-red-500" : "text-zinc-400 hover:text-red-400"}`}
              title={liked ? "Liked" : "Like"}
            >
              {/* Heart icon */}
              {liked ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                  <path d="M11.645 20.91l-.007-.003-.022-.011a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.194 3 12.94 3 10.5A5.5 5.5 0 0113 7.144 5.5 5.5 0 0121 10.5c0 2.44-1.688 4.694-3.989 7.008a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.218l-.022.011-.007.003-.003.002a.75.75 0 01-.694 0l-.003-.002z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              )}
            </button>

            <div className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">{p.name}</div>
            <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-300 line-clamp-3">{p.description || "No description"}</div>
            <div className="mb-3 text-sm text-zinc-500">{p.category || "Uncategorized"}</div>
            <div className="mb-3 font-medium text-zinc-900 dark:text-zinc-100">${p.price?.toFixed?.(2) ?? p.price}</div>
            <div className="mt-auto flex items-center gap-2">
              <Link
                href={`/product/${p._id}`}
                onClick={() => { if (currentUserId && getToken()) void createInteraction({ user_id: currentUserId, product_id: p._id, type: "view" }); }}
                className="rounded-md border px-3 py-1 text-sm dark:border-zinc-700 disabled:opacity-60"
              >
                Открыть
              </Link>
              {inCart ? (
                <div className="flex items-center gap-2">
                  <button disabled={busy} onClick={async () => { if (!currentUserId) return; setLoadingIds((s)=>({ ...s, [p._id]: "dec" })); try { const res = await updateCartQty(currentUserId, p._id, -1); onQtyChange?.(p, res.qty); if (res.qty === 0) onRemoveCart?.(p); } finally { setLoadingIds((s)=>({ ...s, [p._id]: undefined })); } }} className="rounded-md border px-2 py-1 text-sm dark:border-zinc-700">-</button>
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">{qty}</span>
                  <button disabled={busy} onClick={async () => { if (!currentUserId) return; setLoadingIds((s)=>({ ...s, [p._id]: "inc" })); try { const res = await updateCartQty(currentUserId, p._id, 1); onQtyChange?.(p, res.qty); } finally { setLoadingIds((s)=>({ ...s, [p._id]: undefined })); } }} className="rounded-md border px-2 py-1 text-sm dark:border-zinc-700">+</button>
                </div>
              ) : (
                <button disabled={busy} onClick={() => interact(p, "cart")} className="rounded-md bg-emerald-600 px-3 py-1 text-sm text-white hover:bg-emerald-700 disabled:opacity-60">Cart</button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}


