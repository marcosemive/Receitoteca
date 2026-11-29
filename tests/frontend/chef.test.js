import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  abrirFormCriar,
  abrirFormEditar,
  carregarReceitasDoChef,
  editarReceita,
  initFormEtiquetas,
  salvarReceita,
} from '../../public/js/modules/chef.js';
import {
  atualizarReceita,
  applyApiFieldError,
  criarReceita,
  deletarReceita,
  getReceita,
  getReceitas,
  getReceitasDoChef,
  showToast,
  uploadImagem,
} from '../../public/js/api.js';
import {
  fecharForm,
  getEtiquetasSelecionadas,
  initEtiquetasDropdown,
  setEtiquetasSelecionadas,
} from '../../public/js/modules/utils.js';
import { renderizarCards } from '../../public/js/modules/ui.js';

vi.mock('../../public/js/api.js', () => ({
  atualizarReceita: vi.fn(),
  applyApiFieldError: vi.fn(),
  criarReceita: vi.fn(),
  deletarReceita: vi.fn(),
  getReceita: vi.fn(),
  getReceitas: vi.fn(),
  getReceitasDoChef: vi.fn(),
  showToast: vi.fn(),
  uploadImagem: vi.fn(),
}));

vi.mock('../../public/js/modules/utils.js', () => ({
  atualizarDisplayEtiquetas: vi.fn(),
  fecharForm: vi.fn(),
  getEtiquetasSelecionadas: vi.fn(),
  initEtiquetasDropdown: vi.fn(),
  setEtiquetasSelecionadas: vi.fn(),
}));

vi.mock('../../public/js/modules/ui.js', () => ({
  renderizarCards: vi.fn(),
}));

function montarForm() {
  document.body.innerHTML = `
    <div id="chef-form-overlay" style="display: flex"></div>
    <div id="form-titulo-overlay" contenteditable="true"></div>
    <input id="input-foto" type="file">
    <img id="form-img-preview" src="/images/placeholder.png">
    <input id="form-time" type="number" min="1" step="1" required>
    <input id="form-servings" type="number" min="1" step="1" required>
    <textarea id="form-ingredients"></textarea>
    <textarea id="form-steps"></textarea>
    <div id="etiquetas-wrapper"></div>
    <p id="erro-receita-title"></p>
    <p id="erro-receita-img"></p>
    <p id="erro-receita-time"></p>
    <p id="erro-receita-servings"></p>
    <p id="erro-receita-ingredients"></p>
    <p id="erro-receita-steps"></p>
    <p id="erro-receita-etiquetas"></p>
    <strong id="form-chef-nome"></strong>
    <button id="btnSalvarReceita">Salvar Receita</button>
    <section id="receitas"><div class="recipes-grid"></div></section>
    <div id="chef-lista-receitas"></div>
  `;

  document.querySelector('#form-titulo-overlay').innerText = 'Bolo de teste';
  document.querySelector('#form-time').value = '30';
  document.querySelector('#form-servings').value = '4';
  document.querySelector('#form-ingredients').value = 'Farinha\nAçúcar';
  document.querySelector('#form-steps').value = 'Misturar\nAssar';
}

function eventoSubmit() {
  return { preventDefault: vi.fn() };
}

