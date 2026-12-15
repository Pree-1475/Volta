/** A LIKE pattern that matches the text literally: % and _ typed by a person are not wildcards. */
export const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
