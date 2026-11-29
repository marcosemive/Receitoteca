import { after, mock, test } from 'node:test';
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync } from 'node:fs';
import Database from 'better-sqlite3';

const directory = mkdtempSync(join(tmpdir(), 'receitoteca-seed-test-'));
const databasePath = join(directory, 'seed.db');
const previousEnvironment = {
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
};

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = `file:${databasePath}`;
process.env.JWT_SECRET = 'segredo-seed-test';

const database = new Database(databasePath);
const migrationsDirectory = resolve(import.meta.dirname, '../../prisma/migrations');
const migrationFolders = readdirSync(migrationsDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

for (const folder of migrationFolders) {
  const migrationPath = resolve(migrationsDirectory, folder, 'migration.sql');
  if (existsSync(migrationPath)) database.exec(readFileSync(migrationPath, 'utf8'));
}
database.close();

const { prisma } = await import('../../src/database/prisma.ts');
const Seed = (await import('../../src/database/seeders.ts')).default;

after(async () => {
  await prisma.$disconnect();
  rmSync(directory, { recursive: true, force: true });
  for (const [key, value] of Object.entries(previousEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('Seed.up aplica todos os dados de referência e load registra falha', async () => {
  await Seed.up();

  assert.equal(await prisma.etiqueta.count(), 15);
  assert.equal(await prisma.usuario.count({ where: { role: 'CHEF' } }), 4);
  assert.equal(await prisma.usuario.count({ where: { role: 'ENTUSIASTA' } }), 1);
  assert.equal(await prisma.receita.count(), 4);
  assert.equal(await prisma.receitaEtiqueta.count(), 4);

  const seedUp = mock.method(Seed, 'up', async () => {
    throw new Error('seed falhou');
  });
  const logError = mock.method(console, 'error', () => {});

  try {
    await import('../../src/database/load.ts');
    await new Promise<void>((resolvePromise) => setImmediate(resolvePromise));

    assert.equal(seedUp.mock.callCount(), 1);
    assert.match(String(logError.mock.calls[0]?.arguments[0]), /seed falhou/);
  } finally {
    seedUp.mock.restore();
    logError.mock.restore();
  }
});