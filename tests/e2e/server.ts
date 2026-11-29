import '../helpers/test-env.ts';
import app from '../../src/app.js';

app.listen(3000, () => {
  console.log('Servidor E2E iniciado na porta 3000');
});
