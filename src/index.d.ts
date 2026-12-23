export interface ImageOptions {
  maxEdge?: number;
  maxBytes?: number;
  type?: 'image/jpeg' | 'image/png' | 'image/webp';
  quality?: number;
  crop?: { x: number; y: number; width: number; height: number };
  keepOriginal?: boolean;
}
export function compressImage(source: Blob, options?: ImageOptions): Promise<{
  blob: Blob; width: number; height: number; original: boolean;
}>;
