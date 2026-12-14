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

/* ---------- Folha de respostas (pop-up disponível em qualquer página) ---------- */

const FOLHA_RESPOSTAS = [
  { etapa: 1, resposta: "PASSAPORTE", letra: "R", dica: "Cifra com recuo de 3 letras. A resposta é a última palavra da frase." },
  { etapa: 2, resposta: "UNIÃO", letra: "U", dica: "O texto branco escondido leva à página secreta." },
  { etapa: 3, resposta: "E", letra: "E", dica: "Verde 5, preto 0, dourado ×0,1 = 5 ohms. A 5.ª letra é E." },
  { etapa: 4, resposta: "1987", letra: "G", dica: "O último algarismo é 7, que corresponde à letra G." },
  { etapa: 5, resposta: "EUROPA", letra: "O", dica: "Coordenadas em Bruxelas. A 4.ª letra é O." },
  { etapa: 6, resposta: "BERLIM", letra: "I", dica: "Pretzel, urso e muro: Alemanha. A 5.ª letra é I." },
  { etapa: 7, resposta: "GERMANY", letra: "R", dica: "Também aceita ALEMANHA. A 3.ª letra de Germany é R." },
  { etapa: 8, resposta: "ESCUTA", letra: "E", dica: "Primeiras letras dos títulos da playlist, de cima para baixo." },
  { etapa: 9, resposta: "GUERREIRO", letra: "R", dica: "Morse .-. é R. As nove letras formam a palavra final." }
];

function iniciarFolhaRespostas() {
  const correspondencia = window.location.pathname.match(/etapa(\d)/);
  const etapaAtual = correspondencia ? parseInt(correspondencia[1], 10) : null;

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "folha-botao";
  botao.setAttribute("aria-haspopup", "dialog");
  botao.innerHTML = '<span aria-hidden="true">📋</span> Respostas';

  const modal = document.createElement("div");
  modal.className = "modal folha-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "titulo-folha");
  modal.hidden = true;

  const itens = FOLHA_RESPOSTAS.map((r) => `
    <li class="folha-item${r.etapa === etapaAtual ? " atual" : ""}">
      <div class="folha-linha">
        <span class="folha-etapa">Etapa ${r.etapa}${r.etapa === etapaAtual ? " · estás aqui" : ""}</span>
        <button type="button" class="folha-revelar" aria-expanded="false">Mostrar</button>
      </div>
      <div class="folha-resposta" hidden>
        <strong>${r.resposta}</strong>
        <span class="folha-letra">letra ${r.letra}</span>
        <p>${r.dica}</p>
      </div>
    </li>`).join("");

  modal.innerHTML = `
    <div class="modal-conteudo folha-conteudo">
      <button class="fechar" type="button" aria-label="Fechar folha de respostas">×</button>
      <h2 id="titulo-folha">Folha de respostas</h2>
      <p class="folha-aviso">Toca em «Mostrar» só nas etapas em que precisas de ajuda.</p>
      <ol class="folha-lista">${itens}</ol>
    </div>`;

  document.body.appendChild(botao);
  document.body.appendChild(modal);

  function abrir() {
    modal.hidden = false;
    document.body.classList.add("folha-aberta");
    modal.querySelector(".fechar").focus();
    const atual = modal.querySelector(".folha-item.atual");
    if (atual) atual.scrollIntoView({ block: "center" });
  }

  function fechar() {
    modal.hidden = true;
    document.body.classList.remove("folha-aberta");
    botao.focus();
  }

  botao.addEventListener("click", abrir);
  modal.querySelector(".fechar").addEventListener("click", fechar);
  modal.addEventListener("click", (e) => { if (e.target === modal) fechar(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) fechar();
  });

  modal.querySelectorAll(".folha-item").forEach((item) => {
    const alternar = item.querySelector(".folha-revelar");
    const resposta = item.querySelector(".folha-resposta");
    alternar.addEventListener("click", () => {
      const mostrar = resposta.hidden;
      resposta.hidden = !mostrar;
      alternar.textContent = mostrar ? "Esconder" : "Mostrar";
      alternar.setAttribute("aria-expanded", String(mostrar));
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.classList.contains("pagina-inicial")) {
    iniciarPaginaInicial();
  }
  iniciarFolhaRespostas();
});
