const MILISSEGUNDOS_POR_CASA = 420;

export function deslocarPeao(peao, casas, obterCasa) {
  const destinos = casas.map((indice) => obterCasa(indice)).filter(Boolean);
  if (destinos.length === 0) {
    return Promise.resolve();
  }

  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduzir || !peao.isConnected) {
    destinos[destinos.length - 1].appendChild(peao);
    return Promise.resolve();
  }

  return deslizar(peao, destinos);
}

function deslizar(peao, casas) {
  const retangulo = peao.getBoundingClientRect();
  const origem = {
    x: retangulo.left + retangulo.width / 2,
    y: retangulo.top + retangulo.height / 2,
  };
  const pontos = [origem, ...casas.map(pontoDaCasa)];
  const duracao = 220 + (pontos.length - 1) * MILISSEGUNDOS_POR_CASA;
  const quantidadeDeQuadros = 28;
  const quadros = [];

  for (let passo = 0; passo <= quantidadeDeQuadros; passo += 1) {
    const progresso = curva(passo / quantidadeDeQuadros);
    const lugar = lugarNoCaminho(pontos, progresso);
    quadros.push({
      transform: `translate(calc(-50% + ${lugar.x - origem.x}px), calc(-50% + ${lugar.y - origem.y}px))`,
    });
  }

  peao.classList.add("peao-desliza");
  const animacao = peao.animate(quadros, {
    duration: duracao,
    easing: "linear",
    fill: "forwards",
  });

  return animacao.finished.then(() => {
    const destino = casas[casas.length - 1];
    animacao.cancel();
    peao.classList.remove("peao-desliza");
    peao.style.transform = "";
    destino.appendChild(peao);
  });
}

function pontoDaCasa(casa) {
  const retangulo = casa.getBoundingClientRect();
  return {
    x: retangulo.left + retangulo.width / 2,
    y: retangulo.top + retangulo.height * 0.58,
  };
}

function lugarNoCaminho(pontos, progresso) {
  const escala = progresso * (pontos.length - 1);
  const indice = Math.min(Math.floor(escala), pontos.length - 2);
  const local = escala - indice;
  const origem = pontos[indice];
  const destino = pontos[indice + 1];
  return {
    x: origem.x + (destino.x - origem.x) * local,
    y: origem.y + (destino.y - origem.y) * local,
  };
}

function curva(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function criarPeao() {
  const peao = document.createElement("div");
  peao.className = "peao";
  peao.setAttribute("aria-label", "Peão na casa 1");

  const dica = document.createElement("span");
  dica.className = "peao-dica";
  dica.hidden = true;

  const imagem = document.createElement("img");
  imagem.alt = "";
  imagem.src = "img/peao.png";

  peao.append(dica, imagem);
  return peao;
}

export function atualizarDicaDoPeao(peao, mes) {
  const dica = peao.querySelector(".peao-dica");
  dica.textContent = mes ?? "";
  dica.hidden = !mes;
}
