"use client";
import { useEffect, useState } from "react";
import { getLikes, getCart, me } from "@/lib/api";
import ProductGrid from "@/components/ProductGrid";
import BackLink from "@/components/BackLink";

export default function LikesPage() {
  const [user, setUser] = useState<any | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [cartIds, setCartIds] = useState<string[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const u = await me();
        setUser(u);
        const [likes, cart] = await Promise.all([getLikes(u._id), getCart(u._id)]);
        setItems(likes.items || []);
        setLikedIds(likes.ids || []);
        setCartIds(cart.ids || []);
      } catch {
        setUser(null);
      }
    }
    load();
  }, []);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <div className="mb-4"><BackLink /></div>
      <h1 className="mb-6 text-2xl font-semibold text-zinc-100">Your Likes</h1>
      <ProductGrid
        products={items}
        currentUserId={user?._id}
        likedIds={likedIds}
        cartIds={cartIds}
        cartQtyMap={Object.fromEntries((items || []).filter((p)=>cartIds.includes(p._id)).map((p)=>[p._id, p.qty || 1]))}
        onToggleLike={(p, liked) => setLikedIds((ids) => liked ? Array.from(new Set([...ids, p._id])) : ids.filter((id) => id !== p._id))}
        onAddCart={(p) => setCartIds((ids) => Array.from(new Set([...ids, p._id])))}
        onRemoveCart={(p) => setCartIds((ids) => ids.filter((id) => id !== p._id))}
        onQtyChange={(p, qty) => {/* local: no map kept here persistently */}}
      />
    </div>
  );
}


