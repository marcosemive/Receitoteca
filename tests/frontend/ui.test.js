import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  fecharReceita,
  initBusca,
  abrirReceita,
  renderizarCards,
} from '../../public/js/modules/ui.js';
import {
  desfavoritarReceita,
  favoritarReceita,
  getFavoritos,
  getReceita,
} from '../../public/js/api.js';

vi.mock('../../public/js/api.js', () => ({
  desfavoritarReceita: vi.fn(),
  favoritarReceita: vi.fn(),
  getFavoritos: vi.fn(),
  getReceita: vi.fn(),
}));

function montarModal({ incluirTags = true, incluirFavorito = true } = {}) {
  document.body.innerHTML = `
    <section id="receitas"><div class="recipes-grid"></div></section>
    <div id="overlay">
      <img id="modal-img">
      <h2 id="modal-title"></h2>
      <span id="modal-time"></span>
      <span id="modal-servings"></span>
      <span id="modal-author"></span>
      ${incluirTags ? '<div id="modal-tags"></div>' : ''}
      ${incluirFavorito ? '<button id="modal-fav"></button>' : ''}
      <ul id="modal-ingredients"></ul>
      <ol id="modal-steps"></ol>
    </div>
    <section id="favoritos-area" style="display: none">
      <div id="favoritos-grid"></div>
    </section>
  `;
}

const receita = {
  id: 7,
  img: '/uploads/bolo.png',
  title: 'Bolo de Cenoura',
  time: 45,
  servings: 8,
  usuario_nome: 'Chef Ana',
  etiquetas: [{ nome: 'Sem Glúten' }],
  ingredients: ['Farinha', 'Cenoura'],
  steps: ['Misturar', 'Assar'],
};

describe('renderizarCards', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('não falha quando não encontra um container', () => {
    expect(() => renderizarCards([])).not.toThrow();
  });

  it('mostra o estado vazio no container padrão ou no container recebido', () => {
    document.body.innerHTML = '<section id="receitas"><div class="recipes-grid"></div></section><div id="custom"></div>';

    renderizarCards([]);
    expect(document.querySelector('#receitas .recipes-grid').textContent).toContain('Nenhuma receita encontrada.');

    renderizarCards([], document.querySelector('#custom'));
    expect(document.querySelector('#custom').textContent).toContain('Nenhuma receita encontrada.');
  });

  it('renderiza receita, etiquetas normalizadas e valores de fallback', () => {
    const grid = document.createElement('div');

    renderizarCards([{
      ...receita,
      etiquetas: [{ nome: 'Sem Glúten' }, { nome: 'Poucas Calorias' }],
      ingredients: [],
      usuario_nome: '',
    }], grid);

    const card = grid.querySelector('.recipe-card');
    expect(card.getAttribute('onclick')).toBe('abrirReceita(7)');
    expect(card.querySelector('img').getAttribute('src')).toBe(receita.img);
    expect(card.querySelector('h3').textContent).toBe(receita.title);
    expect(card.querySelector('.description').textContent).toBe('Receita deliciosa...');
    expect(card.querySelector('.chef').textContent).toBe('Chef: Chef');
    expect(card.querySelector('.tag.sem-gluten')).not.toBeNull();
    expect(card.querySelector('.tag.poucas-calorias')).not.toBeNull();
  });

  it('renderiza valores padrão quando etiquetas e campos opcionais não existem', () => {
    const grid = document.createElement('div');
    const { etiquetas, usuario_nome, ...receitaSemOpcionais } = receita;

    renderizarCards([{ ...receitaSemOpcionais, ingredients: ['Ovo'] }], grid);

    expect(grid.querySelector('.tags-container').innerHTML).toBe('');
    expect(grid.querySelector('.description').textContent).toBe('Ovo...');
    expect(grid.querySelector('.chef').textContent).toBe('Chef: Chef');
  });
});

