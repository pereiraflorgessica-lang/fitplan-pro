import {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback
} from 'react';

import {
  AUTH_VIA_API,
  EVENTO_SESSAO_EXPIRADA,
  autenticarUsuario,
  obterToken,
  salvarToken,
  limparToken
} from './services/api';

const AuthContext = createContext();

const USUARIOS_KEY = 'fitplan_usuarios';
const USUARIO_LOGADO_KEY = 'fitplan_user';

const usuariosIniciais = [
  {
    id: 1,
    nome: 'Administrador FitPlan',
    email: 'admin@fitplan.com',
    senha: '12345678',
    funcao: 'Administrador',
    status: 'Ativo'
  }
];

// Rotas restritas por perfil. Rotas fora desta lista aceitam qualquer
// usuário autenticado.
const PERMISSOES = {
  '/usuarios': ['Administrador']
};

export function podeAcessar(usuario, rota) {
  const caminho = rota.toLowerCase().replace(/\/+$/, '');
  const perfis = PERMISSOES[caminho];

  return !perfis || perfis.includes(usuario?.funcao);
}

export function rotaInicial(usuario) {
  return podeAcessar(usuario, '/usuarios')
    ? '/usuarios'
    : '/planilhas';
}

// Converte perfis no padrão do Spring (ex.: ROLE_ADMIN) para os do front-end.
function normalizarFuncao(funcao) {
  const chave = String(funcao).toUpperCase().replace(/^ROLE_/, '');

  if (chave === 'ADMIN' || chave === 'ADMINISTRADOR') {
    return 'Administrador';
  }

  if (chave === 'ALUNO') {
    return 'Aluno';
  }

  return funcao;
}

function lerJSON(chave) {
  try {
    return JSON.parse(localStorage.getItem(chave));
  } catch {
    return null;
  }
}

function lerUsuarios() {
  const usuariosSalvos = lerJSON(USUARIOS_KEY);

  if (Array.isArray(usuariosSalvos)) {
    return usuariosSalvos;
  }

  localStorage.setItem(
    USUARIOS_KEY,
    JSON.stringify(usuariosIniciais)
  );

  return usuariosIniciais;
}

function lerSessao() {
  const sessao = lerJSON(USUARIO_LOGADO_KEY);

  if (!sessao?.email) {
    return null;
  }

  // No modo API, uma sessão sem token não é válida.
  if (AUTH_VIA_API && !obterToken()) {
    return null;
  }

  return sessao;
}

