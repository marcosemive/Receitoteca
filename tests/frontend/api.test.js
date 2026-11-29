
import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
  loginChef,
  ApiError,
  cadastrarChef,
  criarReceita,
  loginUsuario,
  cadastrarUsuario,
  atualizarReceita,
  deletarReceita,
  getReceitas,
  getReceita,
  getReceitasDoChef,
  getFavoritos,
  favoritarReceita,
  desfavoritarReceita,
  uploadImagem,
  getImagemUsuario,
  enviarImagemUsuario,
  getEtiquetas,
  applyApiFieldError,
  showToast
} from '../../public/js/api.js';

describe('loginChef', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve enviar e-mail e senha para a rota correta', async () => {
    const resposta = {
      token: 'token-teste',
      chef: { id: 1, nome: 'Chef Teste' },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await loginChef('chef@email.com', 'Senha@123');

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/chef/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'chef@email.com',
        senha: 'Senha@123',
      }),
    });

    expect(resultado).toEqual(resposta);
  });

  it('deve lançar ApiError quando a API retornar erro', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        message: 'Credenciais inválidas',
        issues: [],
      }),
    }));

    await expect(
      loginChef('chef@email.com', 'senha-errada')
    ).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Credenciais inválidas',
      status: 401,
    });
  });
});

describe('criarReceita', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar o token de autenticação no header', async () => {
    localStorage.setItem('token', 'meu-token-teste');

    const receita = {
      title: 'Bolo de cenoura',
      time: 40,
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 1, ...receita }),
    });

    vi.stubGlobal('fetch', fetchMock);

    await criarReceita(receita);

    expect(fetchMock).toHaveBeenCalledWith('/api/receitas', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer meu-token-teste',
      },
      body: JSON.stringify(receita),
    });
  });
});

describe('cadastrarChef', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve enviar nome, e-mail e senha para a rota de cadastro', async () => {
    const dados = {
      nome: 'Chef Teste',
      email: 'chef@email.com',
      senha: 'Senha@123',
    };

    const resposta = {
      token: 'token-teste',
      chef: { id: 1, nome: dados.nome },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await cadastrarChef(
      dados.nome,
      dados.email,
      dados.senha
    );

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/chef/cadastro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });

    expect(resultado).toEqual(resposta);
  });
});



describe('loginUsuario', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve enviar e-mail e senha para a rota correta', async () => {
    const resposta = {
      token: 'token-usuario',
      usuario: { id: 2, nome: 'Usuario Teste' },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await loginUsuario('usuario@email.com', 'Senha@123');

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/usuario/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'usuario@email.com',
        senha: 'Senha@123',
      }),
    });

    expect(resultado).toEqual(resposta);
  });
});

describe('cadastrarUsuario', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve enviar os dados para a rota de cadastro', async () => {
    const dados = {
      nome: 'Usuario Teste',
      email: 'usuario@email.com',
      senha: 'Senha@123',
    };

    const resposta = {
      token: 'token-usuario',
      usuario: { id: 2, nome: dados.nome },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await cadastrarUsuario(
      dados.nome,
      dados.email,
      dados.senha
    );

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/usuario/cadastro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });

    expect(resultado).toEqual(resposta);
  });
});


describe('atualizarReceita', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar PUT com token e dados da receita', async () => {
    localStorage.setItem('token', 'token-teste');

    const receita = { title: 'Bolo atualizado' };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 1, ...receita }),
    });

    vi.stubGlobal('fetch', fetchMock);

    await atualizarReceita(1, receita);

    expect(fetchMock).toHaveBeenCalledWith('/api/receitas/1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-teste',
      },
      body: JSON.stringify(receita),
    });
  });
});

describe('deletarReceita', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar DELETE com token de autenticação', async () => {
    localStorage.setItem('token', 'token-teste');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
    });

    vi.stubGlobal('fetch', fetchMock);

    await deletarReceita(1);

    expect(fetchMock).toHaveBeenCalledWith('/api/receitas/1', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-teste',
      },
    });
  });
});


describe('getReceitas', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve buscar todas as receitas', async () => {
    const resposta = [{ id: 1, title: 'Bolo' }];

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await getReceitas();

    expect(fetchMock).toHaveBeenCalledWith('/api/receitas');
    expect(resultado).toEqual(resposta);
  });
});

describe('getReceita', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve buscar uma receita pelo ID', async () => {
    const resposta = { id: 5, title: 'Pizza' };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await getReceita(5);

    expect(fetchMock).toHaveBeenCalledWith('/api/receitas/5');
    expect(resultado).toEqual(resposta);
  });
});

describe('getReceitasDoChef', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve buscar receitas usando o token do chef', async () => {
    localStorage.setItem('token', 'token-chef');

    const resposta = [{ id: 1, title: 'Bolo do chef' }];

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await getReceitasDoChef();

    expect(fetchMock).toHaveBeenCalledWith('/api/receitas/chef/minhas', {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-chef',
      },
    });

    expect(resultado).toEqual(resposta);
  });
});



