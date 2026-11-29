import { mock } from 'node:test';
import SendMail from '../../src/services/SendMail.ts';

// Troca o envio de e-mail por um dublê: nada sai da máquina e dá para
// perguntar "foi chamado? com qual destinatário?". Não exige mudar o código da aplicação.
export function silenciarEmail() {
  return mock.method(SendMail, 'createNewUser', async (_to: string) => {});
}
