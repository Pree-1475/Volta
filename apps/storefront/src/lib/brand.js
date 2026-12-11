/** The shop's name as set in the admin. The server writes it into the page head, so it is known before anything renders. */
export const brandName = () => document.querySelector('meta[name="application-name"]')?.content || ''
