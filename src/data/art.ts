/** Original key art rendered by tools/render-art.ts. */
export const artUrl = (kind: 'film' | 'hero', id: string, size: 'full' | 'small'): string =>
  `${import.meta.env.BASE_URL}art/${size}/${kind}-${id}.webp`;

/** Official trailers stay on YouTube; the site only links to a search for them. */
export const trailerUrl = (title: string, year: number): string =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`Marvel ${title} ${year} official trailer`)}`;
