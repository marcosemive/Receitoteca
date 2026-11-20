import fs from 'node:fs/promises';
import ImageModel from '@/models/image.js';
import { HttpError } from '@/errors/index.js';

// Upload de imagem de receita (rota já existente)
export async function fazerUpload(file: Express.Multer.File) {
  if (!file) {
    throw new Error('Nenhuma imagem enviada');
  }
  return { img: `uploads/${file.filename}` };
}

// Imagem (avatar) do usuário autenticado
export async function salvarImagemUsuario(usuarioId: number, file?: Express.Multer.File) {
  if (!file) throw new HttpError('Nenhuma imagem enviada', 400);

  const caminho = `uploads/${file.filename}`;
  const { imagem, caminhoAnterior } = await ImageModel.upsertByUsuario(usuarioId, caminho);

  // apaga o arquivo antigo para não deixar lixo no disco
  if (caminhoAnterior) await fs.unlink(caminhoAnterior).catch(() => {});

  return { id: imagem.id, path: `/${imagem.path}` };
}

export async function obterImagemUsuario(usuarioId: number) {
  const imagem = await ImageModel.readByUsuario(usuarioId);
  return { path: imagem ? `/${imagem.path}` : null };
}
