import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../public/js/modules/ui.js', () => ({
  abrirReceita: vi.fn(),
  fecharReceita: vi.fn(),
  initBusca: vi.fn(),
  renderizarCards: vi.fn(),
}));

vi.mock('../../public/js/modules/chef.js', () => ({
  abrirFormCriar: vi.fn(),
  abrirFormEditar: vi.fn(),
  initFormEtiquetas: vi.fn(),
  salvarReceita: vi.fn(),
}));

vi.mock('../../public/js/modules/navegacao.js', () => ({
  initNavegacao: vi.fn(),
}));

vi.mock('../../public/js/modules/utils.js', () => ({
  fecharForm: vi.fn(),
  initUploadFoto: vi.fn(),
}));

vi.mock('../../public/js/modules/avatar.js', () => ({
  initAvatar: vi.fn(),
}));

vi.mock('../../public/js/api.js', () => ({
  getReceitas: vi.fn(),
}));

function montarHome({ links = true, botoes = true } = {}) {
  document.body.innerHTML = `
    <section id="receitas"><div class="recipes-grid"></div></section>
    ${links ? '<a id="link-chef"></a><a id="link-favoritos"></a>' : ''}
    ${botoes ? '<button id="btnCriarReceita"></button><button id="btnEditarReceita"></button><button id="btnSalvarReceita"></button>' : ''}
  `;
}

async function importarMain({ tipo = 'chef', token = 'token-valido' } = {}) {
  vi.resetModules();
  localStorage.clear();
  if (token) localStorage.setItem('token', token);
  if (tipo) localStorage.setItem('tipo', tipo);

  let callback;
  const addEventListenerOriginal = document.addEventListener.bind(document);
  const addEventListenerSpy = vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'DOMContentLoaded') callback = listener;
    else addEventListenerOriginal(type, listener, options);
  });
  const location = { replace: vi.fn() };
  vi.stubGlobal('window', { location });

  await import('../../public/js/main.js');
  addEventListenerSpy.mockRestore();

  return { callback, location };
}

describe('inicialização de main.js', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
    localStorage.clear();
  });

  it('redireciona para login quando falta token', async () => {
    montarHome();
    const { callback, location } = await importarMain({ token: null });

    expect(location.replace).toHaveBeenCalledWith('login.html');
    expect(callback).toBeTypeOf('function');
  });

  it('inicializa a home de chef, renderiza receitas e conecta os controles', async () => {
    montarHome();
    const api = await import('../../public/js/api.js');
    const ui = await import('../../public/js/modules/ui.js');
    const chef = await import('../../public/js/modules/chef.js');
    const navegacao = await import('../../public/js/modules/navegacao.js');
    const utils = await import('../../public/js/modules/utils.js');
    const avatar = await import('../../public/js/modules/avatar.js');
    const receitas = [{ id: 1, title: 'Bolo' }];
    api.getReceitas.mockResolvedValue(receitas);

    const { callback, location } = await importarMain({ tipo: 'chef' });
    await callback();

    expect(location.replace).not.toHaveBeenCalled();
    expect(ui.renderizarCards).toHaveBeenCalledWith(receitas, document.querySelector('.recipes-grid'));
    expect(ui.initBusca).toHaveBeenCalledOnce();
    expect(navegacao.initNavegacao).toHaveBeenCalledOnce();
    expect(avatar.initAvatar).toHaveBeenCalledOnce();
    expect(utils.initUploadFoto).toHaveBeenCalledOnce();
    expect(chef.initFormEtiquetas).toHaveBeenCalledOnce();
    expect(document.querySelector('#link-chef').style.display).toBe('inline');
    expect(document.querySelector('#link-favoritos').style.display).toBe('none');

    document.querySelector('#btnCriarReceita').click();
    document.querySelector('#btnEditarReceita').click();
    document.querySelector('#btnSalvarReceita').click();
    expect(chef.abrirFormCriar).toHaveBeenCalledOnce();
    expect(chef.abrirFormEditar).toHaveBeenCalledOnce();
    expect(chef.salvarReceita).toHaveBeenCalledOnce();
  });

  it('configura o perfil comum e tolera links e botões ausentes', async () => {
    montarHome({ links: false, botoes: false });
    const api = await import('../../public/js/api.js');
    const ui = await import('../../public/js/modules/ui.js');
    api.getReceitas.mockResolvedValue([]);

    const { callback, location } = await importarMain({ tipo: 'usuario' });
    await callback();

    expect(location.replace).not.toHaveBeenCalled();
    expect(ui.renderizarCards).toHaveBeenCalledWith([], document.querySelector('.recipes-grid'));
  });

  it('chef sem links nem botões não gera falha na inicialização', async () => {
    montarHome({ links: false, botoes: false });
    const api = await import('../../public/js/api.js');
    api.getReceitas.mockResolvedValue([]);

    const { callback } = await importarMain({ tipo: 'chef' });
    await callback();

    expect(api.getReceitas).toHaveBeenCalledOnce();
  });

  it('usa ramo de perfil não-10 para exibir favoritos e suporta grid ausente', async () => {
    montarHome({ links: true, botoes: false });
    document.querySelector('#receitas .recipes-grid').remove();
    const api = await import('../../public/js/api.js');
    const ui = await import('../../public/js/modules/ui.js');
    api.getReceitas.mockResolvedValue([]);

    const { callback } = await importarMain({ tipo: 'entusiasta' });
    await callback();

    expect(ui.renderizarCards).toHaveBeenCalledWith([], null);
    expect(document.querySelector('#link-chef').style.display).toBe('none');
    expect(document.querySelector('#link-favoritos').style.display).toBe('inline');
  });
});