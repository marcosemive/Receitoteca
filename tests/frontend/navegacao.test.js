import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  mostrarChefArea,
  mostrarFavoritos,
  mostrarReceitasRecentes,
  restaurarLayoutNormal,
  initNavegacao,
} from '../../public/js/modules/navegacao.js';
import { carregarReceitasDoChef } from '../../public/js/modules/chef.js';
import { renderizarCards } from '../../public/js/modules/ui.js';
import { getFavoritos, getReceitas } from '../../public/js/api.js';

vi.mock('../../public/js/modules/chef.js', () => ({
  carregarReceitasDoChef: vi.fn(),
}));

vi.mock('../../public/js/modules/ui.js', () => ({
  renderizarCards: vi.fn(),
}));

vi.mock('../../public/js/api.js', () => ({
  getFavoritos: vi.fn(),
  getReceitas: vi.fn(),
}));

function montarPagina() {
  document.body.innerHTML = `
    <header><span id="nav-nome"></span><input class="search"></header>
    <a id="link-inicio" href="#"></a>
    <a id="link-receitas" href="#"></a>
    <a id="link-chef" href="#"></a>
    <a id="link-favoritos" href="#"></a>
    <button class="logout"></button>
    <section id="hero"></section>
    <section id="receitas"><div class="recipes-grid"></div></section>
    <section id="chef-area"></section>
    <section id="favoritos-area"><div id="favoritos-grid"></div></section>
  `;
}

describe('layout e seções', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    montarPagina();
  });

  it('restaura o layout inicial e recarrega receitas quando o grid existe', async () => {
    const receitas = [{ id: 1 }];
    getReceitas.mockResolvedValue(receitas);

    await restaurarLayoutNormal();

    expect(document.querySelector('#hero').style.display).toBe('block');
    expect(document.querySelector('#receitas').style.display).toBe('block');
    expect(document.querySelector('#chef-area').style.display).toBe('none');
    expect(document.querySelector('#favoritos-area').style.display).toBe('none');
    expect(document.querySelector('.search').style.display).toBe('block');
    expect(getReceitas).toHaveBeenCalledOnce();
    expect(renderizarCards).toHaveBeenCalledWith(receitas, document.querySelector('.recipes-grid'));
  });

  it('restaura o layout sem falhar quando os elementos ou grid estão ausentes', async () => {
    document.body.innerHTML = '<input class="search">';

    await restaurarLayoutNormal();

    expect(document.querySelector('.search').style.display).toBe('block');
    expect(getReceitas).not.toHaveBeenCalled();
  });

  it('mostra receitas recentes e atualiza o grid quando disponível', async () => {
    const receitas = [{ id: 2 }];
    getReceitas.mockResolvedValue(receitas);

    await mostrarReceitasRecentes();

    expect(document.querySelector('#hero').style.display).toBe('none');
    expect(document.querySelector('#receitas').style.display).toBe('block');
    expect(document.querySelector('#chef-area').style.display).toBe('none');
    expect(document.querySelector('#favoritos-area').style.display).toBe('none');
    expect(document.querySelector('.search').style.display).toBe('block');
    expect(renderizarCards).toHaveBeenCalledWith(receitas, document.querySelector('.recipes-grid'));
  });

  it('mostra receitas recentes sem tentar buscar dados sem grid', async () => {
    document.body.innerHTML = '<section id="hero"></section><section id="receitas"></section>';

    await mostrarReceitasRecentes();

    expect(document.querySelector('#hero').style.display).toBe('none');
    expect(getReceitas).not.toHaveBeenCalled();
  });

  it('tolera ausência dos elementos de layout ao navegar', async () => {
    document.body.innerHTML = '<input class="search">';

    await mostrarReceitasRecentes();
    mostrarChefArea();
    await mostrarFavoritos();

    expect(document.querySelector('.search').style.display).toBe('none');
    expect(getReceitas).not.toHaveBeenCalled();
    expect(getFavoritos).not.toHaveBeenCalled();
  });

  it('mostra favoritos mesmo quando as outras seções da página estão ausentes', async () => {
    document.body.innerHTML = '<section id="favoritos-area"><div id="favoritos-grid"></div></section>';
    getFavoritos.mockResolvedValue([]);

    await mostrarFavoritos();

    expect(document.querySelector('#favoritos-area').style.display).toBe('block');
    expect(document.querySelector('#favoritos-grid').textContent).toContain('Nenhuma receita favorita ainda.');
  });

  it('abre a área do chef, oculta busca e carrega receitas', () => {
    mostrarChefArea();

    expect(document.querySelector('#hero').style.display).toBe('none');
    expect(document.querySelector('#receitas').style.display).toBe('none');
    expect(document.querySelector('#favoritos-area').style.display).toBe('none');
    expect(document.querySelector('#chef-area').style.display).toBe('block');
    expect(document.querySelector('.search').style.display).toBe('none');
    expect(carregarReceitasDoChef).toHaveBeenCalledOnce();
  });

  it('não busca receitas do chef se a seção estiver ausente', () => {
    document.body.innerHTML = '<section id="hero"></section><input class="search">';

    mostrarChefArea();

    expect(carregarReceitasDoChef).not.toHaveBeenCalled();
    expect(document.querySelector('.search').style.display).toBe('none');
  });

  it('mostra favoritos vazios, favoritos existentes e mensagem de fallback em erro', async () => {
    getFavoritos.mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: 1 }]);

    await mostrarFavoritos();
    expect(document.querySelector('#favoritos-area').style.display).toBe('block');
    expect(document.querySelector('#hero').style.display).toBe('none');
    expect(document.querySelector('#receitas').style.display).toBe('none');
    expect(document.querySelector('#chef-area').style.display).toBe('none');
    expect(document.querySelector('.search').style.display).toBe('none');
    expect(document.querySelector('#favoritos-grid').textContent).toContain('Nenhuma receita favorita ainda.');

    await mostrarFavoritos();
    expect(renderizarCards).toHaveBeenCalledWith([{ id: 1 }], document.querySelector('#favoritos-grid'));

    getFavoritos.mockRejectedValueOnce(new Error('offline'));
    await mostrarFavoritos();
    expect(document.querySelector('#favoritos-grid').textContent).toContain('Nenhuma receita favorita ainda.');
  });

  it('não consulta favoritos quando a seção está ausente', async () => {
    document.body.innerHTML = '<section id="hero"></section><section id="receitas"></section><section id="chef-area"></section>';

    await mostrarFavoritos();

    expect(getFavoritos).not.toHaveBeenCalled();
  });
});

