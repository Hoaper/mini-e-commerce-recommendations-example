"use client";
import { useEffect, useState } from "react";
import { getCart, me, removeFromCart, updateCartQty } from "@/lib/api";
import Link from "next/link";
import BackLink from "@/components/BackLink";

export default function CartPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState<number>(0);

  useEffect(() => {
    async function load() {
      try {
        const u = await me();
        const res = await getCart(u._id);
        setItems(res.items || []);
        setTotal(res.total || 0);
      } catch {}
    }
    load();
  }, []);

  async function removeFromCartAction(id: string) {
    try {
      const u = await me();
      await removeFromCart(u._id, id);
      const next = items.filter((p) => p._id !== id);
      setItems(next);
      setTotal(next.reduce((s, p) => s + Number(p.price || 0), 0));
    } catch {}
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-4"><BackLink /></div>
      <h1 className="mb-6 text-2xl font-semibold text-zinc-100">Your Cart</h1>
      <div className="space-y-3">
        {items.map((p) => (
          <div key={p._id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <button onClick={() => removeFromCartAction(p._id)} className="rounded-full bg-zinc-800 px-2 py-1 text-zinc-300 hover:bg-zinc-700">×</button>
              <div className="min-w-0">
                <div className="font-medium text-zinc-100">{p.name}</div>
                <div className="text-sm text-zinc-400">{p.category || ""}</div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2">
                <button onClick={async () => { const res = await updateCartQty((await me())._id, p._id, -1); const next = items.map((it)=> it._id===p._id ? { ...it, qty: res.qty } : it).filter((it)=> it.qty>0); setItems(next); setTotal(next.reduce((s,it)=> s + Number(it.price||0)*(it.qty||1),0)); }} className="h-8 w-8 rounded-md border text-sm">-</button>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-zinc-800 text-sm text-zinc-200">{p.qty || 1}</span>
                <button onClick={async () => { const res = await updateCartQty((await me())._id, p._id, 1); const next = items.map((it)=> it._id===p._id ? { ...it, qty: res.qty } : it); setItems(next); setTotal(next.reduce((s,it)=> s + Number(it.price||0)*(it.qty||1),0)); }} className="h-8 w-8 rounded-md border text-sm">+</button>
              </div>
              <Link href={`/product/${p._id}`} className="inline-flex h-8 items-center rounded-md border border-zinc-700 px-3 text-sm text-zinc-200 hover:bg-zinc-800">Открыть</Link>
              <div className="min-w-[88px] text-right font-medium tabular-nums text-zinc-200">${p.price}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-end gap-4 border-t border-zinc-800 pt-4">
        <div className="text-sm text-zinc-400">Total:</div>
        <div className="text-xl font-semibold text-zinc-100">${total.toFixed(2)}</div>
      </div>
    </div>
  );
}


