import { fecharForm, getEtiquetasSelecionadas, setEtiquetasSelecionadas, initEtiquetasDropdown, atualizarDisplayEtiquetas } from './utils.js';
import { applyApiFieldError, getReceitasDoChef, getReceita, criarReceita, atualizarReceita, deletarReceita, showToast, uploadImagem } from '../api.js';
import { renderizarCards } from './ui.js';
import { getReceitas } from '../api.js';

let modoEdicao = null;
let salvando = false;

export async function carregarReceitasDoChef() {
  const lista = document.getElementById('chef-lista-receitas');
  lista.innerHTML = '';

  try {
    const receitas = await getReceitasDoChef();

    if (receitas.length === 0) {
      lista.innerHTML = '<p style="color:#888; padding: 12px;">Nenhuma receita cadastrada ainda.</p>';
      return;
    }

    receitas.forEach(r => {
      const item = document.createElement('div');
      item.className = 'chef-item';
      item.innerHTML = `
        <span>${r.title}</span>
        <div style="display:flex;gap:8px;">
          <strong class="btn-editar">Editar</strong>
          <strong class="btn-deletar" style="background:#fff0f0;color:#e70731;">Deletar</strong>
        </div>
      `;
      item.querySelector('.btn-editar').onclick = (e) => { e.stopPropagation(); editarReceita(r.id); };
      item.querySelector('.btn-deletar').onclick = (e) => { e.stopPropagation(); deletarReceitaChef(r.id); };
      item.onclick = () => editarReceita(r.id);
      lista.appendChild(item);
    });
  } catch (err) {
    lista.innerHTML = `<p style="color:#e70731;">${err.message}</p>`;
  }
}

function resetarBotao(texto = 'Salvar Receita') {
  const btn = document.getElementById('btnSalvarReceita');
  btn.disabled = false;
  btn.innerText = texto;
  btn.style.opacity = '1';
  btn.style.cursor = 'pointer';
  salvando = false;
}

function obterCamposReceita() {
  return {
    title: { input: document.getElementById('form-titulo-overlay'), message: document.getElementById('erro-receita-title') },
    img: { input: document.getElementById('input-foto'), message: document.getElementById('erro-receita-img') },
    time: { input: document.getElementById('form-time'), message: document.getElementById('erro-receita-time') },
    servings: { input: document.getElementById('form-servings'), message: document.getElementById('erro-receita-servings') },
    ingredients: { input: document.getElementById('form-ingredients'), message: document.getElementById('erro-receita-ingredients') },
    steps: { input: document.getElementById('form-steps'), message: document.getElementById('erro-receita-steps') },
    etiquetas: { input: document.getElementById('etiquetas-wrapper'), message: document.getElementById('erro-receita-etiquetas') },
  };
}

function limparErroCampo(campo) {
  campo.input.setCustomValidity?.('');
  if (campo.input.dataset) delete campo.input.dataset.apiError;
  campo.message.textContent = '';
}

function limparErrosReceita() {
  Object.values(obterCamposReceita()).forEach(limparErroCampo);
}

function mostrarErroCampo(campo, mensagem) {
  campo.input.setCustomValidity?.(mensagem);
  if (campo.input.dataset) delete campo.input.dataset.apiError;
  campo.message.textContent = mensagem;
}

function validarNumeroPositivoInteiro(input, campo, rotulo) {
  const valor = input.valueAsNumber;
  let mensagem = '';
  const htmlValido = input.checkValidity();
  if (input.validity.valueMissing || input.value === '') mensagem = `${rotulo} é obrigatório.`;
  else if (input.validity.stepMismatch || !Number.isInteger(valor)) mensagem = `${rotulo} deve ser um número inteiro.`;
  else if (input.validity.rangeUnderflow || valor <= 0) mensagem = `${rotulo} deve ser maior que zero.`;
  else if (!htmlValido) mensagem = `${rotulo} é inválido.`;

  if (mensagem) mostrarErroCampo(campo, mensagem);
  return !mensagem;
}

function lerListaDeLinhas(texto, campo, rotulo) {
  const linhas = texto.split(/\r?\n/).map((linha) => linha.trim()).filter(Boolean);
  if (linhas.length === 0) mostrarErroCampo(campo, `${rotulo} deve conter pelo menos um item.`);
  return linhas;
}

function limparForm() {
  limparErrosReceita();
  document.getElementById('form-titulo-overlay').innerText = 'Nome da Receita';
  document.getElementById('form-img-preview').src = 'images/placeholder-receita.png';
  document.getElementById('form-time').value = '';
  document.getElementById('form-servings').value = '4';
  document.getElementById('form-ingredients').value = '';
  document.getElementById('form-steps').value = '';
  document.getElementById('input-foto').value = '';
  document.getElementById('form-chef-nome').innerText = localStorage.getItem('nome') || '';

  // Desmarca todas as etiquetas
  setEtiquetasSelecionadas([]);

  modoEdicao = null;
  resetarBotao('Salvar Receita');
}

export function abrirFormCriar() {
  limparForm();
  const overlay = document.getElementById('chef-form-overlay');
  if (overlay) overlay.style.display = 'flex';
}

export function abrirFormEditar() {
  const itens = document.querySelectorAll('.chef-item');
  if (itens.length === 0) {
    alert('Nenhuma receita cadastrada.');
    return;
  }
  alert('Clique em uma receita para editar.');
}

