import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Cadastro() {
  const navigate = useNavigate();
  const { cadastrarAluno } = useAuth();

  const [formulario, setFormulario] = useState({
    nome: '',
    email: '',
    telefone: '',
    nascimento: '',
    sexo: '',
    senha: '',
    confirmarSenha: '',
    objetivo: ''
  });

  const [erro, setErro] = useState('');

  const handleChange = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErro('');

    if (formulario.senha.length < 8) {
      setErro('A senha deve possuir no mínimo 8 caracteres.');
      return;
    }

    if (formulario.senha !== formulario.confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }

    const resultado = cadastrarAluno(formulario);

    if (!resultado.sucesso) {
      setErro(resultado.mensagem);
      return;
    }

    alert('Conta criada com sucesso!');

    navigate('/');
  };

  return (
    <div className="auth-page">

      <div className="auth-card cadastro-card">

        <div className="auth-logo">
          <span>✣</span>
          FitPlan <strong>Pro</strong>
        </div>

        <p className="auth-subtitle">
          Cadastro de Aluno
        </p>

        <Link to="/" className="back-link">
          ← Voltar
        </Link>

        {erro && (
          <div className="error-message">
            {erro}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="auth-form"
        >

          <div className="form-group">
            <label>Nome completo</label>
            <input
              name="nome"
              type="text"
              placeholder="Seu nome completo"
              value={formulario.nome}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>E-mail</label>
            <input
              name="email"
              type="email"
              placeholder="seu@email.com"
              value={formulario.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Telefone</label>
            <input
              name="telefone"
              type="tel"
              placeholder="(00) 00000-0000"
              value={formulario.telefone}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">

            <div className="form-group">
              <label>Data de nascimento</label>
              <input
                name="nascimento"
                type="date"
                value={formulario.nascimento}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Sexo</label>

              <select
                name="sexo"
                value={formulario.sexo}
                onChange={handleChange}
                required
              >
                <option value="">
                  Selecione
                </option>
                <option value="Feminino">
                  Feminino
                </option>
                <option value="Masculino">
                  Masculino
                </option>
                <option value="Outro">
                  Outro
                </option>
              </select>
            </div>

          </div>

          <div className="form-group">
            <label>Senha</label>

            <input
              name="senha"
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={formulario.senha}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Confirmar senha</label>

            <input
              name="confirmarSenha"
              type="password"
              placeholder="Digite a senha novamente"
              value={formulario.confirmarSenha}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Objetivo principal</label>

            <select
              name="objetivo"
              value={formulario.objetivo}
              onChange={handleChange}
              required
            >
              <option value="">
                Selecione seu objetivo
              </option>
              <option value="Hipertrofia">
                Hipertrofia
              </option>
              <option value="Emagrecimento">
                Emagrecimento
              </option>
              <option value="Condicionamento físico">
                Condicionamento físico
              </option>
              <option value="Saúde e qualidade de vida">
                Saúde e qualidade de vida
              </option>
            </select>
          </div>

          <button
            type="submit"
            className="primary-button"
          >
            Criar conta
          </button>

        </form>

      </div>

    </div>
  );
}