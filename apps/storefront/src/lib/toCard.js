/** Maps an API product summary to the shape the product card component renders. */
export function toCard(p) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    href: p.href,
    image: p.image,
    images: p.images?.length ? p.images : p.image ? [p.image] : [],
    price: p.price,
    compareAtPrice: p.compareAt ?? undefined,
    priceFrom: p.priceFrom,
    badge: p.badge,
    rating: p.rating,
    inStock: p.inStock,
  }
}
