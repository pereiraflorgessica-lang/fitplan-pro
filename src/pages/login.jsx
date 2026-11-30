import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth, podeAcessar, rotaInicial } from '../AuthContext';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ESTILO_ERRO_CAMPO = {
  color: '#dc2626',
  fontSize: '0.85rem'
};

const ESTILO_SUCESSO = {
  color: '#166534',
  backgroundColor: '#dcfce7',
  padding: '10px 12px',
  borderRadius: '8px'
};

function validar(email, password) {
  const erros = {};

  if (!email.trim()) {
    erros.email = 'Informe seu e-mail.';
  } else if (!EMAIL_VALIDO.test(email.trim())) {
    erros.email = 'Informe um e-mail válido.';
  }

  if (!password) {
    erros.password = 'Informe sua senha.';
  }

  return erros;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState('');
  const [errosCampos, setErrosCampos] = useState({});
  const [carregando, setCarregando] = useState(false);

  const { user, login, aviso, limparAviso } = useAuth();
  const location = useLocation();

  // Usuário autenticado (agora ou antes) não fica na tela de login.
  if (user) {
    const origem = location.state?.from;
    const destino =
      origem && podeAcessar(user, origem.pathname)
        ? origem
        : rotaInicial(user);

    return <Navigate to={destino} replace />;
  }

  const alterarCampo = (campo, definirValor) => (e) => {
    definirValor(e.target.value);
    setErro('');
    setErrosCampos((atuais) => ({ ...atuais, [campo]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (carregando) {
      return;
    }

    setErro('');
    limparAviso();

    const erros = validar(email, password);
    setErrosCampos(erros);

    if (Object.keys(erros).length > 0) {
      return;
    }

    setCarregando(true);

    try {
      const resultado = await login(email, password);

      if (!resultado.sucesso) {
        setErro(resultado.mensagem);
      }
    } catch {
      setErro('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="auth-page">

      <div className="auth-card">

        <div className="auth-logo">
          <span>✣</span>
          FitPlan <strong>Pro</strong>
        </div>

        <p className="auth-subtitle">
          Acesse sua conta
        </p>

        <Link to="/" className="back-link">
          ← Voltar
        </Link>

        {aviso === 'logout' && (
          <div
            className="success-message"
            style={ESTILO_SUCESSO}
            role="status"
          >
            Você saiu da sua conta.
          </div>
        )}

        {aviso === 'expirada' && (
          <div className="error-message" role="alert">
            Sua sessão expirou. Entre novamente.
          </div>
        )}

        {erro && (
          <div className="error-message" role="alert">
            {erro}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="auth-form"
          noValidate
        >

          <div className="form-group">
            <label htmlFor="login-email">E-mail</label>

            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
              value={email}
              onChange={alterarCampo('email', setEmail)}
              disabled={carregando}
              aria-invalid={Boolean(errosCampos.email)}
              aria-describedby={
                errosCampos.email ? 'erro-email' : undefined
              }
              required
            />

            {errosCampos.email && (
              <small id="erro-email" style={ESTILO_ERRO_CAMPO}>
                {errosCampos.email}
              </small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-senha">Senha</label>

            <input
              id="login-senha"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={alterarCampo('password', setPassword)}
              disabled={carregando}
              aria-invalid={Boolean(errosCampos.password)}
              aria-describedby={
                errosCampos.password ? 'erro-senha' : undefined
              }
              required
            />

            {errosCampos.password && (
              <small id="erro-senha" style={ESTILO_ERRO_CAMPO}>
                {errosCampos.password}
              </small>
            )}
          </div>

          <button
            type="submit"
            className="primary-button"
            disabled={carregando}
            aria-busy={carregando}
          >
            {carregando ? 'Entrando...' : 'Entrar como Aluno'}
          </button>

        </form>

        <Link
          to="/recuperar-senha"
          className="forgot-link"
        >
          Esqueci minha senha
        </Link>

        <p className="register-text">
          Não tem uma conta?{' '}
          <Link to="/cadastro">
            Cadastre-se
          </Link>
        </p>

      </div>

    </div>
  );
}