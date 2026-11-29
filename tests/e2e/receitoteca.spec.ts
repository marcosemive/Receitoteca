
import { test, expect } from '@playwright/test';

test('chef consegue se cadastrar, entrar e publicar uma receita', async ({ page }) => {
  const email = `chef${Date.now()}@teste.com`;
  const senha = 'Senha@123';
  const titulo = 'Bolo de teste E2E';

  // Cadastro
  await page.goto('/cadastro.html');

  await page.locator('#nome').fill('Chef de Teste');
  await page.locator('#email').fill(email);
  await page.locator('#senha').fill(senha);
  await page.locator('#senha2').fill(senha);
  await page.locator('input[name="perfil"][value="chef"]').check();

  await page.getByRole('button', { name: 'Cadastrar' }).click();

  await expect(page).toHaveURL(/paginainicial\.html/);

  // Simula uma sessão encerrada para testar o login
  await page.evaluate(() => localStorage.clear());
  await page.goto('/login.html');

  await page.locator('input[name="tipo"][value="chef"]').check();
  await page.locator('#loginEmail').fill(email);
  await page.locator('#loginSenha').fill(senha);

  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page).toHaveURL(/paginainicial\.html/);

  // Acessa a área do chef
  await page.locator('#link-chef').click();
  await expect(page.locator('#chef-area')).toBeVisible();

  // Abre o formulário de criação
  await page.locator('#btnCriarReceita').click();
  await expect(page.locator('#chef-form-overlay')).toBeVisible();

  // Preenche a receita
  await page.locator('#form-titulo-overlay').fill(titulo);
  await page.locator('#form-time').fill('30');
  await page.locator('#form-servings').fill('4');
  await page.locator('#form-ingredients').fill('Farinha\nAçúcar');
  await page.locator('#form-steps').fill('Misturar os ingredientes\nLevar ao forno');

  // Seleciona uma etiqueta
  await page.locator('#form-tag-display').click();
  await page.locator('#etiquetas-dropdown input[value="Doce"]').check({ force: true });

  // Monitora erros
  page.on('console', msg => {
    console.log('CONSOLE:', msg.type(), msg.text());
  });

  page.on('pageerror', error => {
    console.log('ERRO JS:', error.message);
  });

  page.on('requestfailed', request => {
    console.log('REQUISIÇÃO FALHOU:', request.url(), request.failure()?.errorText);
  });

  // Salva a receita
  page.once('dialog', dialog => {
    console.log('ALERTA:', dialog.message());
    dialog.accept();
  });

  const botaoSalvar = page.locator('#btnSalvarReceita');

  await botaoSalvar.scrollIntoViewIfNeeded();
  await expect(botaoSalvar).toBeInViewport();

  const [response] = await Promise.all([
    page.waitForResponse(
      response =>
        response.request().method() === 'POST' &&
        response.url().includes('/api/receitas')
    ),
    botaoSalvar.click()
  ]);

  console.log('STATUS:', response.status());
  console.log('RESPOSTA:', await response.text());

  // Verifica se a receita apareceu
  await expect(
    page.locator('#chef-lista-receitas')
  ).toContainText(titulo, { timeout: 10000 });
});
