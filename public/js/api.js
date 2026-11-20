const BASE_URL = '/api';

export class ApiError extends Error {
  constructor(message, issues = [], status = 0) {
    super(message);
    this.name = 'ApiError';
    this.issues = Array.isArray(issues) ? issues : [];
    this.status = status;
  }
}

export function applyApiFieldError(error, fields, statusFieldMap = {}) {
  let matched = false;

  for (const issue of error.issues || []) {
    const path = Array.isArray(issue.path) ? issue.path[0] : String(issue.path || '').split('.')[0];
    const field = fields[path];
    if (!field) continue;

    field.input.setCustomValidity?.(issue.message);
    if (field.input.dataset) field.input.dataset.apiError = 'true';
    field.message.textContent = issue.message;
    matched = true;
  }

  if (matched) return true;

  const fallbackField = statusFieldMap[error.status];
  const field = fallbackField && fields[fallbackField];
  if (!field) return false;

  field.input.setCustomValidity?.(error.message);
  if (field.input.dataset) field.input.dataset.apiError = 'true';
  field.message.textContent = error.message;
  return true;
}

export function showToast(message, { avatar = false } = {}) {
  let toast = document.getElementById('api-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'api-toast';
    toast.className = 'api-toast';
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    document.body.append(toast);
  }
  toast.classList.toggle('api-toast--avatar', avatar);
  toast.textContent = message || 'Ocorreu um erro. Tente novamente.';
  toast.classList.add('api-toast--visible');
  clearTimeout(toast.hideTimeout);
  toast.hideTimeout = setTimeout(() => toast.classList.remove('api-toast--visible'), 4000);
}

function getToken() {
  return localStorage.getItem('token');
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`
  };
}

// AUTH

export async function loginChef(email, senha) {
  const res = await fetch(`${BASE_URL}/auth/chef/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha })
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function cadastrarChef(nome, email, senha) {
  const res = await fetch(`${BASE_URL}/auth/chef/cadastro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, email, senha })
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function loginUsuario(email, senha) {
  const res = await fetch(`${BASE_URL}/auth/usuario/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha })
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function cadastrarUsuario(nome, email, senha) {
  const res = await fetch(`${BASE_URL}/auth/usuario/cadastro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, email, senha })
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

// RECEITAS

export async function getReceitas() {
  const res = await fetch(`${BASE_URL}/receitas`);
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function getReceita(id) {
  const res = await fetch(`${BASE_URL}/receitas/${id}`);
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function criarReceita(receita) {
  const res = await fetch(`${BASE_URL}/receitas`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(receita)
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function atualizarReceita(id, receita) {
  const res = await fetch(`${BASE_URL}/receitas/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(receita)
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function deletarReceita(id) {
  const res = await fetch(`${BASE_URL}/receitas/${id}`, {
    method: 'DELETE',
    headers: authHeaders()
  });
  if (!res.ok) {
    const dados = await res.json();
    throw new ApiError(dados.message, dados.issues, res.status);
  }
}

export async function getReceitasDoChef() {
  const res = await fetch(`${BASE_URL}/receitas/chef/minhas`, {
    headers: authHeaders()
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

// FAVORITOS 

export async function getFavoritos() {
  const res = await fetch(`${BASE_URL}/favoritos`, {
    headers: authHeaders()
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function favoritarReceita(receita_id) {
  const res = await fetch(`${BASE_URL}/favoritos/${receita_id}`, {
    method: 'POST',
    headers: authHeaders()
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

export async function desfavoritarReceita(receita_id) {
  const res = await fetch(`${BASE_URL}/favoritos/${receita_id}`, {
    method: 'DELETE',
    headers: authHeaders()
  });
  if (!res.ok) {
    const dados = await res.json();
    throw new ApiError(dados.message, dados.issues, res.status);
  }
}

// UPLOAD

export async function uploadImagem(file) {
  const formData = new FormData();
  formData.append('img', file);
  const res = await fetch(`${BASE_URL}/upload`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${getToken()}` },
    body: formData
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados.img;
}

export async function getImagemUsuario() {
  const res = await fetch(`${BASE_URL}/usuarios/imagem`, {
    headers: { 'Authorization': `Bearer ${getToken()}` }
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

// metodo: 'POST' (primeiro envio) ou 'PUT' (troca). Sem Content-Type: o navegador define o boundary.
export async function enviarImagemUsuario(file, metodo = 'POST') {
  const formData = new FormData();
  formData.append('img', file);
  const res = await fetch(`${BASE_URL}/usuarios/imagem`, {
    method: metodo,
    headers: { 'Authorization': `Bearer ${getToken()}` },
    body: formData
  });
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}

// ETIQUETAS

export async function getEtiquetas() {
  const res = await fetch(`${BASE_URL}/etiquetas`);
  const dados = await res.json();
  if (!res.ok) throw new ApiError(dados.message, dados.issues, res.status);
  return dados;
}
