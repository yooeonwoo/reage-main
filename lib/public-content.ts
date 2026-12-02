import { isPublicImageUrl } from './uploads';

export const editorialKinds = ['notices', 'magazine', 'gallery'] as const;
export const editorialBucket = 'reage-content-images';
export const richContentPrefix = 'reage-rich-html-v1\n';
export const contentIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const contentImagePattern = /^[a-f0-9-]{36}\.(?:jpg|png|webp)$/i;
export type EditorialKind = typeof editorialKinds[number];

export function isEditorialKind(value: string): value is EditorialKind {
  return editorialKinds.some(kind => kind === value);
}

export const editorialPaths = { notices: '/updates/notices', magazine: '/magazine.html', gallery: '/gallery.html' };

export function contentUrl(value: string | null) {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value)) return null;
  return isPublicImageUrl(value) ? value : null;
}

export const contentImagePrefix = (id: string) => `/api/content/images/${id}/`;

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function inline(text: string) {
  const tokens = /(!?)\[([^\]\n]*)\]\(([^\s()]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let html = '';
  let offset = 0;
  for (const match of text.matchAll(tokens)) {
    const [source, image, label, address, strong, emphasis] = match;
    html += escapeHtml(text.slice(offset, match.index));
    const url = address && contentUrl(address);
    if (url) {
      const safeUrl = escapeHtml(url);
      html += image ? `<img src="${safeUrl}" alt="${escapeHtml(label)}" loading="lazy">`
        : `<a href="${safeUrl}">${escapeHtml(label)}</a>`;
    } else if (strong) html += `<strong>${escapeHtml(strong)}</strong>`;
    else if (emphasis) html += `<em>${escapeHtml(emphasis)}</em>`;
    else html += escapeHtml(source);
    offset = match.index + source.length;
  }
  return html + escapeHtml(text.slice(offset));
}

export function renderPlainContentBody(body: string) {
  const fragments: string[] = [];
  let list: 'ul' | 'ol' | undefined;
  for (const line of body.trim().split(/\r?\n/)) {
    const bullet = line.match(/^(-|\d+\.)\s+(.+)$/);
    const listType = bullet ? (bullet[1] === '-' ? 'ul' : 'ol') : undefined;
    if (list !== listType) {
      if (list) fragments.push(`</${list}>`);
      if (listType) fragments.push(`<${listType}>`);
      list = listType;
    }
    if (bullet) fragments.push(`<li>${inline(bullet[2])}</li>`);
    else if (line.startsWith('## ')) fragments.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.trim()) fragments.push(`<p>${inline(line)}</p>`);
  }
  if (list) fragments.push(`</${list}>`);
  return fragments.join('');
}
