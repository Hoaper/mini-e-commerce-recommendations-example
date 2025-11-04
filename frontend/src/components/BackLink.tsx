"use client";
import Link from "next/link";

export default function BackLink() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white">
      <span className="rounded-md border border-zinc-700 px-2 py-1">←</span>
      <span className="text-lg">Back</span>
    </Link>
  );
}


