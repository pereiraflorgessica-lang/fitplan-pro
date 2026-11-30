// US03 (mídias) e US05 (prazo da planilha).
// O contrato JSON atual de /api/planilhas não tem esses campos, então os dados
// ficam no localStorage deste navegador até o back-end passar a suportá-los.

const CHAVE = 'fitplan_planilhas_extras';

export const DIAS_DE_AVISO = 7;

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/* =========================
   ARMAZENAMENTO
========================= */

export function lerExtras() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE) || '{}');

    return dados && typeof dados === 'object' && !Array.isArray(dados)
      ? dados
      : {};
  } catch {
    return {};
  }
}

// Retorna false se o navegador não permitir gravar.
export function gravarExtras(extras) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(extras));
    return true;
  } catch {
    return false;
  }
}

/* =========================
   US05 - PRAZO
========================= */

// Aceita "AAAA-MM-DD" (com ou sem horário) e cria a data no fuso local.
export function lerData(valor) {
  if (typeof valor !== 'string') return null;

  const partes = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!partes) return null;

  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const data = new Date(ano, mes - 1, dia);

  const dataValida =
    data.getFullYear() === ano &&
    data.getMonth() === mes - 1 &&
    data.getDate() === dia;

  return dataValida ? data : null;
}

export function paraDataISO(data) {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return data.getFullYear() + '-' + mes + '-' + dia;
}

// A data enviada pela API tem prioridade sobre a data definida no navegador.
export function obterVencimento(planilha, extra) {
  const dataApi =
    lerData(planilha?.dataVencimento) || lerData(planilha?.dataValidade);

  if (dataApi) {
    return { data: dataApi, origem: 'api' };
  }

  const inicio = lerData(planilha?.dataInicio);
  const duracao = Number(planilha?.duracaoDias);

  if (inicio && Number.isInteger(duracao) && duracao > 0) {
    inicio.setDate(inicio.getDate() + duracao);
    return { data: inicio, origem: 'api' };
  }

  const dataLocal = lerData(extra?.vencimento);

  return dataLocal ? { data: dataLocal, origem: 'local' } : null;
}

function plural(quantidade) {
  return quantidade === 1 ? '1 dia' : quantidade + ' dias';
}

export function situacaoPrazo(vencimento, hoje = new Date()) {
  if (!vencimento) return null;

  const { data } = vencimento;

  // Date.UTC evita erros de contagem causados por mudança de horário.
  const dias = Math.round(
    (Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) -
      Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) /
      MS_POR_DIA
  );

  if (dias < 0) {
    return { tipo: 'vencida', dias, texto: 'Vencida há ' + plural(-dias) };
  }

  if (dias === 0) {
    return { tipo: 'proxima', dias, texto: 'Vence hoje' };
  }

  if (dias <= DIAS_DE_AVISO) {
    return { tipo: 'proxima', dias, texto: 'Vence em ' + plural(dias) };
  }

  return {
    tipo: 'em-dia',
    dias,
    texto: 'Válida até ' + data.toLocaleDateString('pt-BR')
  };
}

/* =========================
   US03 - MÍDIAS
========================= */

function idYoutube(url) {
  const host = url.hostname.replace(/^(www\.|m\.)/, '');
  let id = null;

  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id =
      url.pathname === '/watch'
        ? url.searchParams.get('v')
        : url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
  }

  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

// Tipos: "vazia", "invalida", "imagem", "video", "incorporado" ou "link".
export function analisarMidia(endereco) {
  const texto = String(endereco || '').trim();

  if (!texto) return { tipo: 'vazia' };

  // Aceita http(s) ou um arquivo da pasta public (ex.: /midias/agacho.gif).
  const ehCaminhoLocal = texto.startsWith('/') && !texto.startsWith('//');

  if (!ehCaminhoLocal && !/^https?:\/\//i.test(texto)) {
    return { tipo: 'invalida' };
  }

  let url;

  try {
    url = new URL(texto, window.location.origin);
  } catch {
    return { tipo: 'invalida' };
  }

  const youtube = idYoutube(url);

  if (youtube) {
    return {
      tipo: 'incorporado',
      src: 'https://www.youtube.com/embed/' + youtube,
      original: url.href
    };
  }

  const host = url.hostname.replace(/^www\./, '');
  const vimeo =
    host === 'vimeo.com'
      ? url.pathname.match(/^\/(\d+)(?:\/([\da-z]+))?\/?$/i)
      : null;

  if (vimeo) {
    const hash = vimeo[2] || url.searchParams.get('h');

    return {
      tipo: 'incorporado',
      src:
        'https://player.vimeo.com/video/' + vimeo[1] +
        (hash ? '?h=' + encodeURIComponent(hash) : ''),
      original: url.href
    };
  }

  if (/\.(gif|webp|png|jpe?g)$/i.test(url.pathname)) {
    return { tipo: 'imagem', src: url.href, original: url.href };
  }

  if (/\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(url.pathname)) {
    return { tipo: 'video', src: url.href, original: url.href };
  }

  return { tipo: 'link', original: url.href };
}
