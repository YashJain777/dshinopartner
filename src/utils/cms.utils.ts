/**
 * Lightweight CMS helpers.
 * - decodeHtmlEntities / stripHtmlTags: used for plain-text search & previews.
 * - formatCmsDate: formats ISO timestamps for "Last updated" labels.
 */

const ENTITY_MAP: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&rsquo;': "'",
  '&lsquo;': "'",
  '&rdquo;': '"',
  '&ldquo;': '"',
  '&mdash;': '—',
  '&ndash;': '–',
};

export const decodeHtmlEntities = (text: string): string =>
  text.replace(
    /&(nbsp|amp|lt|gt|quot|#39|rsquo|lsquo|rdquo|ldquo|mdash|ndash);/gi,
    match => ENTITY_MAP[match.toLowerCase()] ?? match,
  );

export const stripHtmlTags = (raw?: string | null): string => {
  if (!raw) {
    return '';
  }
  return decodeHtmlEntities(
    raw
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
};

export const formatCmsDate = (iso?: string): string | undefined => {
  if (!iso) {
    return undefined;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};