async function aguardarEvento() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('carregarReceitasDoChef', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    montarForm();
    getReceitasDoChef.mockResolvedValue([]);
  });

  it('renderiza estado vazio quando o chef não tem receitas', async () => {
    await carregarReceitasDoChef();

    expect(document.querySelector('#chef-lista-receitas').textContent).toContain('Nenhuma receita cadastrada ainda.');
  });

  it('renderiza receitas e encaminha ações de edição e exclusão', async () => {
    getReceitasDoChef.mockResolvedValue([{ id: 8, title: 'Torta' }]);
    getReceita.mockResolvedValue(null);
    await carregarReceitasDoChef();

    const item = document.querySelector('.chef-item');
    expect(item.textContent).toContain('Torta');
    item.querySelector('.btn-editar').click();
    await aguardarEvento();
    expect(getReceita).toHaveBeenCalledWith(8);

    item.click();
    await aguardarEvento();
    expect(getReceita).toHaveBeenCalledTimes(2);

    const confirmMock = vi.fn(() => false);
    vi.stubGlobal('confirm', confirmMock);
    item.querySelector('.btn-deletar').click();
    await aguardarEvento();
    expect(confirmMock).toHaveBeenCalledWith('Tem certeza que deseja deletar esta receita?');
    expect(deletarReceita).not.toHaveBeenCalled();
  });

  it('exibe falha da API na lista', async () => {
    getReceitasDoChef.mockRejectedValue(new Error('falha ao carregar'));

    await carregarReceitasDoChef();

    expect(document.querySelector('#chef-lista-receitas').textContent).toContain('falha ao carregar');
  });
});

describe('abertura e edição de formulário', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    montarForm();
  });

  it('limpa o formulário e abre a criação com valores padrão', () => {
    document.querySelector('#form-time').value = '99';
    document.querySelector('#form-ingredients').value = 'antigos';
    localStorage.setItem('nome', 'Chef Local');

    abrirFormCriar();

    expect(document.querySelector('#chef-form-overlay').style.display).toBe('flex');
    expect(document.querySelector('#form-titulo-overlay').innerText).toBe('Nome da Receita');
    expect(document.querySelector('#form-time').value).toBe('');
    expect(document.querySelector('#form-servings').value).toBe('4');
    expect(document.querySelector('#form-ingredients').value).toBe('');
    expect(document.querySelector('#form-steps').value).toBe('');
    expect(document.querySelector('#form-chef-nome').innerText).toBe('Chef Local');
    expect(setEtiquetasSelecionadas).toHaveBeenCalledWith([]);
    expect(document.querySelector('#btnSalvarReceita').innerText).toBe('Salvar Receita');
  });

  it('usa nome vazio quando não há chef armazenado', () => {
    abrirFormCriar();
    expect(document.querySelector('#form-chef-nome').innerText).toBe('');
  });

  it('limpa o formulário mesmo quando o overlay não está presente', () => {
    document.querySelector('#chef-form-overlay').remove();

    expect(() => abrirFormCriar()).not.toThrow();
    expect(document.querySelector('#form-titulo-overlay').innerText).toBe('Nome da Receita');
  });

  it('avisa quando a edição é solicitada sem receitas', () => {
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);

    abrirFormEditar();

    expect(alertMock).toHaveBeenCalledWith('Nenhuma receita cadastrada.');
  });

  it('avisa para selecionar receita quando existem itens', () => {
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    document.querySelector('#chef-lista-receitas').innerHTML = '<div class="chef-item"></div>';

    abrirFormEditar();

    expect(alertMock).toHaveBeenCalledWith('Clique em uma receita para editar.');
  });

  it('não preenche edição para ID inexistente', async () => {
    getReceita.mockResolvedValue(null);

    await editarReceita(404);

    expect(document.querySelector('#chef-form-overlay').style.display).toBe('flex');
    expect(setEtiquetasSelecionadas).not.toHaveBeenCalled();
  });

  it('preenche o formulário de edição e inicializa etiquetas e imagem original', async () => {
    getReceita.mockResolvedValue({
      id: 5,
      img: '/uploads/receita.png',
      title: 'Pudim',
      time: 20,
      servings: 6,
      ingredients: ['Leite', 'Ovos'],
      steps: ['Misturar', 'Assar'],
      etiquetas: [{ nome: 'Doce' }],
    });

    await editarReceita(5);

    expect(setEtiquetasSelecionadas).toHaveBeenCalledWith(['Doce']);
    expect(document.querySelector('#form-titulo-overlay').innerText).toBe('Pudim');
    expect(document.querySelector('#form-time').value).toBe('20');
    expect(document.querySelector('#form-servings').value).toBe('6');
    expect(document.querySelector('#form-ingredients').value).toBe('Leite\nOvos');
    expect(document.querySelector('#form-steps').value).toBe('Misturar\nAssar');
    expect(document.querySelector('#form-img-preview').dataset.originalImg).toBe('/uploads/receita.png');
    expect(document.querySelector('#chef-form-overlay').style.display).toBe('flex');
    expect(document.querySelector('#btnSalvarReceita').innerText).toBe('Atualizar Receita');
  });

  it('usa imagem padrão e lista vazia de etiquetas se não vierem na receita', async () => {
    getReceita.mockResolvedValue({
      id: 6,
      title: 'Sopa',
      time: 15,
      servings: 2,
      ingredients: ['Água'],
      steps: ['Aquecer'],
      etiquetas: null,
    });

    await editarReceita(6);

    expect(setEtiquetasSelecionadas).toHaveBeenCalledWith([]);
    expect(document.querySelector('#form-img-preview').getAttribute('src')).toBe('images/default.png');
    expect(document.querySelector('#form-img-preview').dataset.originalImg).toBe('undefined');
  });
});

