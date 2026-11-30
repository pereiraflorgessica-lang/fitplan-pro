import { useEffect, useState } from 'react';
import { apiFetch, listarPlanilhas } from '../services/api';
import ModalExtrasPlanilha from '../components/ModalExtrasPlanilha';
import {
  analisarMidia,
  gravarExtras,
  lerExtras,
  obterVencimento,
  situacaoPrazo
} from '../services/extrasPlanilha';

const ENDPOINT_PLANILHAS = '/api/planilhas';

const formularioInicial = {
  titulo: '',
  foco: '',
  nivel: 'Iniciante',
  genero: 'Todos',
  exercicios: ''
};

export default function Planilhas() {
  const [planilhas, setPlanilhas] = useState([]);
  const [editando, setEditando] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const [formulario, setFormulario] = useState({ ...formularioInicial });

  // US03 e US05
  const [extras, setExtras] = useState(lerExtras);
  const [planilhaAberta, setPlanilhaAberta] = useState(null);

  async function carregarPlanilhas() {
    setCarregando(true);
    setErro('');
    try {
      const dados = await listarPlanilhas();

      if (!Array.isArray(dados)) {
        throw new Error('A API não retornou uma lista válida.');
      }

      setPlanilhas(dados);
    } catch (error) {
      console.error('Erro ao carregar planilhas:', error);
      setErro(
        'Não foi possível carregar as planilhas. Verifique se o backend está funcionando.'
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarPlanilhas();
  }, []);

  function handleChange(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  }

  function limparFormulario() {
    setFormulario({ ...formularioInicial });
    setEditando(null);
  }

  async function handleSubmit(evento) {
    evento.preventDefault();
    setErro('');
    setSucesso('');
    if (salvando) return;

    const quantidade = Number(formulario.exercicios || 0);

    if (!Number.isInteger(quantidade) || quantidade < 0) {
      setErro(
        'A quantidade de exercícios deve ser um número inteiro maior ou igual a zero.'
      );
      return;
    }

    if (!formulario.titulo.trim() || !formulario.foco.trim()) {
      setErro('Preencha o título e o foco da planilha.');
      return;
    }

    const dados = {
      titulo: formulario.titulo.trim(),
      foco: formulario.foco.trim(),
      nivel: formulario.nivel,
      genero: formulario.genero,
      exercicios: quantidade
    };

    setSalvando(true);

    try {
      const caminho =
        editando !== null
          ? ENDPOINT_PLANILHAS + '/' + editando
          : ENDPOINT_PLANILHAS;

      const resposta = await apiFetch(caminho, {
        method: editando !== null ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(dados)
      });

      if (!resposta.ok) {
        const detalhe = await resposta.text();
        throw new Error('Erro HTTP ' + resposta.status + ': ' + detalhe);
      }

      const estavaEditando = editando !== null;
      const atualizadas = await listarPlanilhas();

      if (!Array.isArray(atualizadas)) {
        throw new Error('A API não retornou uma lista válida após salvar.');
      }

      setPlanilhas(atualizadas);
      limparFormulario();

      setSucesso(
        estavaEditando
          ? 'Planilha atualizada com sucesso!'
          : 'Planilha criada com sucesso!'
      );
    } catch (error) {
      console.error('Erro ao salvar planilha:', error);
      setErro('Não foi possível concluir a operação. Verifique o Console (F12).');
    } finally {
      setSalvando(false);
    }
  }

  function editarPlanilha(planilha) {
    setErro('');
    setSucesso('');
    setEditando(planilha.id);

    setFormulario({
      titulo: planilha.titulo || '',
      foco: planilha.foco || '',
      nivel: planilha.nivel || 'Iniciante',
      genero: planilha.genero || 'Todos',
      exercicios: String(planilha.exercicios ?? 0)
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  async function excluirPlanilha(id) {
    const confirmar = window.confirm('Deseja realmente excluir esta planilha?');
    if (!confirmar) return;

    setErro('');
    setSucesso('');

    try {
      const resposta = await apiFetch(ENDPOINT_PLANILHAS + '/' + id, {
        method: 'DELETE'
      });

      if (!resposta.ok) {
        const detalhe = await resposta.text();
        throw new Error('Erro HTTP ' + resposta.status + ': ' + detalhe);
      }

      // Remove o prazo e as mídias da planilha excluída.
      const restantes = { ...lerExtras() };
      delete restantes[id];
      gravarExtras(restantes);
      setExtras(restantes);

      const atualizadas = await listarPlanilhas();

      if (!Array.isArray(atualizadas)) {
        throw new Error('A API não retornou uma lista válida após excluir.');
      }

      setPlanilhas(atualizadas);

      if (editando === id) {
        limparFormulario();
      }

      setSucesso('Planilha excluída com sucesso!');
    } catch (error) {
      console.error('Erro ao excluir planilha:', error);
      setErro('Não foi possível excluir a planilha. Verifique o Console (F12).');
    }
  }

  function abrirExtras(planilha) {
    setErro('');
    setSucesso('');
    setPlanilhaAberta(planilha);
  }

  function salvarExtras(dados) {
    const atualizados = { ...lerExtras(), [planilhaAberta.id]: dados };

    if (!gravarExtras(atualizados)) return false;

    setExtras(atualizados);
    setSucesso('Prazo e mídias salvos neste navegador.');
    return true;
  }

  // US05: situação do prazo de cada planilha.
  const prazos = new Map(
    planilhas.map((planilha) => [
      planilha.id,
      situacaoPrazo(obterVencimento(planilha, extras[planilha.id]))
    ])
  );

  const pendentes = planilhas
    .filter((planilha) => {
      const prazo = prazos.get(planilha.id);
      return prazo && prazo.tipo !== 'em-dia';
    })
    .sort((a, b) => prazos.get(a.id).dias - prazos.get(b.id).dias);

  const temVencida = pendentes.some(
    (planilha) => prazos.get(planilha.id).tipo === 'vencida'
  );

  return (
    <div className="page-container">
      <h1>Planilhas de Treino</h1>
      <p className="subtitle">
        Crie, edite e acompanhe as rotinas de treino dos alunos.
      </p>

      {erro && (
        <p role="alert" className="error-message">
          {erro}
        </p>
      )}

      {sucesso && (
        <p role="status" className="success-message">
          {sucesso}
        </p>
      )}

      {!carregando && pendentes.length > 0 && (
        <section
          role="status"
          className={'deadline-alert' + (temVencida ? ' is-expired' : '')}
        >
          <strong>
            ⚠️{' '}
            {pendentes.length === 1
              ? '1 planilha precisa de atualização'
              : pendentes.length + ' planilhas precisam de atualização'}
          </strong>
          <ul>
            {pendentes.map((planilha) => (
              <li key={planilha.id}>
                <span>
                  {planilha.titulo}: {prazos.get(planilha.id).texto}
                </span>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => abrirExtras(planilha)}
                >
                  Ver prazo
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="card form-card">
        <h2>{editando !== null ? 'Editar Planilha' : 'Criar Nova Planilha'}</h2>

        <form onSubmit={handleSubmit} className="planilha-form">
          <div className="form-group">
            <label htmlFor="titulo">Título da planilha</label>
            <input
              id="titulo"
              name="titulo"
              type="text"
              placeholder="Ex: Treino C"
              value={formulario.titulo}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="foco">Foco</label>
            <input
              id="foco"
              name="foco"
              type="text"
              placeholder="Ex: Costas e Bíceps"
              value={formulario.foco}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="nivel">Nível</label>
            <select
              id="nivel"
              name="nivel"
              value={formulario.nivel}
              onChange={handleChange}
            >
              <option value="Iniciante">Iniciante</option>
              <option value="Intermediário">Intermediário</option>
              <option value="Avançado">Avançado</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="genero">Gênero</label>
            <select
              id="genero"
              name="genero"
              value={formulario.genero}
              onChange={handleChange}
            >
              <option value="Todos">Todos</option>
              <option value="Feminino">Feminino</option>
              <option value="Masculino">Masculino</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="exercicios">Quantidade de exercícios</label>
            <input
              id="exercicios"
              name="exercicios"
              type="number"
              min="0"
              step="1"
              placeholder="Ex: 6"
              value={formulario.exercicios}
              onChange={handleChange}
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="primary-button"
              disabled={salvando}
            >
              {salvando
                ? 'Salvando...'
                : editando !== null
                  ? 'Salvar alterações'
                  : 'Adicionar planilha'}
            </button>

            {editando !== null && (
              <button
                type="button"
                className="secondary-button"
                onClick={limparFormulario}
                disabled={salvando}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {carregando ? (
        <p>Carregando planilhas...</p>
      ) : (
        <div className="planilhas-grid">
          {planilhas.map((planilha) => {
            const prazo = prazos.get(planilha.id);
            const midias = extras[planilha.id]?.midias;
            const totalMidias = Array.isArray(midias)
              ? midias
                  .slice(0, Number(planilha.exercicios) || 0)
                  .filter(
                    (midia) => analisarMidia(midia?.url).tipo !== 'vazia'
                  ).length
              : 0;

            return (
              <div className="card planilha-card" key={planilha.id}>
                <div className="planilha-header">
                  <span className="planilha-icon">🏋️</span>
                  <span className="level-badge">{planilha.nivel}</span>
                </div>

                <h2>{planilha.titulo}</h2>
                <p>Foco em {planilha.foco}</p>

                <div className="planilha-info">
                  <span>👤 {planilha.genero}</span>
                  <span>💪 {planilha.exercicios ?? 0} exercícios</span>
                  <span>
                    🎬{' '}
                    {totalMidias === 0
                      ? 'Sem mídia'
                      : totalMidias + ' com mídia'}
                  </span>
                </div>

                <p
                  className={'deadline-badge ' + (prazo ? prazo.tipo : 'sem-prazo')}
                >
                  📅 {prazo ? prazo.texto : 'Sem prazo definido'}
                </p>

                <button
                  type="button"
                  className="secondary-button extras-button"
                  onClick={() => abrirExtras(planilha)}
                >
                  Prazo e vídeos/GIFs
                </button>

                <div className="card-actions">
                  <button
                    type="button"
                    className="edit-button"
                    onClick={() => editarPlanilha(planilha)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => excluirPlanilha(planilha.id)}
                  >
                    Excluir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!carregando && planilhas.length === 0 && !erro && (
        <p>Nenhuma planilha cadastrada.</p>
      )}

      {planilhaAberta && (
        <ModalExtrasPlanilha
          key={planilhaAberta.id}
          planilha={planilhaAberta}
          extra={extras[planilhaAberta.id]}
          onSalvar={salvarExtras}
          onFechar={() => setPlanilhaAberta(null)}
        />
      )}
    </div>
  );
}
