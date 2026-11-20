import { getImagemUsuario, enviarImagemUsuario, showToast } from '../api.js';

export async function initAvatar() {
  const img = document.getElementById('nav-avatar');
  const input = document.getElementById('input-avatar');
  if (!img || !input) return;

  let temImagem = false;
  try {
    const { path } = await getImagemUsuario();
    if (path) {
      img.src = path;
      temImagem = true;
    }
  } catch {
    // sem imagem: mantém a padrão
  }

  img.addEventListener('click', () => input.click());

  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;

    const anterior = img.src;
    img.src = URL.createObjectURL(file); // pré-visualização imediata

    try {
      const resultado = await enviarImagemUsuario(file, temImagem ? 'PUT' : 'POST');
      img.src = resultado.path; // caminho público devolvido pela API
      temImagem = true;
    } catch (err) {
      img.src = anterior;
      showToast(err.message, { avatar: true }); // erro de tamanho/tipo vindo do servidor
    }
    input.value = '';
  });
}
