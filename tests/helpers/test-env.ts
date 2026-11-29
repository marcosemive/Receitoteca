// IMPORTAR ESTE ARQUIVO SEMPRE EM PRIMEIRO nos testes de rota.
// O Prisma lê DATABASE_URL assim que o app é importado, então o ambiente
// de teste precisa estar pronto antes de qualquer import de src/.
import { resolve } from 'node:path';

export const TEST_DB_PATH = resolve(
  import.meta.dirname,
  '../../prisma/test.db'
);

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo-teste';
process.env.DATABASE_URL = `file:${TEST_DB_PATH}`;

// Cinto de segurança: mesmo que o .env tenha SMTP real, aqui ele fica vazio
process.env.EMAIL_HOST = '';





