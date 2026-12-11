import crypto from 'crypto';
import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const BOOTSTRAPPED_ADMIN_EMAIL = 'iambrowil@gmail.com';
const ALLOWED_ADMIN_EMAILS = new Set([
  BOOTSTRAPPED_ADMIN_EMAIL,
  ...(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
]);

const uploadsDir = path.resolve(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const MIME_TO_EXT: Record<string, string> = {
  'image/webp': '.webp',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

function hasValidImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  const HOST = '0.0.0.0';

  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/upload', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!token) {
        return res.status(401).json({ error: 'Authentication required.' });
      }

      const decoded = await adminAuth.verifyIdToken(token);
      const email = (decoded.email || '').toLowerCase();
      if (!decoded.email_verified || !ALLOWED_ADMIN_EMAILS.has(email)) {
        return res.status(403).json({ error: 'Administrator privileges required.' });
      }

      const { mimeType, dataBase64 } = req.body ?? {};
      if (typeof mimeType !== 'string' || typeof dataBase64 !== 'string') {
        return res.status(400).json({ error: 'Invalid upload payload.' });
      }

      const ext = MIME_TO_EXT[mimeType];
      if (!ext) {
        return res.status(400).json({ error: 'Only WebP, JPEG, and PNG images are supported.' });
      }

      const cleanBase64 = dataBase64.replace(/^data:image\/[a-z+]+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        return res.status(400).json({ error: 'Image must be under 4 MB.' });
      }

      if (!hasValidImageMagicBytes(buffer, mimeType)) {
        return res.status(400).json({ error: 'File contents do not match declared image type.' });
      }

      const filename = `hhca_${Date.now()}_${crypto.randomUUID().slice(0, 8)}${ext}`;
      const targetPath = path.resolve(uploadsDir, filename);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        return res.status(400).json({ error: 'Invalid file path.' });
      }

      await fs.promises.writeFile(targetPath, buffer);
      return res.json({ url: `/uploads/${filename}` });
    } catch (err) {
      console.error('Upload error:', err);
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`HHCA server listening on http://${HOST}:${PORT}`);
  });
}

startServer();
