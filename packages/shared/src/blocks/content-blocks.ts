import { z } from 'zod'
import { emptyImage, href, requiredImage } from '../common'
import { ALL, defineBlock, GENERAL } from './define'

export const richText = defineBlock({
  type: 'rich_text',
  label: 'Text',
  description: 'A block of text with an optional heading. Supports **bold**, *italic*, lists and [links](/page).',
  templates: ALL,
  schema: z.object({
    heading: z.string().trim().max(160).default(''),
    content: z.string().trim().max(10000).default(''),
    align: z.enum(['left', 'center']).default('left'),
  }),
  fields: [
    { key: 'heading', label: 'Heading', type: 'text' },
    { key: 'content', label: 'Text', type: 'rich' },
    { key: 'align', label: 'Alignment', type: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }] },
  ],
  defaults: { heading: '', content: '', align: 'left' },
})

export const imageBanner = defineBlock({
  type: 'image_banner',
  label: 'Image banner',
  description: 'A wide image with a heading and button on top.',
  templates: ALL,
  schema: z.object({
    image: requiredImage,
    heading: z.string().trim().max(120).default(''),
    text: z.string().trim().max(300).default(''),
    ctaLabel: z.string().trim().max(40).default(''),
    link: href.default(''),
    height: z.enum(['sm', 'md', 'lg']).default('md'),
    align: z.enum(['left', 'center']).default('center'),
  }),
  fields: [
    { key: 'image', label: 'Image', type: 'image' },
    { key: 'heading', label: 'Heading', type: 'text' },
    { key: 'text', label: 'Text', type: 'textarea' },
    { key: 'ctaLabel', label: 'Button text', type: 'text' },
    { key: 'link', label: 'Button link', type: 'link' },
    { key: 'height', label: 'Height', type: 'select', options: [{ value: 'sm', label: 'Short' }, { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Tall' }] },
    { key: 'align', label: 'Text alignment', type: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }] },
  ],
  defaults: { image: emptyImage(), heading: '', text: '', ctaLabel: '', link: '', height: 'md', align: 'center' },
})

export const imageTextSplit = defineBlock({
  type: 'image_text_split',
  label: 'Image + text',
  description: 'An image beside a heading, text and button.',
  templates: ALL,
  schema: z.object({
    image: requiredImage,
    heading: z.string().trim().max(120).default(''),
    content: z.string().trim().max(4000).default(''),
    ctaLabel: z.string().trim().max(40).default(''),
    link: href.default(''),
    imagePosition: z.enum(['left', 'right']).default('left'),
  }),
  fields: [
    { key: 'image', label: 'Image', type: 'image' },
    { key: 'heading', label: 'Heading', type: 'text' },
    { key: 'content', label: 'Text', type: 'rich' },
    { key: 'ctaLabel', label: 'Button text', type: 'text' },
    { key: 'link', label: 'Button link', type: 'link' },
    { key: 'imagePosition', label: 'Image side', type: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
  ],
  defaults: { image: emptyImage(), heading: '', content: '', ctaLabel: '', link: '', imagePosition: 'left' },
})

export const faq = defineBlock({
  type: 'faq',
  label: 'Questions & answers',
  description: 'An expandable list of questions and answers.',
  templates: GENERAL,
  schema: z.object({
    heading: z.string().trim().max(120).default(''),
    items: z.array(z.object({ question: z.string().trim().min(1).max(200), answer: z.string().trim().min(1).max(3000) })).min(1).max(30),
  }),
  fields: [
    { key: 'heading', label: 'Heading', type: 'text' },
    {
      key: 'items', label: 'Questions', type: 'list', itemLabel: 'Question', min: 1, max: 30, itemTitleKey: 'question',
      newItem: () => ({ question: '', answer: '' }),
      fields: [{ key: 'question', label: 'Question', type: 'text' }, { key: 'answer', label: 'Answer', type: 'rich' }],
    },
  ],
  defaults: { heading: 'Frequently asked questions', items: [{ question: '', answer: '' }] },
})

export const reviewsBlock = defineBlock({
  type: 'reviews',
  label: 'Customer reviews',
  description: 'Shows approved reviews marked "feature on homepage". Shows nothing until real reviews exist.',
  templates: GENERAL,
  schema: z.object({ heading: z.string().trim().max(120).default(''), limit: z.number().int().min(1).max(12).default(6) }),
  fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'limit', label: 'How many', type: 'number' }],
  defaults: { heading: 'Loved by our customers', limit: 6 },
})

