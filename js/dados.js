const DURACAO_DO_PRIMEIRO = 900;
const DURACAO_DO_SEGUNDO = 1100;
const TROCAS = 6;

const PONTOS_POR_FACE = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function criarAreaDeDados(aoRolar, podeRolar = () => true) {
  const area = document.createElement("section");
  area.className = "area-dados";
  area.setAttribute("aria-label", "Dados");

  const bandeja = document.createElement("div");
  bandeja.className = "bandeja-dados";

  const primeiroDado = criarDado();
  const segundoDado = criarDado();
  mostrarValor(primeiroDado, 1);
  mostrarValor(segundoDado, 1);
  bandeja.append(primeiroDado, segundoDado);

  const resultado = document.createElement("p");
  resultado.className = "resultado-dados";
  resultado.setAttribute("aria-live", "polite");

  let rolando = false;
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao-rolar";
  botao.textContent = "Rolar dados";
  botao.addEventListener("click", () => {
    if (rolando || !podeRolar()) {
      return;
    }

    rolando = true;
    botao.disabled = true;
    resultado.textContent = "";
    const rolagem = rolarDados();
    Promise.all([
      animarDado(primeiroDado, rolagem.primeiro, DURACAO_DO_PRIMEIRO, 1),
      animarDado(segundoDado, rolagem.segundo, DURACAO_DO_SEGUNDO, -1),
    ]).then(async () => {
      resultado.textContent = String(rolagem.total);
      try {
        await aoRolar(rolagem);
      } finally {
        rolando = false;
        botao.disabled = false;
      }
    });
  });

  area.append(bandeja, resultado, botao);
  return area;
}

function criarDado() {
  const dado = document.createElement("div");
  dado.className = "dado";
  dado.setAttribute("aria-label", "Dado");
  for (let posicao = 0; posicao < 9; posicao += 1) {
    dado.appendChild(document.createElement("span"));
  }
  return dado;
}

function mostrarValor(dado, valor) {
  const pontos = PONTOS_POR_FACE[valor] ?? [];
  [...dado.children].forEach((celula, posicao) => {
    celula.className = pontos.includes(posicao) ? "pip" : "";
  });
  dado.dataset.valor = String(valor);
  dado.setAttribute("aria-label", `Dado mostrando ${valor}`);
}

function animarDado(dado, valorFinal, duracao, sentido) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    mostrarValor(dado, valorFinal);
    return Promise.resolve();
  }

  const movimento = dado.animate(quadrosDoBalanco(sentido), {
    duration: duracao,
    easing: "linear",
    fill: "forwards",
  });

  return Promise.all([movimento.finished, trocarPontos(dado, valorFinal, duracao)]).then(() => {
    movimento.cancel();
    dado.style.transform = "";
  });
}

function quadrosDoBalanco(sentido) {
  const giro = (graus) => `translateY(0) rotate(${sentido * graus}deg)`;
  return [
    { transform: giro(0) },
    { transform: `translateY(-7px) rotate(${sentido * -16}deg)`, offset: 0.28 },
    { transform: `translateY(-2px) rotate(${sentido * 11}deg)`, offset: 0.58 },
    { transform: `translateY(0) rotate(${sentido * -4}deg)`, offset: 0.82 },
    { transform: giro(0) },
  ];
}

function trocarPontos(dado, valorFinal, duracao) {
  const esperas = ritmo(TROCAS, duracao);
  let atual = Number(dado.dataset.valor) || 1;

  return new Promise((resolve) => {
    let passo = 0;
    const trocar = () => {
      const ultimo = passo === TROCAS - 1;
      atual = ultimo ? valorFinal : outraFace(atual, valorFinal);
      mostrarValor(dado, atual);
      passo += 1;
      if (ultimo) {
        resolve();
        return;
      }
      window.setTimeout(trocar, esperas[passo]);
    };
    window.setTimeout(trocar, esperas[0]);
  });
}

function ritmo(trocas, duracao) {
  const pesos = Array.from({ length: trocas }, (_, indice) => 1 + indice * indice);
  const soma = pesos.reduce((total, peso) => total + peso, 0);
  return pesos.map((peso) => Math.round((peso / soma) * duracao));
}

function outraFace(atual, reservado) {
  let valor = atual;
  while (valor === atual || valor === reservado) {
    valor = sortearFace();
  }
  return valor;
}

function rolarDados() {
  const primeiro = sortearFace();
  const segundo = sortearFace();
  return { primeiro, segundo, total: primeiro + segundo };
}

function sortearFace() {
  return Math.floor(Math.random() * 6) + 1;
}