export function AuthProvider({ children }) {
  // Leitura já na primeira renderização: evita que a rota privada
  // redirecione para o login ao atualizar a página (F5).
  const [user, setUser] = useState(lerSessao);
  const [usuarios, setUsuarios] = useState(lerUsuarios);
  // null | 'login' | 'logout' | 'expirada'
  const [aviso, setAviso] = useState(null);

  const salvarUsuarios = (lista) => {
    setUsuarios(lista);
    localStorage.setItem(USUARIOS_KEY, JSON.stringify(lista));
  };

  const iniciarSessao = (usuarioSessao) => {
    localStorage.setItem(
      USUARIO_LOGADO_KEY,
      JSON.stringify(usuarioSessao)
    );
    setUser(usuarioSessao);
    setAviso('login');
  };

  const encerrarSessao = useCallback((motivo) => {
    localStorage.removeItem(USUARIO_LOGADO_KEY);
    limparToken();
    setUser(null);
    setAviso(motivo);
  }, []);

  const limparAviso = useCallback(() => setAviso(null), []);

  useEffect(() => {
    const aoExpirar = () => encerrarSessao('expirada');

    // Sincroniza login, logout e cadastro entre abas.
    const aoMudarArmazenamento = (evento) => {
      if (evento.key === USUARIO_LOGADO_KEY || evento.key === null) {
        setUser(lerSessao());
      }

      if (evento.key === USUARIOS_KEY || evento.key === null) {
        setUsuarios(lerUsuarios());
      }
    };

    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    window.addEventListener('storage', aoMudarArmazenamento);

    return () => {
      window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
      window.removeEventListener('storage', aoMudarArmazenamento);
    };
  }, [encerrarSessao]);

  const loginPelaApi = async (email, password) => {
    try {
      const { token, usuario } = await autenticarUsuario(
        email,
        password
      );

      const inativo =
        usuario.status &&
        String(usuario.status).toLowerCase() !== 'ativo';

      if (inativo) {
        return {
          sucesso: false,
          mensagem: 'Este usuário está inativo.'
        };
      }

      salvarToken(token);
      iniciarSessao({
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        funcao: normalizarFuncao(usuario.funcao)
      });

      return { sucesso: true };
    } catch (erro) {
      return {
        sucesso: false,
        mensagem: erro.message
      };
    }
  };

  const loginLocal = (email, password) => {
    const usuarioEncontrado = usuarios.find(
      (usuario) =>
        usuario.email.toLowerCase() === email.toLowerCase() &&
        usuario.senha === password
    );

    if (!usuarioEncontrado) {
      return {
        sucesso: false,
        mensagem: 'E-mail ou senha incorretos.'
      };
    }

    if (usuarioEncontrado.status !== 'Ativo') {
      return {
        sucesso: false,
        mensagem: 'Este usuário está inativo.'
      };
    }

    iniciarSessao({
      id: usuarioEncontrado.id,
      nome: usuarioEncontrado.nome,
      email: usuarioEncontrado.email,
      funcao: usuarioEncontrado.funcao
    });

    return {
      sucesso: true
    };
  };

  // Agora é assíncrona: use "await login(email, senha)".
  const login = async (email, password) => {
    const emailLimpo = email.trim();

    return AUTH_VIA_API
      ? loginPelaApi(emailLimpo, password)
      : loginLocal(emailLimpo, password);
  };

  const cadastrarAluno = ({
    nome,
    email,
    telefone,
    nascimento,
    sexo,
    senha,
    objetivo
  }) => {
    const emailExiste = usuarios.some(
      (usuario) =>
        usuario.email.toLowerCase() === email.toLowerCase()
    );

    if (emailExiste) {
      return {
        sucesso: false,
        mensagem: 'Este e-mail já está cadastrado.'
      };
    }

    const novoUsuario = {
      id: Date.now(),
      nome,
      email,
      telefone,
      nascimento,
      sexo,
      senha,
      objetivo,
      funcao: 'Aluno',
      status: 'Ativo'
    };

    salvarUsuarios([...usuarios, novoUsuario]);

    return {
      sucesso: true,
      usuario: novoUsuario
    };
  };

  const recuperarSenha = (email, novaSenha) => {
    const usuarioExiste = usuarios.find(
      (usuario) =>
        usuario.email.toLowerCase() === email.toLowerCase()
    );

    if (!usuarioExiste) {
      return {
        sucesso: false,
        mensagem: 'Não encontramos uma conta com este e-mail.'
      };
    }

    const usuariosAtualizados = usuarios.map((usuario) =>
      usuario.id === usuarioExiste.id
        ? { ...usuario, senha: novaSenha }
        : usuario
    );

    salvarUsuarios(usuariosAtualizados);

    return {
      sucesso: true,
      mensagem: 'Senha alterada com sucesso.'
    };
  };

  const adicionarUsuario = (dados) => {
    const emailExiste = usuarios.some(
      (usuario) =>
        usuario.email.toLowerCase() === dados.email.toLowerCase()
    );

    if (emailExiste) {
      return {
        sucesso: false,
        mensagem: 'Este e-mail já está cadastrado.'
      };
    }

    const novoUsuario = {
      id: Date.now(),
      ...dados,
      status: 'Ativo'
    };

    salvarUsuarios([...usuarios, novoUsuario]);

    return {
      sucesso: true
    };
  };

  const excluirUsuario = (id) => {
    const usuariosAtualizados = usuarios.filter(
      (usuario) => usuario.id !== id
    );

    salvarUsuarios(usuariosAtualizados);

    // No modo local, quem exclui a própria conta é desconectado.
    if (!AUTH_VIA_API && user?.id === id) {
      encerrarSessao('logout');
    }
  };

  const logout = () => encerrarSessao('logout');

  return (
    <AuthContext.Provider
      value={{
        user,
        usuarios,
        aviso,
        limparAviso,
        login,
        logout,
        cadastrarAluno,
        recuperarSenha,
        adicionarUsuario,
        excluirUsuario
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);