const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Empty picture frame, a reminder to add one in the halftone style. */
export const PLACEHOLDER_PICTURE = dataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="800" height="800">' +
    '<rect width="100" height="100" fill="#e3eaf5"/><circle cx="68" cy="30" r="10" fill="#ffc861"/>' +
    '<path d="M48 78 74 48 100 74V100H48Z" fill="#cdd9ec"/><path d="M0 82 34 40 78 100H0Z" fill="#b3c4e0"/></svg>',
);
