import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function RecuperarSenha() {
  const { recuperarSenha } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();

    setErro('');
    setSucesso('');

    if (novaSenha.length < 8) {
      setErro('A nova senha deve possuir no mínimo 8 caracteres.');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }

    const resultado = recuperarSenha(
      email,
      novaSenha
    );

    if (!resultado.sucesso) {
      setErro(resultado.mensagem);
      return;
    }

    setSucesso(resultado.mensagem);

    setTimeout(() => {
      navigate('/');
    }, 1500);
  };

  return (
    <div className="auth-page">

      <div className="auth-card">

        <div className="auth-logo">
          <span>✣</span>
          FitPlan <strong>Pro</strong>
        </div>

        <p className="auth-subtitle">
          Recuperação de senha
        </p>

        <Link to="/" className="back-link">
          ← Voltar para o login
        </Link>

        <p className="recovery-description">
          Informe seu e-mail e crie uma nova senha
          para acessar sua conta.
        </p>

        {erro && (
          <div className="error-message">
            {erro}
          </div>
        )}

        {sucesso && (
          <div className="success-message">
            {sucesso}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="auth-form"
        >

          <div className="form-group">
            <label>E-mail</label>

            <input
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Nova senha</label>

            <input
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Confirmar nova senha</label>

            <input
              type="password"
              placeholder="Digite novamente"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="primary-button"
          >
            Alterar senha
          </button>

        </form>

      </div>

    </div>
  );
}