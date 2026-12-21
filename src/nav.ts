export type Page = "home" | "design" | "collection" | "size" | "about" | "contact";

/** Which page this HTML file is. Set by data-page on the html element. */
export const page = (document.documentElement.dataset.page ?? "home") as Page;

/** Link to another page of this site, whatever the base path is. */
export const href = (slug: string) => `${import.meta.env.BASE_URL}${slug}`;
