export function withBase(value: string): string {
  if (!value) return value;
  if (/^(https?:|data:|blob:)/i.test(value) || value.startsWith('#')) {
    return value;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = value.startsWith('/') ? value.slice(1) : value;
  if (normalizedBase !== '/' && `/${cleanPath}`.startsWith(normalizedBase)) {
    return `/${cleanPath}`;
  }
  return `${normalizedBase}${cleanPath}`;
}

export function safeUrl(value: string | undefined | null): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, window.location.origin);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export interface ParsedVideo {
  provider: 'YouTube' | 'Facebook';
  watch: string;
  embed: string;
  thumbnail: string | null;
}

export function parseVideo(value: string | undefined | null): ParsedVideo | null {
  const url = safeUrl(value);
  if (!url || url.startsWith('/') || url.startsWith('#')) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    const youtubeId = /^[A-Za-z0-9_-]{6,}$/;

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/')[1];
      if (!id || !youtubeId.test(id)) return null;
      return {
        provider: 'YouTube',
        watch: url,
        embed: `https://www.youtube-nocookie.com/embed/${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }

    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      let id = parsed.searchParams.get('v');
      if (!id) {
        const match = /^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{6,})/.exec(parsed.pathname);
        if (match) id = match[1];
      }
      if (!id || !youtubeId.test(id)) return null;
      return {
        provider: 'YouTube',
        watch: url,
        embed: `https://www.youtube-nocookie.com/embed/${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }

    if (host === 'fb.watch' || host === 'facebook.com' || host.endsWith('.facebook.com')) {
      const isPost =
        /\/(posts|permalink\.php|story\.php)/.test(parsed.pathname) ||
        parsed.searchParams.has('story_fbid');
      const plugin = isPost ? 'post' : 'video';
      return {
        provider: 'Facebook',
        watch: url,
        embed: `https://www.facebook.com/plugins/${plugin}.php?href=${encodeURIComponent(url)}&show_text=false`,
        thumbnail: null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function compressImageToWebP(
  file: File,
  maxWidth = 1600,
  quality = 0.85
): Promise<{ mimeType: string; dataBase64: string; blob: Blob }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const finishWithType = (mimeType: string) => {
          const dataBase64 = canvas.toDataURL(mimeType, quality);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Image encoding failed.'));
                return;
              }
              resolve({ mimeType, dataBase64, blob });
            },
            mimeType,
            quality
          );
        };

        const testWebp = canvas.toDataURL('image/webp', quality);
        if (testWebp.startsWith('data:image/webp')) {
          finishWithType('image/webp');
        } else {
          finishWithType('image/jpeg');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export interface UploadImageOptions {
  idToken: string;
  cloudinaryCloudName?: string;
  cloudinaryUploadPreset?: string;
}

export async function uploadImageFile(
  file: File,
  options: UploadImageOptions
): Promise<string> {
  const compressed = await compressImageToWebP(file);
  const cloudName = (options.cloudinaryCloudName || '').trim();
  const uploadPreset = (options.cloudinaryUploadPreset || '').trim();

  // 1. Prefer direct Cloudinary browser upload when configured (works on GitHub Pages + Node)
  if (
    cloudName &&
    uploadPreset &&
    /^[a-zA-Z0-9_-]+$/.test(cloudName) &&
    /^[a-zA-Z0-9_-]+$/.test(uploadPreset)
  ) {
    const form = new FormData();
    form.append('file', compressed.blob, file.name.replace(/\.[^.]+$/, '') + '.webp');
    form.append('upload_preset', uploadPreset);
    form.append('folder', 'hhca-website');

    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: 'POST', body: form }
    );
    const cloudCt = cloudRes.headers.get('content-type') || '';
    const cloudData = cloudCt.includes('application/json') ? await cloudRes.json() : null;
    if (!cloudRes.ok || !cloudData?.secure_url) {
      throw new Error(
        cloudData?.error?.message ||
          'Cloudinary upload failed. Check your Cloud Name and Unsigned Upload Preset in Site Settings.'
      );
    }
    return cloudData.secure_url as string;
  }

  // 2. Fallback to Express server /api/upload when running Node backend
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${options.idToken}`,
    },
    body: JSON.stringify({
      filename: file.name,
      mimeType: compressed.mimeType,
      dataBase64: compressed.dataBase64,
    }),
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Direct upload is unavailable on static hosting (GitHub Pages). Configure Cloudinary in Site Identity & Integrations, paste an HTTPS image URL, or pick from the Campus Library.'
    );
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to upload image.');
  }
  return data.url as string;
}
