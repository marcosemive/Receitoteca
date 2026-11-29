import { beforeEach, describe, expect, it, vi } from 'vitest';

import { initAvatar } from '../../public/js/modules/avatar.js';
import { enviarImagemUsuario, getImagemUsuario, showToast } from '../../public/js/api.js';

vi.mock('../../public/js/api.js', () => ({
  enviarImagemUsuario: vi.fn(),
  getImagemUsuario: vi.fn(),
  showToast: vi.fn(),
}));

function montarAvatar() {
  document.body.innerHTML = `
    <img id="nav-avatar" src="images/default.png">
    <input id="input-avatar" type="file">
  `;
  return {
    img: document.querySelector('#nav-avatar'),
    input: document.querySelector('#input-avatar'),
  };
}

async function selecionarArquivo(input) {
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [new File(['imagem'], 'avatar.png', { type: 'image/png' })],
  });
  input.dispatchEvent(new Event('change'));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('initAvatar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
  });

  it('retorna sem consultar a API quando falta qualquer elemento', async () => {
    await initAvatar();
    expect(getImagemUsuario).not.toHaveBeenCalled();

    document.body.innerHTML = '<img id="nav-avatar">';
    await initAvatar();
    expect(getImagemUsuario).not.toHaveBeenCalled();
  });

  it('carrega imagem existente e usa PUT após seleção de arquivo', async () => {
    const { img, input } = montarAvatar();
    getImagemUsuario.mockResolvedValue({ path: '/uploads/avatar-atual.png' });
    enviarImagemUsuario.mockResolvedValue({ path: '/uploads/avatar-novo.png' });
    const createObjectURL = vi.fn(() => 'blob:avatar-preview');
    vi.stubGlobal('URL', { createObjectURL });

    await initAvatar();

    expect(img.src).toContain('/uploads/avatar-atual.png');
    img.click();
    await selecionarArquivo(input);

    expect(createObjectURL).toHaveBeenCalledWith(input.files[0]);
    expect(enviarImagemUsuario).toHaveBeenCalledWith(input.files[0], 'PUT');
    expect(img.src).toContain('/uploads/avatar-novo.png');
    expect(input.value).toBe('');
  });

  it('mantém a imagem padrão quando a consulta falha e usa POST no primeiro upload', async () => {
    const { img, input } = montarAvatar();
    getImagemUsuario.mockRejectedValue(new Error('sem imagem')); 
    enviarImagemUsuario.mockResolvedValue({ path: '/uploads/avatar-inicial.png' });
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:avatar-preview') });

    await initAvatar();
    expect(img.getAttribute('src')).toBe('images/default.png');

    await selecionarArquivo(input);

    expect(enviarImagemUsuario).toHaveBeenCalledWith(input.files[0], 'POST');
    expect(img.src).toContain('/uploads/avatar-inicial.png');
    expect(input.value).toBe('');
  });

  it('mantém o avatar sem alteração quando não há arquivo selecionado', async () => {
    const { img, input } = montarAvatar();
    getImagemUsuario.mockResolvedValue({ path: '' });
    await initAvatar();

    input.dispatchEvent(new Event('change'));

    expect(img.getAttribute('src')).toBe('images/default.png');
    expect(enviarImagemUsuario).not.toHaveBeenCalled();
  });

  it('restaura a imagem anterior e mostra toast quando o envio falha', async () => {
    const { img, input } = montarAvatar();
    getImagemUsuario.mockResolvedValue({ path: '/uploads/avatar-existente.png' });
    enviarImagemUsuario.mockRejectedValue(new Error('arquivo inválido'));
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:avatar-preview') });

    await initAvatar();
    const imagemAnterior = img.src;
    await selecionarArquivo(input);

    expect(img.src).toBe(imagemAnterior);
    expect(showToast).toHaveBeenCalledWith('arquivo inválido', { avatar: true });
    expect(input.value).toBe('');
  });
});