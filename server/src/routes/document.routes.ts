import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { env } from '../config/env';
import {
  deleteDocument,
  downloadDocument,
  listDocuments,
  renameDocument,
  uploadDocument,
} from '../controllers/document.controller';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../utils/errors';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExt = ext === '.pdf' || ext === '.docx';
    const allowedMime =
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (allowedExt || allowedMime) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'Only PDF and DOCX files are allowed', 'UNSUPPORTED_FILE_TYPE'));
    }
  },
});

router.use(requireAuth);
router.get('/', listDocuments);
router.post('/', upload.single('file'), uploadDocument);
router.get('/:id/download', downloadDocument);
router.patch('/:id', renameDocument);
router.delete('/:id', deleteDocument);

export default router;
