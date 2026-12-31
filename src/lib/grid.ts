/** Squares across the page, and the size of one in px. The same numbers as --u in src/index.css. */
export const columns = (w = window.innerWidth) => (w >= 1024 ? 20 : w >= 640 ? 12 : 6);
export const unit = () => window.innerWidth / columns();
