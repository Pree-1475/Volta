import { z } from 'zod'
import { emptyImage, href, imageRef, requiredImage, slug } from '../common'
import { ALL, defineBlock, GENERAL } from './define'

// ---- Shop by category ------------------------------------------------------
export const categoryGrid = defineBlock({
  type: 'category_grid',
  label: 'Shop by category',
  description: 'A scrolling row of image cards. Show your Featured categories (chosen under Shop → Featured), or build the cards by hand.',
  templates: ALL,
  schema: z
    .object({
      eyebrow: z.string().trim().max(60).default(''),
      heading: z.string().trim().max(120).default(''),
      source: z.enum(['featured', 'manual']).default('manual'),
      items: z.array(z.object({ label: z.string().trim().min(1).max(60), link: href, image: requiredImage })).max(12).default([]),
    })
    .superRefine((v, ctx) => {
      if (v.source === 'manual' && v.items.length === 0) ctx.addIssue({ code: 'custom', path: ['items'], message: 'Add at least one card' })
    }),
  fields: [
    { key: 'eyebrow', label: 'Small heading above', type: 'text' },
    { key: 'heading', label: 'Heading', type: 'text' },
    { key: 'source', label: 'Cards come from', type: 'select', options: [{ value: 'featured', label: 'Featured categories (Shop → Featured)' }, { value: 'manual', label: 'Cards I build by hand' }] },
    {
      key: 'items', label: 'Cards', type: 'list', itemLabel: 'Card', min: 0, max: 12, itemTitleKey: 'label', showIf: { key: 'source', equals: 'manual' },
      newItem: () => ({ label: 'New category', link: '/collections', image: emptyImage() }),
      fields: [
        { key: 'label', label: 'Label', type: 'text' },
        { key: 'link', label: 'Link', type: 'link' },
        { key: 'image', label: 'Image (3:4 portrait works best)', type: 'image' },
      ],
    },
  ],
  defaults: { eyebrow: 'Shop by Category', heading: 'Explore Our Collections', source: 'featured', items: [] },
})

// ---- Product carousel (best sellers, new arrivals, ...) --------------------
export const productCarousel = defineBlock({
  type: 'product_carousel',
  label: 'Product carousel',
  description: 'A scrolling row of product cards. Show your Featured products (chosen under Shop → Featured), a collection, a category, or hand-picked products.',
  templates: ALL,
  schema: z
    .object({
      heading: z.string().trim().max(120).default(''),
      linkLabel: z.string().trim().max(60).default(''),
      link: href.default(''),
      sourceType: z.enum(['manual', 'collection', 'category', 'featured']).default('collection'),
      productIds: z.array(z.string().uuid()).max(24).default([]),
      collectionSlug: slug.optional().or(z.literal('')),
      categorySlug: slug.optional().or(z.literal('')),
      limit: z.number().int().min(1).max(24).default(12),
    })
    .superRefine((v, ctx) => {
      if (v.sourceType === 'manual' && v.productIds.length === 0) ctx.addIssue({ code: 'custom', path: ['productIds'], message: 'Choose at least one product' })
      if (v.sourceType === 'collection' && !v.collectionSlug) ctx.addIssue({ code: 'custom', path: ['collectionSlug'], message: 'Choose a collection' })
      if (v.sourceType === 'category' && !v.categorySlug) ctx.addIssue({ code: 'custom', path: ['categorySlug'], message: 'Choose a category' })
    }),
  fields: [
    { key: 'heading', label: 'Heading', type: 'text' },
    { key: 'linkLabel', label: 'Link text', type: 'text', hint: 'e.g. Browse Collection' },
    { key: 'link', label: 'Link', type: 'link' },
    { key: 'sourceType', label: 'Products come from', type: 'select', options: [{ value: 'collection', label: 'A collection' }, { value: 'category', label: 'A category' }, { value: 'featured', label: 'Featured products (Shop → Featured)' }, { value: 'manual', label: 'Hand-picked products' }] },
    { key: 'collectionSlug', label: 'Collection', type: 'collectionRef', showIf: { key: 'sourceType', equals: 'collection' } },
    { key: 'categorySlug', label: 'Category', type: 'categoryRef', showIf: { key: 'sourceType', equals: 'category' } },
    { key: 'productIds', label: 'Products', type: 'productList', showIf: { key: 'sourceType', equals: 'manual' } },
    { key: 'limit', label: 'Maximum products', type: 'number' },
  ],
  defaults: { heading: 'Featured pieces', linkLabel: 'Shop all', link: '/collections', sourceType: 'featured', productIds: [], collectionSlug: '', categorySlug: '', limit: 12 },
})

// ---- Trust bar (content comes from the shared "trust" global) ---------------
export const trustBar = defineBlock({
  type: 'trust_bar',
  label: 'Trust bar',
  description: 'The row of reassurance cards (shipping, returns, hallmark). Edit the items under Site → Trust items; they also appear in the footer.',
  templates: GENERAL,
  schema: z.object({}),
  fields: [],
  defaults: {},
})

