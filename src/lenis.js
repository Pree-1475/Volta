// Shared Lenis instance so route changes and menus can control scrolling.
let instance = null
export const setLenis = (l) => { instance = l }
export const getLenis = () => instance
