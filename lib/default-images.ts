const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Lucky cat, used until the user uploads a logo. */
export const DEFAULT_LOGO = dataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">' +
    '<g stroke="#2c3e50" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M20 48 18 14 40 28 H60 L82 14 80 48 C88 72 72 90 50 90 S12 72 20 48Z" fill="#fff"/>' +
    '<path d="M28 27 38 33 30 39Z" fill="#fb923c" stroke="none"/><path d="M72 27 62 33 70 39Z" fill="#fb923c" stroke="none"/>' +
    '<path d="M32 54q5-7 10 0M58 54q5-7 10 0M43 68q3.5 5 7 0q3.5 5 7 0M8 58l10 2M8 72l10-3M92 58l-10 2M92 72l-10-3" fill="none"/></g>' +
    '<circle cx="50" cy="62" r="3.5" fill="#dca0a0"/></svg>',
);

/** Round bear, used until the user uploads a picture for the halftone style. */
export const DEFAULT_PICTURE = dataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="800" height="800">' +
    '<g fill="#8ecbf0"><circle cx="24" cy="26" r="15"/><circle cx="76" cy="26" r="15"/><circle cx="50" cy="54" r="40"/></g>' +
    '<g fill="#ffd9a8"><circle cx="24" cy="26" r="7"/><circle cx="76" cy="26" r="7"/></g>' +
    '<ellipse cx="50" cy="62" rx="28" ry="24" fill="#f7ecdf"/><g fill="#f5b5b5"><circle cx="28" cy="62" r="6"/><circle cx="72" cy="62" r="6"/></g>' +
    '<g fill="none" stroke="#5b6b85" stroke-width="3.5" stroke-linecap="round"><path d="M34 52q5-7 10 0M56 52q5-7 10 0M42 67q8 10 16 0"/></g></svg>',
);