export async function editarReceita(id) {
  const r = await getReceita(id);
  if (!r) return;

  limparErrosReceita();
  document.getElementById('input-foto').value = '';
  modoEdicao = id;
  resetarBotao('Atualizar Receita');

  // Marca as etiquetas que a receita já tem
  const nomesEtiquetas = (r.etiquetas || []).map(e => e.nome);
  setEtiquetasSelecionadas(nomesEtiquetas);

  const preview = document.getElementById('form-img-preview');
  preview.src = r.img || 'images/default.png';
  preview.dataset.originalImg = r.img;

  document.getElementById('form-titulo-overlay').innerText = r.title;
  document.getElementById('form-time').value = r.time;
  document.getElementById('form-servings').value = r.servings;
  document.getElementById('form-ingredients').value = r.ingredients.join('\n');
  document.getElementById('form-steps').value = r.steps.join('\n');
  document.getElementById('chef-form-overlay').style.display = 'flex';
}

export async function salvarReceita(e) {
  e.preventDefault();

  if (salvando) return;

  const campos = obterCamposReceita();
  limparErrosReceita();

  const titulo = campos.title.input.innerText.trim();
  const etiquetas = getEtiquetasSelecionadas();
  const tempoInput = campos.time.input;
  const porcoesInput = campos.servings.input;
  const ingredientes = lerListaDeLinhas(campos.ingredients.input.value, campos.ingredients, 'Ingredientes');
  const passos = lerListaDeLinhas(campos.steps.input.value, campos.steps, 'Modo de preparo');
  const inputFoto = campos.img.input;
  const preview = document.getElementById('form-img-preview');
  let imgPath = modoEdicao ? (preview.dataset.originalImg || preview.src) : preview.src;
  let valido = true;

  if (titulo.length < 2) {
    mostrarErroCampo(campos.title, 'O título deve ter no mínimo 2 caracteres.');
    valido = false;
  }
  if (!validarNumeroPositivoInteiro(tempoInput, campos.time, 'O tempo de preparo')) valido = false;
  if (!validarNumeroPositivoInteiro(porcoesInput, campos.servings, 'As porções')) valido = false;
  if (ingredientes.length === 0) valido = false;
  if (passos.length === 0) valido = false;
  if (etiquetas.length === 0) {
    mostrarErroCampo(campos.etiquetas, 'Selecione ao menos uma etiqueta.');
    valido = false;
  }
  if (!inputFoto.files[0] && !imgPath.trim()) {
    mostrarErroCampo(campos.img, 'A imagem da receita é obrigatória.');
    valido = false;
  }

  if (!valido) return;

  const btn = document.getElementById('btnSalvarReceita');
  const textoOriginal = btn.innerText;

  salvando = true;
  btn.disabled = true;
  btn.innerText = 'Salvando...';
  btn.style.opacity = '0.6';
  btn.style.cursor = 'not-allowed';

  const eraModoEdicao = modoEdicao;

  try {
    if (inputFoto.files[0]) {
      try {
        imgPath = await uploadImagem(inputFoto.files[0]);
      } catch (errUpload) {
        mostrarErroCampo(campos.img, errUpload.message);
        showToast(errUpload.message);
        resetarBotao(textoOriginal);
        return;
      }
    }

    limparErroCampo(campos.img);

    const dadosReceita = {
      title: titulo,
      etiquetas,
      img: imgPath,
      time: tempoInput.value,
      servings: porcoesInput.value,
      ingredients: ingredientes,
      steps: passos,
    };

    if (eraModoEdicao) {
      await atualizarReceita(eraModoEdicao, dadosReceita);
    } else {
      await criarReceita(dadosReceita);
    }

    fecharForm();
    limparForm();

    const receitas = await getReceitas();
    const grid = document.querySelector('#receitas .recipes-grid');
    renderizarCards(receitas, grid);
    await carregarReceitasDoChef();

    alert(eraModoEdicao ? 'Alterações salvas!' : 'Nova receita publicada!');

  } catch (err) {
    resetarBotao(textoOriginal);
    const erroDeTitulo = err.status === 400
      && err.message.trim().toLocaleLowerCase('pt-BR') === 'por favor, altere o nome da receita';
    if (erroDeTitulo) {
      mostrarErroCampo(campos.title, err.message);
    } else if (!applyApiFieldError(err, campos)) {
      showToast(err.message);
    }
  }
}

async function deletarReceitaChef(id) {
  if (!confirm('Tem certeza que deseja deletar esta receita?')) return;
  try {
    await deletarReceita(id);
    const receitas = await getReceitas();
    const grid = document.querySelector('#receitas .recipes-grid');
    renderizarCards(receitas, grid);
    await carregarReceitasDoChef();
  } catch (err) {
    alert(err.message);
  }
}

export function initFormEtiquetas() {
  initEtiquetasDropdown();

  const campos = obterCamposReceita();
  [campos.title, campos.time, campos.servings, campos.ingredients, campos.steps].forEach((campo) => {
    campo.input.addEventListener('input', () => limparErroCampo(campo));
  });
  campos.img.input.addEventListener('change', () => limparErroCampo(campos.img));
  campos.etiquetas.input.addEventListener('change', () => limparErroCampo(campos.etiquetas));
}

window.editarReceita = editarReceita;