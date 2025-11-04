"use client";
import { ReactNode, useRef } from "react";

export default function Carousel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  function scrollBy(delta: number) {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  }
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pl-10 pr-10">
        {children}
      </div>
      <button
        aria-label="Prev"
        onClick={() => scrollBy(-600)}
        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-zinc-700 bg-zinc-900/70 p-2 text-white backdrop-blur hover:bg-zinc-900 hidden sm:inline-flex z-10"
      >
        ‹
      </button>
      <button
        aria-label="Next"
        onClick={() => scrollBy(600)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-zinc-700 bg-zinc-900/70 p-2 text-white backdrop-blur hover:bg-zinc-900 hidden sm:inline-flex z-10"
      >
        ›
      </button>
    </div>
  );
}


