import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, isAuthorizedResponder, requireAuth } from './_lib/auth.js';
import { isCloudinaryConfigured, uploadImageToCloudinary, validateDataUrlImage } from './_lib/cloudinary.js';

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const folderRaw = String(req.body?.folder || 'public-reports');
  const folder: 'public-reports' | 'restricted-recovery' =
    folderRaw === 'restricted-recovery' ? 'restricted-recovery' : 'public-reports';

  if (folder === 'restricted-recovery') {
    const ctx = await authenticateRequest(req);
    if (!requireAuth(ctx, res)) return;
    if (!isAuthorizedResponder(ctx)) {
      return res.status(403).json({ error: 'Verified responder or administrator role required for restricted uploads' });
    }
  }

  const rawList: unknown[] = Array.isArray(req.body?.images)
    ? req.body.images
    : req.body?.image
    ? [req.body.image]
    : [];

  if (!rawList.length) {
    return res.status(400).json({ error: 'No image payload provided' });
  }
  if (rawList.length > 6) {
    return res.status(400).json({ error: 'Maximum 6 images can be uploaded per request' });
  }

  // Always validate image type & byte limit even before checking Cloudinary config
  try {
    for (const item of rawList) {
      validateDataUrlImage(item);
    }
  } catch (err: any) {
    const msg = String(err?.message || 'Invalid image');
    if (msg.startsWith('IMAGE_TOO_LARGE')) {
      return res.status(413).json({ error: msg.replace('IMAGE_TOO_LARGE: ', '') });
    }
    return res.status(400).json({ error: msg.replace(/^[A-Z_]+:\s*/, '') });
  }

  if (!isCloudinaryConfigured()) {
    return res.status(503).json({
      error: 'Cloudinary environment variables are not configured on the server',
      configured: false
    });
  }

  try {
    const uploaded = await Promise.all(
      rawList.map((img) => uploadImageToCloudinary(String(img), folder))
    );
    return res.status(200).json({
      configured: true,
      count: uploaded.length,
      urls: uploaded.map((u) => u.url),
      publicIds: uploaded.map((u) => u.publicId)
    });
  } catch (err: any) {
    console.error('Cloudinary upload error:', err);
    return res.status(500).json({ error: 'Failed to upload image(s) to Cloudinary' });
  }
}
