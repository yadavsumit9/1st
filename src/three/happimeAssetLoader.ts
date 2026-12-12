// Lossless PNG binary asset container decoder for HappiMe V2 3D models and HDR studio lighting.
// The PNG files under /assets/aistudio/ are lossless RGB binary data carriers, NOT product images.

export type HappimeAssetKey = 'calm' | 'period' | 'hdr';

export interface HappimeAssetSpec {
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly compressedBytes: number;
  readonly originalBytes: number;
  readonly sha256: string;
  readonly mime: string;
}

export const HAPPIME_ASSETS_MANIFEST: Record<HappimeAssetKey, HappimeAssetSpec> = {
  calm: {
    file: 'happime-calm-asset_2a14db8b.png',
    width: 832,
    height: 665,
    compressedBytes: 1658938,
    originalBytes: 5369444,
    sha256: '7d56764a0d136ab648ccc1fa98516afbb4dfbdd0f71022c3fe1d8873889e9c5e',
    mime: 'model/gltf-binary',
  },
  period: {
    file: 'happime-period-asset_112dff5e.png',
    width: 832,
    height: 739,
    compressedBytes: 1843071,
    originalBytes: 5542416,
    sha256: '655e52f66b94cfff54b2433d051e42168c4ae7db1f55a69dd570018f0d279469',
    mime: 'model/gltf-binary',
  },
  hdr: {
    file: 'happime-hdr-asset_ec7d0ce9.png',
    width: 256,
    height: 143,
    compressedBytes: 109185,
    originalBytes: 659742,
    sha256: '508449ec79b5c47f6703cd6d86f95e384ff11a3d7aecd4d3b46f4ad484489aca',
    mime: 'application/octet-stream',
  },
};

export const HAPPIME_FALLBACK_RENDERS = {
  bergamot: '/assets/aistudio/calm-realistic-render_1f0daa00.png',
  fig: '/assets/aistudio/period-realistic-render_0824724e.png',
} as const;

const cache = new Map<string, Promise<string>>();

export async function getHappimeAssetURL(
  key: HappimeAssetKey,
  pngURL?: string,
): Promise<string> {
  const spec = HAPPIME_ASSETS_MANIFEST[key];
  if (!spec) {
    throw new Error(`Unknown HappiMe asset: ${key}`);
  }
  const url = pngURL || `/assets/aistudio/${spec.file}`;
  const cacheKey = `${key}:${url}`;
  const existing = cache.get(cacheKey);
  if (existing) return existing;

  const pending = (async () => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Asset fetch failed: ${url} (${response.status})`);
    }
    const bitmap = await createImageBitmap(await response.blob(), {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    });
    const canvas = document.createElement('canvas');
    try {
      if (bitmap.width !== spec.width || bitmap.height !== spec.height) {
        throw new Error(
          `Asset image resized: ${key}. Original PNG bytes required.`,
        );
      }
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        throw new Error('Cannot create 2D decoding context');
      }
      ctx.drawImage(bitmap, 0, 0);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const compressed = new Uint8Array(spec.compressedBytes);
      for (let i = 0, j = 0; j < compressed.length; i += 4) {
        compressed[j++] = rgba[i];
        if (j < compressed.length) compressed[j++] = rgba[i + 1];
        if (j < compressed.length) compressed[j++] = rgba[i + 2];
      }
      const stream = new Blob([compressed])
        .stream()
        .pipeThrough(new DecompressionStream('gzip'));
      const raw = await new Response(stream).arrayBuffer();
      if (raw.byteLength !== spec.originalBytes) {
        throw new Error(`Wrong decoded length: ${key}`);
      }
      if (!globalThis.crypto?.subtle) {
        throw new Error(
          'Use a secure HTTPS or localhost preview to verify asset integrity.',
        );
      }
      const digest = await crypto.subtle.digest('SHA-256', raw);
      const hex = Array.from(new Uint8Array(digest), (x) =>
        x.toString(16).padStart(2, '0'),
      ).join('');
      if (hex !== spec.sha256) {
        throw new Error(
          `Asset integrity failed: ${key}. PNG must be unchanged.`,
        );
      }
      return URL.createObjectURL(new Blob([raw], { type: spec.mime }));
    } finally {
      bitmap.close();
      canvas.width = 0;
      canvas.height = 0;
    }
  })();

  cache.set(cacheKey, pending);
  try {
    return await pending;
  } catch (error) {
    cache.delete(cacheKey);
    throw error;
  }
}

export function preloadHappimeAssets(): Promise<[string, string, string]> {
  return Promise.all([
    getHappimeAssetURL('calm'),
    getHappimeAssetURL('period'),
    getHappimeAssetURL('hdr'),
  ]);
}
