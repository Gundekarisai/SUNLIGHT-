import { v2 as cloudinary } from 'cloudinary';

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || '';
const API_KEY = process.env.CLOUDINARY_API_KEY || '';
const API_SECRET = process.env.CLOUDINARY_API_SECRET || '';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

let configured = false;

export function isCloudinaryConfigured(): boolean {
  return Boolean(CLOUD_NAME && API_KEY && API_SECRET);
}

function ensureCloudinary() {
  if (!configured && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: CLOUD_NAME,
      api_key: API_KEY,
      api_secret: API_SECRET,
      secure: true
    });
    configured = true;
  }
}

export interface ValidatedImageInput {
  dataUrl: string;
  mimeType: string;
  byteLength: number;
}

export function validateDataUrlImage(dataUrl: unknown): ValidatedImageInput {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new Error('INVALID_IMAGE_FORMAT: Expected base64 data URL image');
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    throw new Error('INVALID_IMAGE_FORMAT: Malformed image data URL');
  }

  const mimeType = match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('UNSUPPORTED_IMAGE_TYPE: Only JPEG, PNG, and WebP images are allowed');
  }

  const base64Body = match[2].replace(/\s+/g, '');
  const padding = base64Body.endsWith('==') ? 2 : base64Body.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((base64Body.length * 3) / 4) - padding;

  if (byteLength <= 0) {
    throw new Error('EMPTY_IMAGE: Image payload is empty');
  }
  if (byteLength > MAX_FILE_BYTES) {
    throw new Error('IMAGE_TOO_LARGE: Image exceeds maximum allowed size of 5 MB');
  }

  return { dataUrl: `data:${mimeType};base64,${base64Body}`, mimeType, byteLength };
}

export async function uploadImageToCloudinary(
  dataUrl: string,
  folder: 'public-reports' | 'restricted-recovery'
): Promise<{ url: string; publicId: string; isRestricted: boolean }> {
  if (!isCloudinaryConfigured()) {
    throw new Error('CLOUDINARY_NOT_CONFIGURED');
  }
  ensureCloudinary();

  const validated = validateDataUrlImage(dataUrl);
  const isRestricted = folder === 'restricted-recovery';
  const cloudinaryFolder = isRestricted ? 'resqnet/restricted-recovery' : 'resqnet/public-reports';

  const result = await cloudinary.uploader.upload(validated.dataUrl, {
    folder: cloudinaryFolder,
    resource_type: 'image',
    type: isRestricted ? 'authenticated' : 'upload',
    overwrite: false,
    unique_filename: true
  });

  return {
    url: isRestricted ? `restricted-recovery/${result.public_id}` : result.secure_url,
    publicId: result.public_id,
    isRestricted
  };
}
