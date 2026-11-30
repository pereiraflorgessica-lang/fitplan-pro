import { useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useLocation,
  Navigate
} from 'react-router-dom';

import {
  AuthProvider,
  useAuth,
  podeAcessar,
  rotaInicial
} from './AuthContext';

import Login from './pages/login';
import Cadastro from './pages/cadastro';
import RecuperarSenha from './pages/recuperar-senha';
import Usuarios from './pages/usuarios';
import Planilhas from './pages/planilhas';
import Avaliacao from './pages/avaliacao';

function PrivateRoute({ children }) {
  const { user, aviso } = useAuth();
  const location = useLocation();

  if (!user) {
    // Após "Sair", o próximo login não volta para a página anterior.
    const state =
      aviso === 'logout' ? undefined : { from: location };

    return <Navigate to="/" replace state={state} />;
  }

  if (!podeAcessar(user, location.pathname)) {
    return <Navigate to={rotaInicial(user)} replace />;
  }

  return children;
}

function AvisoLogin() {
  const { user, aviso, limparAviso } = useAuth();
  const visivel = Boolean(user) && aviso === 'login';

  useEffect(() => {
    if (!visivel) {
      return undefined;
    }

    const temporizador = setTimeout(limparAviso, 4000);

    return () => clearTimeout(temporizador);
  }, [visivel, limparAviso]);

  if (!visivel) {
    return null;
  }

  return (
    <div
      className="success-message"
      role="status"
      style={{
        color: '#166534',
        backgroundColor: '#dcfce7',
        padding: '10px 16px',
        textAlign: 'center'
      }}
    >
      Login realizado com sucesso. Bem-vindo(a), {user.nome}!
    </div>
  );
}

function Navigation() {
  const location = useLocation();
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const getLinkStyle = (path) => ({
    textDecoration: 'none',
    color:
      location.pathname === path
        ? '#2563eb'
        : '#64748b',
    fontWeight:
      location.pathname === path ? '700' : '500',
    padding: '8px 12px',
    borderRadius: '8px',
    backgroundColor:
      location.pathname === path
        ? '#eff6ff'
        : 'transparent'
  });

  return (
    <header className="main-header">
      <div className="header-content">

        <Link to={rotaInicial(user)} className="logo">
          <span className="logo-icon">✣</span>
          FitPlan <span>Pro</span>
        </Link>

        <nav className="main-nav">
          {podeAcessar(user, '/usuarios') && (
            <Link
              to="/usuarios"
              style={getLinkStyle('/usuarios')}
            >
              Usuários
            </Link>
          )}

          <Link
            to="/planilhas"
            style={getLinkStyle('/planilhas')}
          >
            Planilhas
          </Link>

          <Link
            to="/avaliacao"
            style={getLinkStyle('/avaliacao')}
          >
            Avaliação Física
          </Link>

          <button
            type="button"
            className="logout-button"
            onClick={logout}
          >
            Sair
          </button>
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Navigation />
        <AvisoLogin />

        <main>
          <Routes>

            <Route
              path="/"
              element={<Login />}
            />

            <Route
              path="/cadastro"
              element={<Cadastro />}
            />

            <Route
              path="/recuperar-senha"
              element={<RecuperarSenha />}
            />

            <Route
              path="/usuarios"
              element={
                <PrivateRoute>
                  <Usuarios />
                </PrivateRoute>
              }
            />

            <Route
              path="/planilhas"
              element={
                <PrivateRoute>
                  <Planilhas />
                </PrivateRoute>
              }
            />

            <Route
              path="/avaliacao"
              element={
                <PrivateRoute>
                  <Avaliacao />
                </PrivateRoute>
              }
            />

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>
        </main>
      </Router>
    </AuthProvider>
  );
}