// Recria do zero o banco de teste (prisma/test.db) antes da suíte de rotas.
// Rodar a suíte N vezes sempre começa de um banco limpo e nunca toca no dev.db.
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { TEST_DB_PATH } from '../helpers/test-env.ts';

export const ETIQUETAS_DE_TESTE = ['Doce', 'Salgada', 'Vegana'];

for (const sufixo of ['', '-wal', '-shm', '-journal']) {
  rmSync(TEST_DB_PATH + sufixo, { force: true });
}

const db = new Database(TEST_DB_PATH);

// Aplica as mesmas migrations do projeto, na ordem
const pastaMigrations = resolve(import.meta.dirname, '../../prisma/migrations');
const pastas = readdirSync(pastaMigrations, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

for (const pasta of pastas) {
  const sql = resolve(pastaMigrations, pasta, 'migration.sql');
  if (existsSync(sql)) db.exec(readFileSync(sql, 'utf-8'));
}

// Dados de referência: a API exige que as etiquetas já existam
const inserir = db.prepare('INSERT INTO Etiqueta (nome) VALUES (?)');
for (const nome of ETIQUETAS_DE_TESTE) inserir.run(nome);

db.close();

console.log(`Banco de teste pronto em ${TEST_DB_PATH}`);
