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
  maxWidth = 1400,
  quality = 0.84
): Promise<{ mimeType: string; dataBase64: string }> {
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
        const webpData = canvas.toDataURL('image/webp', quality);
        if (webpData.startsWith('data:image/webp')) {
          resolve({ mimeType: 'image/webp', dataBase64: webpData });
        } else {
          const jpegData = canvas.toDataURL('image/jpeg', quality);
          resolve({ mimeType: 'image/jpeg', dataBase64: jpegData });
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File, idToken: string): Promise<string> {
  const compressed = await compressImageToWebP(file);
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      filename: file.name,
      mimeType: compressed.mimeType,
      dataBase64: compressed.dataBase64,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to upload image.');
  }
  return data.url as string;
}
