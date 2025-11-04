import BackLink from "@/components/BackLink";
import { getProduct } from "@/lib/api";

export default async function ProductPage({ params }: { params: Promise<{ product_id: string }> }) {
  const { product_id } = await params;
  const productId = decodeURIComponent(product_id).trim();
  const product = await getProduct(productId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <BackLink />
      <div className="mt-6 rounded-lg border border-zinc-200 p-6 shadow-sm dark:border-zinc-800">
        <h1 className="mb-2 text-2xl font-semibold">{product.name}</h1>
        {product.category ? (
          <div className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">{product.category}</div>
        ) : null}
        <div className="mb-4 text-lg font-medium">${product.price}</div>
        {product.description ? (
          <p className="text-sm text-zinc-700 dark:text-zinc-300">{product.description}</p>
        ) : (
          <p className="text-sm text-zinc-500">No description available.</p>
        )}
      </div>
    </div>
  );
}