describe('busca e modal de receita', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    montarModal();
  });

  it('não instala busca se o campo não existir', () => {
    expect(() => initBusca()).not.toThrow();
  });

  it('filtra cards pelo título ignorando maiúsculas e minúsculas', () => {
    document.querySelector('#receitas .recipes-grid').innerHTML = `
      <article class="recipe-card"><h3>Bolo de Cenoura</h3></article>
      <article class="recipe-card"><h3>Sopa</h3></article>
    `;
    document.querySelectorAll('.recipe-card h3').forEach((title) => {
      Object.defineProperty(title, 'innerText', { configurable: true, get: () => title.textContent });
    });
    document.body.insertAdjacentHTML('beforeend', '<input class="search">');
    initBusca();

    const search = document.querySelector('.search');
    search.value = 'BOLO';
    search.dispatchEvent(new Event('input'));

    const cards = document.querySelectorAll('.recipe-card');
    expect(cards[0].style.display).toBe('block');
    expect(cards[1].style.display).toBe('none');
  });

  it('não preenche o modal quando a API não encontra a receita', async () => {
    getReceita.mockResolvedValue(null);

    await abrirReceita(999);

    expect(document.querySelector('#overlay').classList.contains('active')).toBe(false);
  });

  it('preenche o modal para chef e oculta o botão de favorito', async () => {
    getReceita.mockResolvedValue(receita);
    localStorage.setItem('tipo', 'chef');
    localStorage.setItem('token', 'token-chef');

    await abrirReceita(receita.id);

    expect(document.querySelector('#modal-img').getAttribute('src')).toBe(receita.img);
    expect(document.querySelector('#modal-title').innerText).toBe(receita.title);
    expect(document.querySelector('#modal-time').innerText).toBe('⏱ 45 min');
    expect(document.querySelector('#modal-servings').innerText).toBe('👥 8 porções');
    expect(document.querySelector('#modal-author').innerText).toBe('👨‍🍳 Chef Ana');
    expect(document.querySelector('#modal-tags .tag.sem-gluten')).not.toBeNull();
    expect(document.querySelectorAll('#modal-ingredients li')).toHaveLength(2);
    expect(document.querySelectorAll('#modal-steps li')).toHaveLength(2);
    expect(document.querySelector('#modal-fav').style.display).toBe('none');
    expect(document.querySelector('#overlay').classList.contains('active')).toBe(true);
    expect(getFavoritos).not.toHaveBeenCalled();
  });

  it('renderiza lista vazia de etiquetas quando a receita não tem etiquetas', async () => {
    getReceita.mockResolvedValue({ ...receita, etiquetas: undefined });

    await abrirReceita(receita.id);

    expect(document.querySelector('#modal-tags').innerHTML).toBe('');
    expect(document.querySelector('#overlay').classList.contains('active')).toBe(true);
  });

  it('oculta o botão para usuário sem token', async () => {
    getReceita.mockResolvedValue(receita);
    localStorage.setItem('tipo', 'usuario');

    await abrirReceita(receita.id);

    expect(document.querySelector('#modal-fav').style.display).toBe('none');
    expect(getFavoritos).not.toHaveBeenCalled();
  });

  it('mostra favorito ativo para usuário e trata falha ao consultar favoritos', async () => {
    getReceita.mockResolvedValue({ ...receita, usuario_nome: undefined });
    getFavoritos.mockResolvedValue([{ id: receita.id }]);
    localStorage.setItem('tipo', 'usuario');
    localStorage.setItem('token', 'token-usuario');

    await abrirReceita(receita.id);

    const button = document.querySelector('#modal-fav');
    expect(button.style.display).toBe('inline');
    expect(button.dataset.id).toBe(String(receita.id));
    expect(button.dataset.favoritado).toBe('true');
    expect(button.innerText).toBe('❤️');
    expect(document.querySelector('#modal-author').innerText).toBe('👨‍🍳 ');

    getFavoritos.mockRejectedValueOnce(new Error('offline'));
    await abrirReceita(receita.id);
    expect(button.dataset.favoritado).toBe('false');
    expect(button.innerText).toBe('🤍');

    getFavoritos.mockResolvedValueOnce([]);
    await abrirReceita(receita.id);
    expect(button.dataset.favoritado).toBe('false');
    expect(button.innerText).toBe('🤍');
  });

  it('oculta o favorito sem sessão de usuário e tolera elementos opcionais ausentes', async () => {
    montarModal({ incluirTags: false, incluirFavorito: false });
    getReceita.mockResolvedValue({ ...receita, etiquetas: undefined });

    await abrirReceita(receita.id);

    expect(document.querySelector('#overlay').classList.contains('active')).toBe(true);
    expect(getFavoritos).not.toHaveBeenCalled();
  });

  it('fecha o modal de receita', () => {
    document.querySelector('#overlay').classList.add('active');

    fecharReceita();

    expect(document.querySelector('#overlay').classList.contains('active')).toBe(false);
  });
});

describe('interação com o botão de favoritos', () => {
  it('favorita e desfavorita receita, atualiza o grid e exibe falhas', async () => {
    montarModal();
    document.querySelector('#favoritos-area').style.display = 'block';
    document.dispatchEvent(new Event('DOMContentLoaded'));

    const button = document.querySelector('#modal-fav');
    button.dataset.id = String(receita.id);
    button.dataset.favoritado = 'false';
    favoritarReceita.mockResolvedValue({});
    getFavoritos.mockResolvedValueOnce([receita]).mockResolvedValueOnce([]);

    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(favoritarReceita).toHaveBeenCalledWith(receita.id);
    expect(button.dataset.favoritado).toBe('true');
    expect(button.innerText).toBe('❤️');
    expect(document.querySelector('#favoritos-grid .recipe-card')).not.toBeNull();

    desfavoritarReceita.mockResolvedValue(undefined);
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(desfavoritarReceita).toHaveBeenCalledWith(receita.id);
    expect(button.dataset.favoritado).toBe('false');
    expect(document.querySelector('#favoritos-grid').textContent).toContain('Nenhuma receita favorita ainda.');

    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    favoritarReceita.mockRejectedValueOnce(new Error('falha ao favoritar'));
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(alertMock).toHaveBeenCalledWith('falha ao favoritar');

    favoritarReceita.mockResolvedValueOnce({});
    getFavoritos.mockRejectedValueOnce(new Error('falha ao atualizar'));
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(alertMock).toHaveBeenCalledTimes(1);
    expect(document.querySelector('#favoritos-grid').textContent).toContain('Nenhuma receita favorita ainda.');
  });

  it('não busca novamente favoritos quando a área está oculta ou incompleta', async () => {
    montarModal();
    document.dispatchEvent(new Event('DOMContentLoaded'));
    const button = document.querySelector('#modal-fav');
    button.dataset.id = String(receita.id);
    button.dataset.favoritado = 'false';
    favoritarReceita.mockResolvedValue({});

    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getFavoritos).not.toHaveBeenCalled();
  });

  it('não instala interação quando o botão de favorito não existe', () => {
    montarModal({ incluirFavorito: false });

    expect(() => document.dispatchEvent(new Event('DOMContentLoaded'))).not.toThrow();
    expect(favoritarReceita).not.toHaveBeenCalled();
    expect(desfavoritarReceita).not.toHaveBeenCalled();
  });
});