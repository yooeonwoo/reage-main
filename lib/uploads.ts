const formats = {
  'application/pdf': { extension: 'pdf', matches: (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d },
  'image/jpeg': { extension: 'jpg', matches: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { extension: 'png', matches: (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  'image/webp': { extension: 'webp', matches: (b: Uint8Array) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 },
};

export async function uploadExtension(file: File, kind: 'document' | 'image') {
  if (!file.size || file.size > 4 * 1024 * 1024) return null;
  if (kind === 'document' ? file.type === 'image/webp' : file.type === 'application/pdf') return null;
  const format = formats[file.type as keyof typeof formats];
  if (!format || !format.matches(new Uint8Array(await file.slice(0, 12).arrayBuffer()))) return null;
  return format.extension;
}

export function isPublicImageUrl(value: string) {
  try {
    if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
