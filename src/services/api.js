const API_URL =
  import.meta.env.VITE_API_URL || 'http://192.168.0.112:8080';

// Autenticação pelo back-end: ative com VITE_AUTH_VIA_API=true no .env.local.
// Desativada, o login continua usando os usuários salvos no localStorage.
export const AUTH_VIA_API =
  import.meta.env.VITE_AUTH_VIA_API === 'true';

// Confira estes valores com o back-end.
const LOGIN_ENDPOINT = '/api/auth/login';
const TEMPO_LIMITE_LOGIN_MS = 15000;

const TOKEN_KEY = 'fitplan_token';

export const EVENTO_SESSAO_EXPIRADA = 'fitplan:sessao-expirada';

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
  }
}

export function obterToken() {
  return AUTH_VIA_API ? localStorage.getItem(TOKEN_KEY) : null;
}

export function salvarToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function limparToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Use esta função em todas as chamadas protegidas da API.
export async function apiFetch(caminho, opcoes = {}) {
  const { headers, ...restante } = opcoes;
  const token = obterToken();
  const cabecalhos = new Headers(headers);

  if (token) {
    cabecalhos.set('Authorization', 'Bearer ' + token);
  }

  if (
    typeof restante.body === 'string' &&
    !cabecalhos.has('Content-Type')
  ) {
    cabecalhos.set('Content-Type', 'application/json');
  }

  const resposta = await fetch(API_URL + caminho, {
    ...restante,
    headers: cabecalhos
  });

  // 401: token inválido ou expirado. Encerra a sessão somente se o token
  // recusado ainda for o atual (ignora respostas atrasadas de outra sessão).
  if (resposta.status === 401 && token && token === obterToken()) {
    limparToken();
    window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
  }

  return resposta;
}

function mensagemErroLogin(status) {
  if (status === 400 || status === 401) {
    return 'E-mail ou senha incorretos.';
  }

  if (status === 403) {
    return 'Acesso negado. Verifique o e-mail, a senha e se o usuário está ativo.';
  }

  if (status === 404) {
    return 'Serviço de autenticação não encontrado (HTTP 404).';
  }

  if (status >= 500) {
    return 'Erro no servidor (HTTP ' + status + '). Tente novamente em instantes.';
  }

  return 'Não foi possível entrar (HTTP ' + status + ').';
}

export async function autenticarUsuario(email, senha) {
  const controlador = new AbortController();
  const temporizador = setTimeout(
    () => controlador.abort(),
    TEMPO_LIMITE_LOGIN_MS
  );

  let resposta;
  let dados = null;

  try {
    // fetch direto: o login não envia token nem dispara "sessão expirada".
    resposta = await fetch(API_URL + LOGIN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
      signal: controlador.signal
    });

    if (resposta.ok) {
      dados = await resposta.json().catch(() => null);
    }
  } catch {
    throw new ErroApi(
      controlador.signal.aborted
        ? 'O servidor demorou para responder. Tente novamente.'
        : 'Não foi possível conectar ao servidor. Verifique sua conexão.'
    );
  } finally {
    clearTimeout(temporizador);
  }

  if (!resposta.ok) {
    throw new ErroApi(
      mensagemErroLogin(resposta.status),
      resposta.status
    );
  }

  // Formato esperado:
  // { "token": "...", "usuario": { "id", "nome", "email", "funcao", "status" } }
  const token = dados?.token || dados?.accessToken;
  const usuario = dados?.usuario || dados?.user || dados;
  const funcao = usuario?.funcao || usuario?.perfil || usuario?.role;

  if (!token || !funcao) {
    throw new ErroApi(
      'Resposta de login inválida: a API deve retornar o token e o perfil do usuário.',
      resposta.status
    );
  }

  return {
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome || email,
      email: usuario.email || email,
      funcao,
      status: usuario.status
    }
  };
}

export async function listarPlanilhas() {
  const resposta = await apiFetch('/api/planilhas');

  if (!resposta.ok) {
    if (resposta.status === 401) {
      throw new ErroApi(
        'Não autorizado. Faça login novamente (HTTP 401).',
        401
      );
    }

    if (resposta.status === 403) {
      throw new ErroApi(
        'Você não tem permissão para ver as planilhas (HTTP 403).',
        403
      );
    }

    throw new ErroApi(
      'Erro ao buscar planilhas: HTTP ' + resposta.status,
      resposta.status
    );
  }

  const dados = await resposta.json();

  if (!Array.isArray(dados)) {
    throw new Error(
      'A API não retornou uma lista de planilhas.'
    );
  }

  return dados;
}
