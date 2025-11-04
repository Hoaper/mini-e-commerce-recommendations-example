"use client";
import { useEffect, useRef, useState } from "react";
import { listCategories } from "@/lib/api";

type SearchParams = { q?: string; category?: string; min_price?: number; max_price?: number };

export default function SearchBar({ onSearch }: { onSearch: (params: SearchParams) => void }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [cats, setCats] = useState<string[]>([]);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    listCategories().then((arr) => setCats(arr || [])).catch(() => setCats([]));
  }, []);

  function triggerSearch() {
    const params: SearchParams = {
      q: q || undefined,
      category: category || undefined,
      min_price: minPrice ? Number(minPrice) : undefined,
      max_price: maxPrice ? Number(maxPrice) : undefined,
    };
    onSearch(params);
  }

  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") triggerSearch(); }}
        placeholder="Search by product title"
        className="flex-1 rounded-md border border-zinc-300 bg-white p-3 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      />
      <button
        onClick={() => { setQ(""); triggerSearch(); }}
        disabled={!q}
        title="Очистить поиск"
        className="rounded-md border border-zinc-300 px-3 py-3 text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        ×
      </button>
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="rounded-md border border-zinc-300 bg-white p-3 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
      >
        <option value="">All categories</option>
        {cats.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <div className="flex items-center gap-2">
        <input
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder="Min"
          inputMode="decimal"
          className="w-24 rounded-md border border-zinc-300 bg-white p-3 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
        <span className="text-zinc-400">-</span>
        <input
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder="Max"
          inputMode="decimal"
          className="w-24 rounded-md border border-zinc-300 bg-white p-3 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
      </div>
      <button onClick={triggerSearch} className="rounded-md bg-zinc-900 px-5 py-3 text-white hover:bg-zinc-800 dark:bg-white dark:text-black">
        Search
      </button>
    </div>
  );
}


