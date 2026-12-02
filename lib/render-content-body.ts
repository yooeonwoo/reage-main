import sanitizeHtml from 'sanitize-html';
import { contentUrl, renderPlainContentBody, richContentPrefix } from './public-content';

export function sanitizeContentHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'em', 'u', 's', 'span', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'a', 'img'],
    allowedAttributes: {
      span: ['style'],
      a: ['href', 'title'],
      img: ['src', 'alt', 'title', 'loading', 'width', 'height'],
      ol: ['start'],
    },
    allowedSchemes: ['https'],
    allowProtocolRelative: false,
    allowedStyles: {
      span: {
        color: [/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i, /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/],
        'font-size': [/^(?:1[2-9]|[2-3]\d|4[0-8])px$/],
      },
    },
    transformTags: {
      a: (_tag, attrs) => {
        const href = contentUrl(attrs.href);
        return { tagName: href ? 'a' : 'span', attribs: href ? { ...attrs, href } : {} };
      },
      img: (_tag, attrs) => {
        const src = contentUrl(attrs.src);
        if (!src) return { tagName: 'span', attribs: {} };
        const image: Record<string, string> = { ...attrs, src, loading: 'lazy' };
        for (const dimension of ['width', 'height'] as const) {
          if (!/^[1-9]\d{0,5}$/.test(attrs[dimension] ?? '')) delete image[dimension];
        }
        return { tagName: 'img', attribs: image };
      },
    },
  });
}

export function renderContentBody(body: string) {
  const normalized = body.replace(/\r\n/g, '\n');
  return normalized.startsWith(richContentPrefix)
    ? sanitizeContentHtml(normalized.slice(richContentPrefix.length))
    : renderPlainContentBody(normalized);
}