describe('salvarReceita', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    montarForm();
    abrirFormCriar();
    document.querySelector('#form-titulo-overlay').innerText = 'Bolo de teste';
    document.querySelector('#form-time').value = '30';
    document.querySelector('#form-servings').value = '4';
    document.querySelector('#form-ingredients').value = 'Farinha\nAçúcar';
    document.querySelector('#form-steps').value = 'Misturar\nAssar';
    getEtiquetasSelecionadas.mockReturnValue(['Doce']);
    criarReceita.mockResolvedValue({ id: 1 });
    atualizarReceita.mockResolvedValue({ id: 1 });
    getReceitas.mockResolvedValue([]);
    getReceitasDoChef.mockResolvedValue([]);
    applyApiFieldError.mockReturnValue(false);
    uploadImagem.mockResolvedValue('/uploads/novo.png');
  });

  it('cria receita, atualiza os grids, fecha formulário e confirma publicação', async () => {
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    const event = eventoSubmit();
    const imagemPadrao = document.querySelector('#form-img-preview').src;

    await salvarReceita(event);

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect([
      'erro-receita-title',
      'erro-receita-img',
      'erro-receita-time',
      'erro-receita-servings',
      'erro-receita-ingredients',
      'erro-receita-steps',
      'erro-receita-etiquetas',
    ].map((id) => document.getElementById(id).textContent)).toEqual(['', '', '', '', '', '', '']);
    expect(criarReceita).toHaveBeenCalledWith({
      title: 'Bolo de teste',
      etiquetas: ['Doce'],
      img: imagemPadrao,
      time: '30',
      servings: '4',
      ingredients: ['Farinha', 'Açúcar'],
      steps: ['Misturar', 'Assar'],
    });
    expect(fecharForm).toHaveBeenCalledOnce();
    expect(renderizarCards).toHaveBeenCalledWith([], document.querySelector('.recipes-grid'));
    expect(getReceitasDoChef).toHaveBeenCalledOnce();
    expect(alertMock).toHaveBeenCalledWith('Nova receita publicada!');
    expect(document.querySelector('#btnSalvarReceita').disabled).toBe(false);
  });

  it('interrompe a submissão e mostra mensagens para campos inválidos', async () => {
    const title = document.querySelector('#form-titulo-overlay');
    title.innerText = 'A';
    document.querySelector('#form-time').value = '';
    document.querySelector('#form-servings').value = '0';
    document.querySelector('#form-ingredients').value = ' \n ';
    document.querySelector('#form-steps').value = '';
    document.querySelector('#form-img-preview').removeAttribute('src');
    getEtiquetasSelecionadas.mockReturnValue([]);

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-title').textContent).toContain('mínimo 2');
    expect(document.querySelector('#erro-receita-time').textContent).toContain('obrigatório');
    expect(document.querySelector('#erro-receita-servings').textContent).toContain('maior que zero');
    expect(document.querySelector('#erro-receita-ingredients').textContent).toContain('pelo menos um item');
    expect(document.querySelector('#erro-receita-steps').textContent).toContain('pelo menos um item');
    expect(document.querySelector('#erro-receita-etiquetas').textContent).toContain('Selecione');
    expect(document.querySelector('#erro-receita-img').textContent).toContain('obrigatória');
    expect(criarReceita).not.toHaveBeenCalled();
  });

  it('mostra erro de título com campo sem dataset e rejeita caminho de imagem vazio', async () => {
    const title = document.querySelector('#form-titulo-overlay');
    Object.defineProperty(title, 'dataset', { configurable: true, value: undefined });
    title.innerText = 'A';

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-title').textContent).toContain('mínimo 2');

    title.innerText = 'Bolo válido';
    Object.defineProperty(document.querySelector('#form-img-preview'), 'src', {
      configurable: true,
      value: '',
    });

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-img').textContent).toContain('obrigatória');
    expect(criarReceita).not.toHaveBeenCalled();
  });

  it('rejeita números decimais e mostra toast para problema geral de validação', async () => {
    document.querySelector('#form-time').value = '1.5';

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-time').textContent).toContain('inteiro');
    expect(criarReceita).not.toHaveBeenCalled();
  });

  it('mostra erro genérico de número quando uma restrição HTML adicional falha', async () => {
    const time = document.querySelector('#form-time');
    time.max = '10';
    time.value = '20';

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-time').textContent).toContain('inválido');
    expect(criarReceita).not.toHaveBeenCalled();
  });

  it('faz upload da imagem selecionada antes de criar a receita', async () => {
    const input = document.querySelector('#input-foto');
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File(['imagem'], 'receita.png', { type: 'image/png' })],
    });

    await salvarReceita(eventoSubmit());

    expect(uploadImagem).toHaveBeenCalledWith(input.files[0]);
    expect(criarReceita.mock.calls[0][0].img).toBe('/uploads/novo.png');
  });

  it('restaura o botão e mostra erro no campo quando upload falha', async () => {
    const input = document.querySelector('#input-foto');
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File(['imagem'], 'receita.png', { type: 'image/png' })],
    });
    uploadImagem.mockRejectedValue(new Error('upload recusado'));

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-img').textContent).toBe('upload recusado');
    expect(document.querySelector('#btnSalvarReceita').disabled).toBe(false);
    expect(criarReceita).not.toHaveBeenCalled();
  });

  it('atualiza receita em modo edição e confirma alterações', async () => {
    getReceita.mockResolvedValue({
      id: 3,
      img: '/uploads/antiga.png',
      title: 'Bolo antigo',
      time: 25,
      servings: 4,
      ingredients: ['Farinha'],
      steps: ['Assar'],
      etiquetas: [],
    });
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    await editarReceita(3);
    document.querySelector('#form-titulo-overlay').innerText = 'Bolo novo';

    await salvarReceita(eventoSubmit());

    expect(atualizarReceita).toHaveBeenCalledWith(3, expect.objectContaining({ title: 'Bolo novo' }));
    expect(criarReceita).not.toHaveBeenCalled();
    expect(alertMock).toHaveBeenCalledWith('Alterações salvas!');
  });

  it('usa o preview como imagem quando a receita editada não tem caminho original', async () => {
    getReceita.mockResolvedValue({
      id: 12,
      img: '',
      title: 'Receita sem imagem salva',
      time: 25,
      servings: 4,
      ingredients: ['Farinha'],
      steps: ['Assar'],
      etiquetas: [],
    });

    await editarReceita(12);
    const previewPath = document.querySelector('#form-img-preview').src;

    await salvarReceita(eventoSubmit());

    expect(atualizarReceita).toHaveBeenCalledWith(12, expect.objectContaining({ img: previewPath }));
  });

  it('aplica erro de título conhecido devolvido pela API', async () => {
    document.querySelector('#form-titulo-overlay').innerText = 'Nome da Receita';
    criarReceita.mockRejectedValue(Object.assign(new Error('Por favor, altere o nome da receita'), { status: 400 }));

    await salvarReceita(eventoSubmit());

    expect(document.querySelector('#erro-receita-title').textContent).toBe('Por favor, altere o nome da receita');
    expect(showToast).not.toHaveBeenCalled();
  });

  it('delegada erro de campo para o helper e mostra toast para erro sem campo', async () => {
    criarReceita.mockRejectedValue(new Error('conflito de título'));
    applyApiFieldError.mockReturnValueOnce(true);

    await salvarReceita(eventoSubmit());

    expect(applyApiFieldError).toHaveBeenCalledOnce();
    expect(showToast).not.toHaveBeenCalled();

    criarReceita.mockRejectedValueOnce(new Error('servidor indisponível'));
    await salvarReceita(eventoSubmit());
    expect(showToast).toHaveBeenCalledWith('servidor indisponível');
    expect(document.querySelector('#btnSalvarReceita').disabled).toBe(false);
  });

  it('ignora um segundo salvamento enquanto a primeira requisição está pendente', async () => {
    let concluirCriacao;
    criarReceita.mockImplementation(() => new Promise((resolve) => { concluirCriacao = resolve; }));

    const primeiro = salvarReceita(eventoSubmit());
    await aguardarEvento();
    const segundoEvento = eventoSubmit();
    await salvarReceita(segundoEvento);

    expect(criarReceita).toHaveBeenCalledOnce();
    expect(segundoEvento.preventDefault).toHaveBeenCalledOnce();
    concluirCriacao({ id: 2 });
    await primeiro;
  });
});

