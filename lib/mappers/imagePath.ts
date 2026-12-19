export function toPublicImageSource(path: string | null | undefined): string | undefined {
  if (!path) return undefined;

  if (path.startsWith('/') && !path.startsWith('//')) return path;

  try {
    const url = new URL(path);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