// ---- Silver idols feature ---------------------------------------------------
export const idolsFeature = defineBlock({
  type: 'idols_feature',
  label: 'Featured idols',
  description: 'A large featured product with a row of arch-shaped product cards. Names and prices always come from the catalogue.',
  templates: GENERAL,
  schema: z.object({
    title: z.string().trim().max(80).default(''),
    moreLabel: z.string().trim().max(40).default(''),
    moreLink: href.default(''),
    featuredProductId: z.string().uuid('Choose a product'),
    kicker: z.string().trim().max(80).default(''),
    specLine: z.string().trim().max(120).default(''),
    featuredImage: requiredImage,
    items: z
      .array(z.object({ productId: z.string().uuid('Choose a product'), studioImage: requiredImage, closeUpImage: imageRef }))
      .min(1)
      .max(6),
    contactShadow: z.boolean().default(false),
    imageFit: z.enum(['cover', 'contain']).default('cover'),
  }),
  fields: [
    { key: 'title', label: 'Heading', type: 'text' },
    { key: 'moreLabel', label: 'Link text', type: 'text' },
    { key: 'moreLink', label: 'Link', type: 'link' },
    { key: 'featuredProductId', label: 'Featured product', type: 'productRef' },
    { key: 'kicker', label: 'Small label above name', type: 'text' },
    { key: 'specLine', label: 'Spec line', type: 'text', hint: 'e.g. Handcrafted 925 Hallmarked Silver' },
    { key: 'featuredImage', label: 'Featured image (wide, about 1400×850)', type: 'image' },
    {
      key: 'items', label: 'Arch cards', type: 'list', itemLabel: 'Card', min: 1, max: 6,
      newItem: () => ({ productId: '', studioImage: emptyImage(), closeUpImage: emptyImage() }),
      fields: [
        { key: 'productId', label: 'Product', type: 'productRef' },
        { key: 'studioImage', label: 'Studio image (900×1080)', type: 'image' },
        { key: 'closeUpImage', label: 'Close-up image (optional)', type: 'image' },
      ],
    },
    { key: 'contactShadow', label: 'Soft shadow under idol (for cut-out photos)', type: 'bool' },
    { key: 'imageFit', label: 'Image fit', type: 'select', options: [{ value: 'cover', label: 'Fill the arch' }, { value: 'contain', label: 'Keep whole image' }] },
  ],
  defaults: { title: 'Silver God Idols', moreLabel: 'EXPLORE MORE', moreLink: '/collections/silver-god-idols', featuredProductId: '', kicker: 'SACRED SILVER COLLECTION', specLine: '', featuredImage: emptyImage(), items: [], contactShadow: false, imageFit: 'cover' },
})

// ---- Collection showcase ----------------------------------------------------
export const collectionShowcase = defineBlock({
  type: 'collection_showcase',
  label: 'Collection showcase',
  description: 'A product carousel with category tabs. Add several collections to get a switcher.',
  templates: GENERAL,
  schema: z.object({
    collections: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(40),
          heading: z.string().trim().max(80).default(''),
          exploreLabel: z.string().trim().max(40).default(''),
          exploreLink: href.default(''),
          switcherImage: imageRef,
          collectionSlug: slug,
          tabCategorySlugs: z.array(slug).max(8).default([]),
        }),
      )
      .min(1)
      .max(4),
  }),
  fields: [
    {
      key: 'collections', label: 'Collections', type: 'list', itemLabel: 'Collection', min: 1, max: 4, itemTitleKey: 'label',
      newItem: () => ({ label: 'COLLECTION', heading: 'OUR COLLECTION', exploreLabel: 'EXPLORE COLLECTION', exploreLink: '/collections', switcherImage: emptyImage(), collectionSlug: '', tabCategorySlugs: [] }),
      fields: [
        { key: 'label', label: 'Small label', type: 'text' },
        { key: 'heading', label: 'Heading', type: 'text' },
        { key: 'collectionSlug', label: 'Products from collection', type: 'collectionRef' },
        { key: 'tabCategorySlugs', label: 'Category tabs (besides "All")', type: 'categoryList' },
        { key: 'exploreLabel', label: 'Button text', type: 'text' },
        { key: 'exploreLink', label: 'Button link', type: 'link' },
        { key: 'switcherImage', label: 'Switcher image (only used when there are several collections)', type: 'image' },
      ],
    },
  ],
  defaults: { collections: [{ label: 'COLLECTION', heading: 'OUR COLLECTION', exploreLabel: 'EXPLORE COLLECTION', exploreLink: '/collections', switcherImage: emptyImage(), collectionSlug: 'signature', tabCategorySlugs: [] }] },
})

// ---- Newsletter (the jewellery box) -----------------------------------------
export const newsletter = defineBlock({
  type: 'newsletter',
  label: 'Newsletter box',
  description: 'The jewellery-box email signup. Subscribers appear under Audience.',
  templates: GENERAL,
  schema: z.object({
    eyebrow: z.string().trim().max(60).default(''),
    title: z.string().trim().min(1).max(120),
    text: z.string().trim().max(300).default(''),
    buttonLabel: z.string().trim().min(1).max(30).default('SUBSCRIBE'),
    successMessage: z.string().trim().max(120).default('Thank you. We’ll be in touch.'),
  }),
  fields: [
    { key: 'eyebrow', label: 'Small heading', type: 'text' },
    { key: 'title', label: 'Heading', type: 'text' },
    { key: 'text', label: 'Text', type: 'textarea' },
    { key: 'buttonLabel', label: 'Button text', type: 'text' },
    { key: 'successMessage', label: 'Message after signing up', type: 'text' },
  ],
  defaults: { eyebrow: 'THE VESENTI LIST', title: 'Be the first to open what’s new', text: 'New arrivals and silver idol collections, delivered to your inbox.', buttonLabel: 'SUBSCRIBE', successMessage: 'Thank you. We’ll be in touch.' },
})