describe('initFormEtiquetas e exclusão', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    montarForm();
  });

  it('inicializa dropdown e limpa mensagens durante a edição dos campos', () => {
    initFormEtiquetas();
    document.querySelector('#erro-receita-title').textContent = 'erro anterior';
    document.querySelector('#form-titulo-overlay').dispatchEvent(new Event('input'));

    expect(initEtiquetasDropdown).toHaveBeenCalledOnce();
    expect(document.querySelector('#erro-receita-title').textContent).toBe('');

    document.querySelector('#erro-receita-img').textContent = 'erro de imagem';
    document.querySelector('#input-foto').dispatchEvent(new Event('change'));
    expect(document.querySelector('#erro-receita-img').textContent).toBe('');

    document.querySelector('#erro-receita-etiquetas').textContent = 'erro de etiqueta';
    document.querySelector('#etiquetas-wrapper').dispatchEvent(new Event('change'));
    expect(document.querySelector('#erro-receita-etiquetas').textContent).toBe('');
  });

  it('confirma exclusão, atualiza listas e mostra erro de exclusão', async () => {
    getReceitasDoChef.mockResolvedValue([{ id: 10, title: 'Receita' }]);
    getReceitas.mockResolvedValue([]);
    deletarReceita.mockResolvedValue(undefined);
    vi.stubGlobal('confirm', vi.fn(() => true));
    await carregarReceitasDoChef();

    document.querySelector('.btn-deletar').click();
    await aguardarEvento();

    expect(deletarReceita).toHaveBeenCalledWith(10);
    expect(renderizarCards).toHaveBeenCalledWith([], document.querySelector('.recipes-grid'));
    expect(getReceitasDoChef).toHaveBeenCalledTimes(2);

    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    getReceitasDoChef.mockResolvedValue([{ id: 11, title: 'Outra' }]);
    deletarReceita.mockRejectedValueOnce(new Error('não foi possível excluir'));
    await carregarReceitasDoChef();
    document.querySelector('.btn-deletar').click();
    await aguardarEvento();

    expect(alertMock).toHaveBeenCalledWith('não foi possível excluir');
  });
});