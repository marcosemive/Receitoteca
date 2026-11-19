import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { HttpError } from '@/errors/index.js';

export const UPLOAD_DIR = 'uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true }); // garante a pasta mesmo num clone novo

// Lista permitida: MIME -> extensão (a extensão vem do MIME, nunca do nome enviado pelo cliente)
const EXTENSOES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, crypto.randomUUID() + EXTENSOES[file.mimetype]),
});

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    if (Object.hasOwn(EXTENSOES, file.mimetype)) {
      cb(null, true);
    } else {
      // recusado ANTES do storage: nada é gravado em disco
      cb(new HttpError('Tipo de arquivo não permitido. Envie JPEG, PNG ou GIF.', 400));
    }
  },
});