describe('initNavegacao', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    montarPagina();
  });

  it('preenche o nome e conecta os links de início, receitas, chef e favoritos', async () => {
    localStorage.setItem('nome', 'Chef Teste');
    getReceitas.mockResolvedValue([]);
    getFavoritos.mockResolvedValue([]);
    const receitasSection = document.querySelector('#receitas');
    receitasSection.scrollIntoView = vi.fn();
    const scrollTo = vi.fn();
    vi.stubGlobal('window', { scrollTo, location: { href: '' } });

    initNavegacao();
    expect(document.querySelector('#nav-nome').innerText).toBe('Chef Teste');

    const events = ['click'];
    const click = new MouseEvent(events[0], { bubbles: true, cancelable: true });
    document.querySelector('#link-receitas').dispatchEvent(click);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(click.defaultPrevented).toBe(true);
    expect(receitasSection.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

    const homeClick = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.querySelector('#link-inicio').dispatchEvent(homeClick);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(homeClick.defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    document.querySelector('#link-chef').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(document.querySelector('#chef-area').style.display).toBe('block');

    document.querySelector('#link-favoritos').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector('#favoritos-area').style.display).toBe('block');
  });

  it('não altera o nome nem falha quando não há elementos de navegação', () => {
    document.body.innerHTML = '';

    expect(() => initNavegacao()).not.toThrow();
  });

  it('mantém a sessão quando a confirmação de logout é recusada', () => {
    localStorage.setItem('token', 'token-preservado');
    vi.stubGlobal('confirm', vi.fn(() => false));
    initNavegacao();

    document.querySelector('.logout').click();

    expect(localStorage.getItem('token')).toBe('token-preservado');
  });

  it('limpa a sessão e redireciona quando o logout é confirmado', () => {
    localStorage.setItem('token', 'token-temporario');
    vi.stubGlobal('confirm', vi.fn(() => true));
    const location = { href: '' };
    vi.stubGlobal('window', { location, scrollTo: vi.fn() });
    initNavegacao();

    document.querySelector('.logout').click();

    expect(localStorage.length).toBe(0);
    expect(location.href).toBe('login.html');
  });
});