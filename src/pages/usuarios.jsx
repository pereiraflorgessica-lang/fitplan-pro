import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function Usuarios() {
  const {
    usuarios,
    adicionarUsuario,
    excluirUsuario
  } = useAuth();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [funcao, setFuncao] = useState('Aluno');
  const [erro, setErro] = useState('');

  const handleCadastrar = (e) => {
    e.preventDefault();

    setErro('');

    if (!nome || !email) {
      return;
    }

    const resultado = adicionarUsuario({
      nome,
      email,
      funcao,
      senha: '12345678'
    });

    if (!resultado.sucesso) {
      setErro(resultado.mensagem);
      return;
    }

    setNome('');
    setEmail('');
    setFuncao('Aluno');

    alert('Usuário cadastrado com sucesso!');
  };

  const handleExcluir = (id) => {
    if (
      window.confirm(
        'Deseja realmente excluir este usuário?'
      )
    ) {
      excluirUsuario(id);
    }
  };

  return (
    <div className="page-container">

      <h1>Gerenciamento de Usuários</h1>

      <p className="subtitle">
        Cadastre e acompanhe instrutores e alunos
        cadastrados no FitPlan Pro.
      </p>

      <div className="card form-card">

        <h2>Cadastrar Novo Usuário</h2>

        {erro && (
          <div className="error-message">
            {erro}
          </div>
        )}

        <form
          onSubmit={handleCadastrar}
          className="inline-form"
        >

          <input
            type="text"
            placeholder="Nome completo"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <select
            value={funcao}
            onChange={(e) => setFuncao(e.target.value)}
          >
            <option value="Aluno">
              Aluno
            </option>

            <option value="Instrutor">
              Instrutor
            </option>

            <option value="Administrador">
              Administrador
            </option>
          </select>

          <button
            type="submit"
            className="primary-button"
          >
            Adicionar
          </button>

        </form>

      </div>

      <div className="card">

        <div className="section-heading">
          <div>
            <h2>Usuários cadastrados</h2>
            <p>
              {usuarios.length} usuário(s)
            </p>
          </div>
        </div>

        <div className="table-wrapper">

          <table className="data-table">

            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Função</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>

            <tbody>

              {usuarios.map((usuario) => (

                <tr key={usuario.id}>

                  <td>
                    <strong>{usuario.nome}</strong>
                  </td>

                  <td>
                    {usuario.email}
                  </td>

                  <td>
                    {usuario.funcao}
                  </td>

                  <td>
                    <span className="status-active">
                      {usuario.status}
                    </span>
                  </td>

                  <td>
                    <button
                      className="delete-button"
                      onClick={() =>
                        handleExcluir(usuario.id)
                      }
                    >
                      Excluir
                    </button>
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
}