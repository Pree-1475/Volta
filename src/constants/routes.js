// All homepage link targets live here so they are trivial to change.
// Category slugs follow /collections/{slug}; product pages reuse the project's existing /product/:id route.
export const ROUTES = {
  collection: (slug) => `/collections/${slug}`,
  product: (slug) => `/product/${slug}`,
  bestSellers: '/collections/best-sellers',
  collections: '/collections', // listing of all collections (page not built yet)
  wishlist: '/wishlist',
  bag: '/bag',
  search: '/search',
  about: '/about',
  blogs: '/blogs',
  contact: '/#contact', // footer contact block on the homepage
  help: '/#contact',
}
export const CATEGORY_SLUGS = {
  rings: 'rings',
  necklaces: 'necklaces',
  earrings: 'earrings',
  men: 'men',
  women: 'women',
  silverGodIdols: 'silver-god-idols',
}