export const spacer = defineBlock({
  type: 'spacer',
  label: 'Spacer',
  description: 'Empty vertical space.',
  templates: ALL,
  schema: z.object({ size: z.enum(['sm', 'md', 'lg']).default('md') }),
  fields: [{ key: 'size', label: 'Size', type: 'select', options: [{ value: 'sm', label: 'Small' }, { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Large' }] }],
  defaults: { size: 'md' },
})

// ---- Collection page blocks -------------------------------------------------
export const listingHero = defineBlock({
  type: 'listing_hero',
  label: 'Collection banner',
  description: 'Banner at the top of the shop page with quick links to categories.',
  templates: ['collection'],
  schema: z.object({
    image: requiredImage,
    /** Which part of the picture stays in view (x% y%). The banner is a wide strip, so a tall photo is cropped. */
    imagePosition: z.string().trim().regex(/^\d{1,3}% \d{1,3}%$/, 'Use two percentages, like 50% 60%').default('75% 22%'),
    title: z.string().trim().max(60).default('vesenti'),
    quickLinks: z.array(z.object({ label: z.string().trim().min(1).max(40), description: z.string().trim().max(100).default(''), categorySlug: z.string().trim().max(120) })).max(8),
  }),
  fields: [
    { key: 'image', label: 'Banner image', type: 'image', hint: 'A wide photo, at least 1,600 px across, looks sharpest.' },
    { key: 'imagePosition', label: 'Which part of the picture to show', type: 'text', hint: 'Two percentages, across then down: 50% 0% shows the top, 50% 100% the bottom. Try 50% 60% for a face and a necklace.' },
    { key: 'title', label: 'Title', type: 'text' },
    {
      key: 'quickLinks', label: 'Quick links', type: 'list', itemLabel: 'Link', max: 8, itemTitleKey: 'label',
      newItem: () => ({ label: '', description: '', categorySlug: 'all' }),
      fields: [
        { key: 'label', label: 'Label', type: 'text' },
        { key: 'description', label: 'Short description', type: 'text' },
        { key: 'categorySlug', label: 'Category', type: 'categoryRef', hint: 'Choose "All" to show everything.' },
      ],
    },
  ],
  defaults: { image: emptyImage(), imagePosition: '75% 22%', title: 'vesenti', quickLinks: [] },
})

export const productListing = defineBlock({
  type: 'product_listing',
  label: 'Product grid with filters',
  description: 'The filterable product grid. Filter groups are edited under Catalogue → Filters.',
  templates: ['collection'],
  schema: z.object({
    tiles: z
      .array(z.object({ afterIndex: z.number().int().min(1).max(60), title: z.string().trim().max(60), italic: z.string().trim().max(40).default(''), body: z.string().trim().max(240).default(''), image: requiredImage, link: href }))
      .max(6)
      .default([]),
  }),
  fields: [
    {
      key: 'tiles', label: 'Feature tiles between products', type: 'list', itemLabel: 'Tile', max: 6, itemTitleKey: 'title',
      newItem: () => ({ afterIndex: 6, title: '', italic: '', body: '', image: emptyImage(), link: '' }),
      fields: [
        { key: 'afterIndex', label: 'Show after product number', type: 'number' },
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'italic', label: 'Italic word', type: 'text' },
        { key: 'body', label: 'Text', type: 'textarea' },
        { key: 'image', label: 'Image', type: 'image' },
        { key: 'link', label: 'Link', type: 'link' },
      ],
    },
  ],
  defaults: { tiles: [] },
})

export const collectionStory = defineBlock({
  type: 'collection_story',
  label: 'Collection story',
  description: 'Heading and text below the grid. Uses each collection’s own description, or the fallback text.',
  templates: ['collection'],
  schema: z.object({ headingSuffix: z.string().trim().max(120).default(''), fallback: z.string().trim().max(4000).default('') }),
  fields: [
    { key: 'headingSuffix', label: 'Heading ending', type: 'text', hint: 'Shown after the collection name, e.g. “— Handcrafted Elegance”' },
    { key: 'fallback', label: 'Fallback text', type: 'rich' },
  ],
  defaults: { headingSuffix: '', fallback: '' },
})
