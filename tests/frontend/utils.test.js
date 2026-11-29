import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  atualizarDisplayEtiquetas,
  fecharForm,
  getEtiquetasSelecionadas,
  initEtiquetasDropdown,
  initUploadFoto,
  setEtiquetasSelecionadas,
  toggleTagSelector,
} from '../../public/js/modules/utils.js';

describe('utils de formulário', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ignora a abertura do seletor quando o dropdown não existe', () => {
    expect(() => toggleTagSelector()).not.toThrow();
  });

  it('alterna a visibilidade do dropdown', () => {
    document.body.innerHTML = '<div id="etiquetas-dropdown" style="display: none"></div>';

    toggleTagSelector();
    expect(document.querySelector('#etiquetas-dropdown').style.display).toBe('block');

    toggleTagSelector();
    expect(document.querySelector('#etiquetas-dropdown').style.display).toBe('none');
  });

  it('retorna os valores das etiquetas marcadas', () => {
    document.body.innerHTML = `
      <div id="etiquetas-dropdown">
        <input type="checkbox" value="Doce" checked>
        <input type="checkbox" value="Salgada">
        <input type="checkbox" value="Vegana" checked>
      </div>
    `;

    expect(getEtiquetasSelecionadas()).toEqual(['Doce', 'Vegana']);
  });

  it('marca etiquetas usando tanto lista quanto nome único e atualiza o display', () => {
    document.body.innerHTML = `
      <div id="etiquetas-dropdown">
        <input type="checkbox" value="Doce">
        <input type="checkbox" value="Salgada">
      </div>
      <div id="form-tag-display"></div>
    `;

    setEtiquetasSelecionadas(['Doce']);
    expect(getEtiquetasSelecionadas()).toEqual(['Doce']);
    expect(document.querySelector('#form-tag-display').textContent).toBe('Doce');

    setEtiquetasSelecionadas('Salgada');
    expect(getEtiquetasSelecionadas()).toEqual(['Salgada']);
    expect(document.querySelector('#form-tag-display').textContent).toBe('Salgada');
  });

  it('atualiza o display vazio e ignora a ausência do elemento de display', () => {
    document.body.innerHTML = `
      <div id="etiquetas-dropdown"><input type="checkbox" value="Doce"></div>
      <div id="form-tag-display"></div>
    `;

    atualizarDisplayEtiquetas();
    expect(document.querySelector('#form-tag-display').textContent).toBe('Selecionar categorias...');

    document.querySelector('#form-tag-display').remove();
    expect(() => atualizarDisplayEtiquetas()).not.toThrow();
  });

  it('não inicializa o dropdown sem o wrapper', () => {
    expect(() => initEtiquetasDropdown()).not.toThrow();
  });

  it('cria as opções do dropdown e fecha somente ao clicar fora do wrapper', () => {
    document.body.innerHTML = '<div id="etiquetas-wrapper"></div><button id="fora"></button>';

    initEtiquetasDropdown();

    const dropdown = document.querySelector('#etiquetas-dropdown');
    const checks = dropdown.querySelectorAll('input[type="checkbox"]');
    const wrapper = document.querySelector('#etiquetas-wrapper');
    wrapper.insertAdjacentHTML('beforeend', '<span id="dentro-wrapper"></span>');
    expect(checks).toHaveLength(15);
    expect([...checks].map((checkbox) => checkbox.value)).toContain('Doce');
    expect(dropdown.style.display).toBe('none');

    dropdown.style.display = 'block';
    document.querySelector('#dentro-wrapper').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dropdown.style.display).toBe('block');

    document.querySelector('#fora').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dropdown.style.display).toBe('none');
  });

  it('tolera cliques externos depois que os elementos do dropdown foram removidos', () => {
    document.body.innerHTML = '<div id="etiquetas-wrapper"></div>';
    initEtiquetasDropdown();

    document.body.innerHTML = '<button id="fora"></button>';
    expect(() => document.querySelector('#fora').click()).not.toThrow();
  });

  it('fecha o formulário e o dropdown de etiquetas', () => {
    document.body.innerHTML = `
      <div id="chef-form-overlay" style="display: flex"></div>
      <div id="etiquetas-dropdown" style="display: block"></div>
    `;

    fecharForm();

    expect(document.querySelector('#chef-form-overlay').style.display).toBe('none');
    expect(document.querySelector('#etiquetas-dropdown').style.display).toBe('none');
  });

  it('fecha o formulário sem dropdown presente', () => {
    document.body.innerHTML = '<div id="chef-form-overlay" style="display: flex"></div>';

    fecharForm();

    expect(document.querySelector('#chef-form-overlay').style.display).toBe('none');
  });

  it('não falha ao inicializar upload sem input de arquivo', () => {
    expect(() => initUploadFoto()).not.toThrow();
  });

  it('não altera o preview quando o input não contém arquivo', () => {
    document.body.innerHTML = `
      <input id="input-foto" type="file">
      <img id="form-img-preview" src="images/original.png">
    `;
    initUploadFoto();

    document.querySelector('#input-foto').dispatchEvent(new Event('change'));

    expect(document.querySelector('#form-img-preview').getAttribute('src')).toBe('images/original.png');
  });

  it('mostra o preview e registra a alteração quando um arquivo é selecionado', () => {
    const readAsDataURL = vi.fn(function () {
      this.onload({ target: { result: 'data:image/png;base64,dGVzdA==' } });
    });
    vi.stubGlobal('FileReader', class {
      constructor() {
        this.onload = null;
      }

      readAsDataURL(file) {
        readAsDataURL.call(this, file);
      }
    });

    document.body.innerHTML = `
      <input id="input-foto" type="file">
      <img id="form-img-preview" src="images/original.png">
    `;
    const input = document.querySelector('#input-foto');
    Object.defineProperty(input, 'files', { configurable: true, value: [new File(['test'], 'foto.png', { type: 'image/png' })] });
    initUploadFoto();

    input.dispatchEvent(new Event('change'));

    const preview = document.querySelector('#form-img-preview');
    expect(readAsDataURL).toHaveBeenCalledWith(input.files[0]);
    expect(preview.src).toBe('data:image/png;base64,dGVzdA==');
    expect(preview.dataset.changed).toBe('true');
  });
});