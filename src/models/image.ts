import { prisma } from '@/database/prisma.js';

// Um registro por usuário: se já existe, só atualiza o caminho
async function upsertByUsuario(usuario_id: number, path: string) {
  const anterior = await prisma.image.findUnique({ where: { usuario_id } });
  const imagem = await prisma.image.upsert({
    where: { usuario_id },
    update: { path },
    create: { usuario_id, path },
  });
  return { imagem, caminhoAnterior: anterior?.path };
}

async function readByUsuario(usuario_id: number) {
  return await prisma.image.findUnique({ where: { usuario_id } });
}

export default { upsertByUsuario, readByUsuario };
