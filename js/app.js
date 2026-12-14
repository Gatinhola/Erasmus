/* app.js — lógica partilhada do ARG "O Passaporte em Branco" */

const STORAGE_KEY = "passaporteEmBranco.v1";

function normalizar(texto) {
  return (texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .trim();
}

function lerProgresso() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { letras: [], etapasConcluidas: [] };
    const dados = JSON.parse(raw);
    return {
      letras: Array.isArray(dados.letras) ? dados.letras : [],
      etapasConcluidas: Array.isArray(dados.etapasConcluidas) ? dados.etapasConcluidas : []
    };
  } catch (e) {
    return { letras: [], etapasConcluidas: [] };
  }
}

function guardarProgresso(progresso) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progresso));
  } catch (e) {}
}

function reiniciarProgresso() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
}

function registarLetra(numeroEtapa, letra) {
  const p = lerProgresso();
  if (!p.etapasConcluidas.includes(numeroEtapa)) {
    p.etapasConcluidas.push(numeroEtapa);
    p.letras.push(letra);
    guardarProgresso(p);
  }
  return p;
}

function mostrarCarimbo(letra, textoExtra = "Carimbo obtido") {
  const overlay = document.createElement("div");
  overlay.className = "carimbo";
  overlay.innerHTML = `
    <div class="carimbo-circulo" role="status" aria-live="polite">
      <span class="texto">${textoExtra}</span>
      <span class="letra">${letra}</span>
      <span class="texto">Erasmus</span>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(() => overlay.remove(), 1400);
}

function configurarPistas(container) {
  const botoes = container.querySelectorAll("[data-pista]");
  botoes.forEach((btn) => {
    btn.addEventListener("click", () => {
      const alvo = document.getElementById(btn.dataset.pista);
      if (!alvo) return;
      alvo.hidden = false;
      btn.disabled = true;
      btn.textContent = "Pista revelada";
    });
  });
}

function respostaCerta(respostaUtilizador, respostasAceites) {
  const r = normalizar(respostaUtilizador);
  return respostasAceites.some((a) => normalizar(a) === r);
}

function iniciarPaginaInicial() {
  const botoes = document.querySelector(".botoes");
  if (botoes) botoes.insertAdjacentHTML("beforeend",
    '<a class="botao secundario" href="quiz.html">Prefiro o quiz relaxado</a>');

  const btnCarta = document.getElementById("btn-carta");
  const modal = document.getElementById("modal-carta");
  const fechar = document.getElementById("fechar-carta");
  const estado = document.getElementById("estado-progresso");
  const barra = document.getElementById("barra-inicial");
  const btnReiniciar = document.getElementById("btn-reiniciar");
  const total = 9;

  // Aviso que aparece quando se clica na carta antes de acabar
  const aviso = document.createElement("p");
  aviso.className = "mensagem erro";
  aviso.setAttribute("aria-live", "polite");
  if (btnCarta) btnCarta.insertAdjacentElement("afterend", aviso);

  function tudoConcluido() {
    return lerProgresso().etapasConcluidas.length >= total;
  }

  function atualizarProgresso() {
    const feitas = lerProgresso().etapasConcluidas.length;
    if (estado) estado.textContent = `Progresso: ${feitas} de ${total} letras`;
    if (barra) barra.style.width = `${(feitas / total) * 100}%`;

    if (btnCarta) {
      const aberta = tudoConcluido();
      btnCarta.setAttribute("aria-disabled", String(!aberta));
      if (aberta) aviso.textContent = "";
      btnCarta.style.opacity = aberta ? "1" : "0.5";
      btnCarta.textContent = aberta ? "Ler a carta completa" : "🔒 Carta bloqueada";
    }
  }

  if (btnCarta && modal) {
    btnCarta.addEventListener("click", () => {
      if (tudoConcluido()) {
        modal.hidden = false;
      } else {
        const faltam = total - lerProgresso().etapasConcluidas.length;
        aviso.textContent = `🔒 A carta só abre quando completares a viagem. Carimbos em falta: ${faltam}.`;
      }
    });
    fechar.addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  }

  if (btnReiniciar) {
    btnReiniciar.addEventListener("click", () => {
      if (confirm("Queres reiniciar o progresso? As letras recolhidas serão apagadas.")) {
        reiniciarProgresso();
        atualizarProgresso();
      }
    });
  }

  atualizarProgresso();
  window.addEventListener("pageshow", atualizarProgresso);

  if (window.location.hash === "#carta" && modal && tudoConcluido()) {
    modal.hidden = false;
  }
}

function iniciarEtapa(config) {
  const form = document.getElementById("form-resposta");
  const input = document.getElementById("resposta");
  const msg = document.getElementById("mensagem");
  const letrasContainer = document.getElementById("letras-recolhidas");
  const acoesPos = document.getElementById("acoes-pos-resposta");

  configurarPistas(document);

  let erros = 0;
  const saida = document.createElement("a");
  saida.className = "botao secundario";
  saida.style.display = "block";
  saida.style.marginTop = "12px";
  saida.href = "../quiz.html";
  saida.textContent = "Desistir e fazer o quiz relaxado";
  if (msg) msg.insertAdjacentElement("afterend", saida);

  function renderLetras() {
    if (!letrasContainer) return;
    const p = lerProgresso();
    const total = 9;
    letrasContainer.innerHTML = "";
    for (let i = 0; i < total; i++) {
      const div = document.createElement("div");
      div.className = "letra-cartao" + (p.letras[i] ? "" : " vazia");
      div.textContent = p.letras[i] || "·";
      letrasContainer.appendChild(div);
    }
  }

  const progresso = lerProgresso();
  const jaConcluida = progresso.etapasConcluidas.includes(config.numero);

  if (jaConcluida) {
    if (msg) {
      msg.textContent = "Esta etapa já foi concluída. Podes avançar.";
      msg.className = "mensagem ok";
    }
    // CORREÇÃO: mostrar o botão de avançar também quando a etapa já está concluída
    if (acoesPos) acoesPos.hidden = false;
    if (input) input.disabled = true;
    if (form) {
      const btnSubmeter = form.querySelector("button[type=submit]");
      if (btnSubmeter) btnSubmeter.disabled = true;
    }
  }

  renderLetras();

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = input.value;

      if (respostaCerta(valor, config.respostasAceites)) {
        msg.textContent = "Resposta correta! Carimbo obtido.";
        msg.className = "mensagem ok";

        registarLetra(config.numero, config.letra);
        renderLetras();
        mostrarCarimbo(config.letra, "Carimbo obtido");

        if (acoesPos) acoesPos.hidden = false;

        input.disabled = true;
        const btnSubmeter = form.querySelector("button[type=submit]");
        if (btnSubmeter) btnSubmeter.disabled = true;
      } else {
        erros++;
        msg.textContent = "Ainda não. Tenta outra vez ou usa uma pista.";
        msg.className = "mensagem erro";
        if (erros >= 3) {
          msg.textContent = "Já são 3 tentativas. Queres mudar para algo mais calmo?";
          saida.className = "botao primario";
          saida.textContent = "Mudar para o quiz relaxado";
        }
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.classList.contains("pagina-inicial")) {
    iniciarPaginaInicial();
  }
});
