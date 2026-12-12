import { z } from 'zod';

// Open Food Facts leaves unknown names as '' as often as it omits them.
const text = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined);

const responseSchema = z.object({
  status: z.number(),
  product: z
    .object({
      product_name_fr: text,
      product_name_en: text,
      product_name: text,
      image_front_url: text,
    })
    .optional(),
});

type Product = { name: string; imageUrl: string | undefined };

const fields = 'product_name_fr,product_name_en,product_name,image_front_url';

// Called from the browser so the Worker spends no CPU on it (ADR 0001); the API allows any origin.
// Resolves to null for an unknown product; throws when Open Food Facts can't answer (offline, rate
// limited), so the user knows to retry.
export async function lookupProduct(barcode: string): Promise<Product | null> {
  const response = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}?fields=${fields}`,
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Open Food Facts lookup failed: ${response.status}`);
  }
  const { status, product } = responseSchema.parse(await response.json());
  const name = product?.product_name_fr ?? product?.product_name_en ?? product?.product_name ?? '';
  const imageUrl = product?.image_front_url;
  // A product with neither a name nor a photo fills nothing in, so it reads as not found.
  if (status !== 1 || (!name && !imageUrl)) {
    return null;
  }
  // The Item's name is capped at 200 characters.
  return { name: name.slice(0, 200), imageUrl };
}
