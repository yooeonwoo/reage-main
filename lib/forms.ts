export type FormState = { error?: string; success?: string };

export function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

export const loginIdPattern = /^[a-z][a-z0-9_]{3,19}$/;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function localPath(value: unknown, fallback = '/mypage') {
  if (typeof value !== 'string' || !value.startsWith('/') || /^\/[\/\\]/.test(value) || /[\\\u0000-\u001f]/.test(value)) return fallback;
  try {
    const url = new URL(value, 'https://reage.invalid');
    if (url.origin === 'https://reage.invalid' && !/^\/(?:\/|%2f|%5c)/i.test(url.pathname)) {
      return url.pathname + url.search + url.hash;
    }
  } catch {
    return fallback;
  }
  return fallback;
}
