import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ApiError,
  atualizarReceita,
  cadastrarChef,
  cadastrarUsuario,
  criarReceita,
  deletarReceita,
  desfavoritarReceita,
  enviarImagemUsuario,
  favoritarReceita,
  getEtiquetas,
  getFavoritos,
  getImagemUsuario,
  getReceita,
  getReceitas,
  getReceitasDoChef,
  loginChef,
  loginUsuario,
  showToast,
  uploadImagem,
  applyApiFieldError,
} from '../../public/js/api.js';

const respostaErro = () => ({
  ok: false,
  status: 422,
  json: async () => ({ message: 'dados inválidos', issues: [] }),
});

describe('respostas HTTP de erro', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it.each([
    ['login de chef', () => loginChef('chef@test.dev', 'senha')],
    ['cadastro de chef', () => cadastrarChef('Chef', 'chef@test.dev', 'senha')],
    ['login de usuário', () => loginUsuario('user@test.dev', 'senha')],
    ['cadastro de usuário', () => cadastrarUsuario('User', 'user@test.dev', 'senha')],
    ['listagem de receitas', () => getReceitas()],
    ['consulta de receita', () => getReceita(1)],
    ['criação de receita', () => criarReceita({ title: 'Bolo' })],
    ['atualização de receita', () => atualizarReceita(1, { title: 'Bolo' })],
    ['remoção de receita', () => deletarReceita(1)],
    ['receitas do chef', () => getReceitasDoChef()],
    ['listagem de favoritos', () => getFavoritos()],
    ['criação de favorito', () => favoritarReceita(1)],
    ['remoção de favorito', () => desfavoritarReceita(1)],
    ['upload de imagem', () => uploadImagem(new File(['x'], 'foto.png'))],
    ['consulta de imagem de usuário', () => getImagemUsuario()],
    ['envio de imagem de usuário', () => enviarImagemUsuario(new File(['x'], 'avatar.png'))],
    ['listagem de etiquetas', () => getEtiquetas()],
  ])('%s rejeita com ApiError quando a resposta não é OK', async (_nome, executar) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaErro()));

    await expect(executar()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'dados inválidos',
      status: 422,
      issues: [],
    });
  });
});

describe('ApiError e aplicação de erros de campo', () => {
  it('normaliza issues que não são uma lista', () => {
    const error = new ApiError('falha', 'inválido', 400);

    expect(error.name).toBe('ApiError');
    expect(error.issues).toEqual([]);
    expect(error.status).toBe(400);
  });

  it('aceita path textual, ignora issue desconhecida e aplica fallback de status', () => {
    const title = { input: { dataset: {} }, message: { textContent: '' } };
    const fields = { title };
    const textualPathError = new ApiError('dados inválidos', [
      { path: 'desconhecido.campo', message: 'ignorado' },
      { path: 'title.value', message: 'título inválido' },
    ]);

    expect(applyApiFieldError(textualPathError, fields)).toBe(true);
    expect(title.input.dataset.apiError).toBe('true');
    expect(title.message.textContent).toBe('título inválido');

    const fallbackField = { input: {}, message: { textContent: '' } };
    expect(applyApiFieldError(new ApiError('conflito', undefined, 409), { title: fallbackField }, { 409: 'title' })).toBe(true);
    expect(fallbackField.message.textContent).toBe('conflito');

    const mappedField = { input: { dataset: {} }, message: { textContent: '' } };
    expect(applyApiFieldError(new ApiError('conflito', undefined, 409), { title: mappedField }, { 409: 'title' })).toBe(true);
    expect(mappedField.input.dataset.apiError).toBe('true');
    expect(applyApiFieldError(new ApiError('sem mapeamento', undefined, 500), {}, {})).toBe(false);
  });

  it('tolera controles sem setCustomValidity ou dataset ao aplicar issue', () => {
    const field = { input: {}, message: { textContent: '' } };

    expect(applyApiFieldError(new ApiError('invalido', [
      { path: ['email'], message: 'e-mail inválido' },
    ]), { email: field })).toBe(true);
    expect(field.message.textContent).toBe('e-mail inválido');

    expect(applyApiFieldError(new ApiError('sem path', [
      { message: 'sem campo' },
    ]), { email: field })).toBe(false);

    expect(applyApiFieldError({ issues: null, status: 500, message: 'erro sem issues' }, {})).toBe(false);
  });
});

describe('showToast', () => {
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('reutiliza toast existente, alterna estado de avatar e usa mensagem padrão', () => {
    vi.useFakeTimers();
    showToast('erro inicial');
    const toast = document.querySelector('#api-toast');
    const timerAnterior = toast.hideTimeout;

    showToast('', { avatar: true });

    expect(document.querySelectorAll('#api-toast')).toHaveLength(1);
    expect(toast.textContent).toBe('Ocorreu um erro. Tente novamente.');
    expect(toast.classList.contains('api-toast--avatar')).toBe(true);
    expect(toast.classList.contains('api-toast--visible')).toBe(true);
    expect(toast.hideTimeout).not.toBe(timerAnterior);

    showToast('erro comum');
    expect(toast.textContent).toBe('erro comum');
    expect(toast.classList.contains('api-toast--avatar')).toBe(false);

    vi.advanceTimersByTime(4000);
    expect(toast.classList.contains('api-toast--visible')).toBe(false);
  });
});