describe('getFavoritos', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve buscar favoritos com autenticação', async () => {
    localStorage.setItem('token', 'token-usuario');

    const resposta = [{ id: 1, title: 'Pizza' }];

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await getFavoritos();

    expect(fetchMock).toHaveBeenCalledWith('/api/favoritos', {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-usuario',
      },
    });

    expect(resultado).toEqual(resposta);
  });
});

describe('favoritarReceita', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar POST com autenticação para favoritar', async () => {
    localStorage.setItem('token', 'token-usuario');

    const resposta = { mensagem: 'Favorito adicionado' };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await favoritarReceita(5);

    expect(fetchMock).toHaveBeenCalledWith('/api/favoritos/5', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-usuario',
      },
    });

    expect(resultado).toEqual(resposta);
  });
});

describe('desfavoritarReceita', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar DELETE com autenticação para remover favorito', async () => {
    localStorage.setItem('token', 'token-usuario');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
    });

    vi.stubGlobal('fetch', fetchMock);

    await desfavoritarReceita(5);

    expect(fetchMock).toHaveBeenCalledWith('/api/favoritos/5', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-usuario',
      },
    });
  });
});


describe('uploadImagem', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar imagem com token e FormData', async () => {
    localStorage.setItem('token', 'token-teste');

    const arquivo = new File(['imagem'], 'foto.png', {
      type: 'image/png',
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ img: 'uploads/foto.png' }),
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await uploadImagem(arquivo);

    const [url, opcoes] = fetchMock.mock.calls[0];

    expect(url).toBe('/api/upload');
    expect(opcoes.method).toBe('POST');
    expect(opcoes.headers.Authorization).toBe('Bearer token-teste');
    expect(opcoes.body).toBeInstanceOf(FormData);
    expect(opcoes.body.get('img')).toBe(arquivo);
    expect(resultado).toBe('uploads/foto.png');
  });
});

describe('getImagemUsuario', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve buscar imagem do usuário com autenticação', async () => {
    localStorage.setItem('token', 'token-teste');

    const resposta = { img: 'uploads/avatar.png' };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await getImagemUsuario();

    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/imagem', {
      headers: {
        Authorization: 'Bearer token-teste',
      },
    });

    expect(resultado).toEqual(resposta);
  });
});

describe('enviarImagemUsuario', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve enviar imagem com método PUT quando solicitado', async () => {
    localStorage.setItem('token', 'token-teste');

    const arquivo = new File(['imagem'], 'avatar.png', {
      type: 'image/png',
    });

    const resposta = { img: 'uploads/avatar.png' };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await enviarImagemUsuario(arquivo, 'PUT');

    const [url, opcoes] = fetchMock.mock.calls[0];

    expect(url).toBe('/api/usuarios/imagem');
    expect(opcoes.method).toBe('PUT');
    expect(opcoes.headers.Authorization).toBe('Bearer token-teste');
    expect(opcoes.headers['Content-Type']).toBeUndefined();
    expect(opcoes.body).toBeInstanceOf(FormData);
    expect(resultado).toEqual(resposta);
  });
});

describe('getEtiquetas', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve buscar as etiquetas disponíveis', async () => {
    const resposta = [{ id: 1, nome: 'Doce' }];

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => resposta,
    });

    vi.stubGlobal('fetch', fetchMock);

    const resultado = await getEtiquetas();

    expect(fetchMock).toHaveBeenCalledWith('/api/etiquetas');
    expect(resultado).toEqual(resposta);
  });
});


describe('applyApiFieldError', () => {
  it('deve aplicar erros da API ao campo correspondente', () => {
    const fields = {
      email: {
        input: {
          setCustomValidity: vi.fn(),
          dataset: {},
        },
        message: { textContent: '' },
      },
    };

    const error = new ApiError('Dados inválidos', [
      { path: ['email'], message: 'E-mail inválido' },
    ], 400);

    const resultado = applyApiFieldError(error, fields);

    expect(resultado).toBe(true);
    expect(fields.email.input.setCustomValidity)
      .toHaveBeenCalledWith('E-mail inválido');
    expect(fields.email.input.dataset.apiError).toBe('true');
    expect(fields.email.message.textContent).toBe('E-mail inválido');
  });

  it('deve retornar false quando não encontrar campo correspondente', () => {
    const resultado = applyApiFieldError(
      new ApiError('Erro', [], 500),
      {}
    );

    expect(resultado).toBe(false);
  });
});

describe('showToast', () => {
  it('deve exibir uma mensagem de erro na página', () => {
    vi.useFakeTimers();

    showToast('Erro de teste');

    const toast = document.getElementById('api-toast');

    expect(toast).not.toBeNull();
    expect(toast.textContent).toBe('Erro de teste');
    expect(toast.getAttribute('role')).toBe('alert');
    expect(toast.classList.contains('api-toast--visible')).toBe(true);

    vi.clearAllTimers();
    vi.useRealTimers();
  });
});

describe('tratamento de erro da API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve lançar ApiError quando a busca de etiquetas falhar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({
        message: 'Erro interno',
        issues: [],
      }),
    }));

    await expect(getEtiquetas()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Erro interno',
      status: 500,
    });
  });
});
