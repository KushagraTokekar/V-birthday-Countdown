const EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];

/**
 * Generates candidate URLs for a local photo path so replacing e.g. memory-1.png
 * with memory-1.jpg, .jpeg, .webp, or .avif works automatically without config edits.
 */
export function getImageCandidates(src: string): string[] {
  const clean = src.split('?')[0];
  const match = clean.match(/^(.*)\.(png|jpe?g|webp|avif)$/i);
  if (!match) return [src];

  const stem = match[1];
  const list = [src];
  for (const ext of EXTENSIONS) {
    const candidate = `${stem}${ext}`;
    if (!list.includes(candidate)) {
      list.push(candidate);
    }
  }
  return list;
}
