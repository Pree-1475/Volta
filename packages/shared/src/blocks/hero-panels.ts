import { z } from 'zod'
import { emptyImage, href, requiredImage } from '../common'
import { defineBlock, GENERAL } from './define'

const panel = z.object({
  title: z.string().trim().min(1).max(60),
  link: href,
  images: z.array(requiredImage).min(1).max(6),
  objectPosition: z.string().trim().max(30).default('50% 40%'),
})

export const heroPanels = defineBlock({
  type: 'hero_panels',
  label: 'Hero panels',
  description: 'Full-width opening section with up to three image panels that each link to a collection.',
  templates: GENERAL,
  schema: z.object({
    panels: z.array(panel).min(1).max(3),
    intervalMs: z.number().int().min(2000).max(15000).default(5500),
  }),
  fields: [
    {
      key: 'panels', label: 'Panels', type: 'list', itemLabel: 'Panel', min: 1, max: 3, itemTitleKey: 'title',
      newItem: () => ({ title: 'New panel', link: '/collections', images: [emptyImage()], objectPosition: '50% 40%' }),
      fields: [
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'link', label: 'Link', type: 'link' },
        { key: 'images', label: 'Slideshow images', type: 'imageList', hint: '1 to 6 images; they fade in sequence.' },
        { key: 'objectPosition', label: 'Focal point (CSS, e.g. 50% 40%)', type: 'text' },
      ],
    },
    { key: 'intervalMs', label: 'Time between slides (ms)', type: 'number', hint: 'Milliseconds, e.g. 5500' },
  ],
  defaults: { panels: [{ title: 'Rings', link: '/collections/rings', images: [emptyImage()], objectPosition: '50% 40%' }], intervalMs: 5500 },
})
