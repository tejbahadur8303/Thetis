import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env, integrationStatus } from '../config/env';
import { AppError } from '../utils/errors';

if (integrationStatus.cloudinary) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface StoredFileResult {
  storageProvider: 'local' | 'cloudinary';
  storageKey: string;
  fileUrl: string;
}

function getLocalUploadRoot(): string {
  return path.resolve(process.cwd(), env.UPLOAD_DIR);
}

export async function saveDocumentFile(
  buffer: Buffer,
  userId: string,
  originalName: string,
  fileType: 'PDF' | 'DOCX'
): Promise<StoredFileResult> {
  const randomId = crypto.randomBytes(16).toString('hex');
  const ext = fileType === 'PDF' ? 'pdf' : 'docx';

  if (integrationStatus.cloudinary) {
    const publicId = `thetis/${userId}/${randomId}`;
    const result = await new Promise<{ public_id: string; secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          public_id: publicId,
          resource_type: 'raw',
          type: 'authenticated',
          format: ext,
        },
        (error, res) => {
          if (error || !res) return reject(error || new Error('Cloudinary upload failed'));
          resolve({ public_id: res.public_id, secure_url: res.secure_url });
        }
      );
      stream.end(buffer);
    });

    return {
      storageProvider: 'cloudinary',
      storageKey: result.public_id,
      fileUrl: result.secure_url,
    };
  }

  const userDir = path.join(getLocalUploadRoot(), userId);
  await fs.mkdir(userDir, { recursive: true });
  const safeBase = path.basename(originalName, path.extname(originalName)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  const fileName = `${randomId}-${safeBase}.${ext}`;
  const storageKey = path.join(userId, fileName);
  const fullPath = path.join(getLocalUploadRoot(), storageKey);
  await fs.writeFile(fullPath, buffer);

  return {
    storageProvider: 'local',
    storageKey,
    fileUrl: '',
  };
}

export async function readLocalDocumentBuffer(storageKey: string): Promise<Buffer> {
  const root = getLocalUploadRoot();
  const resolved = path.resolve(root, storageKey);
  if (!resolved.startsWith(root + path.sep)) {
    throw new AppError(403, 'Invalid document storage path', 'FORBIDDEN');
  }
  return fs.readFile(resolved);
}

export function getCloudinaryDownloadUrl(storageKey: string): string {
  return cloudinary.utils.private_download_url(storageKey, '', {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
}

export async function deleteStoredDocument(provider: 'local' | 'cloudinary', storageKey: string): Promise<void> {
  if (provider === 'cloudinary' && integrationStatus.cloudinary) {
    await cloudinary.uploader.destroy(storageKey, { resource_type: 'raw', type: 'authenticated' });
    return;
  }
  const root = getLocalUploadRoot();
  const resolved = path.resolve(root, storageKey);
  if (!resolved.startsWith(root + path.sep)) return;
  try {
    await fs.unlink(resolved);
  } catch {
    // Ignore missing file on cleanup
  }
}
