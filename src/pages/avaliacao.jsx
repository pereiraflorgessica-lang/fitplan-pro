import { useEffect, useState } from 'react';
import SugestaoFoco from '../components/SugestaoFoco';

const AVALIACOES_KEY = 'fitplan_avaliacoes';

export default function Avaliacao() {
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [erroSalvar, setErroSalvar] = useState('');

  const [formulario, setFormulario] = useState({
    peso: '',
    altura: '',
    cintura: '',
    quadril: '',
    braco: '',
    coxa: '',
    dobraAbdominal: '',
    dobraTricipital: ''
  });

  const carregarAvaliacoes = () => {
    setCarregando(true);
    setErroCarga('');

    try {
      const salvas = localStorage.getItem(
        AVALIACOES_KEY
      );

      if (salvas) {
        const lista = JSON.parse(salvas);

        if (!Array.isArray(lista)) {
          throw new Error('O histórico salvo não é uma lista.');
        }

        setAvaliacoes(
          lista.filter(
            (item) => item && typeof item === 'object'
          )
        );
      }
    } catch (error) {
      console.error('Erro ao carregar avaliações:', error);
      setErroCarga(
        'Não foi possível ler o histórico de avaliações salvo neste navegador.'
      );
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarAvaliacoes();
  }, []);

  const salvarAvaliacoes = (lista) => {
    setErroSalvar('');

    try {
      localStorage.setItem(
        AVALIACOES_KEY,
        JSON.stringify(lista)
      );
    } catch (error) {
      console.error('Erro ao salvar avaliações:', error);
      setErroSalvar(
        'O navegador não permitiu salvar a alteração.'
      );
      return false;
    }

    setAvaliacoes(lista);
    return true;
  };

  const handleChange = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value
    });
  };

  const calcularIMC = (peso, altura) => {
    const pesoNumero = parseFloat(peso);
    const alturaMetros =
      parseFloat(altura) / 100;

    if (
      !pesoNumero ||
      !alturaMetros ||
      alturaMetros <= 0
    ) {
      return null;
    }

    return (
      pesoNumero /
      (alturaMetros * alturaMetros)
    ).toFixed(1);
  };

  const classificacaoIMC = (imc) => {
    if (!imc) return '';

    const valor = Number(imc);

    if (valor < 18.5) return 'Abaixo do peso';
    if (valor < 25) return 'Peso normal';
    if (valor < 30) return 'Sobrepeso';
    return 'Obesidade';
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Evita sobrescrever um histórico que não pôde ser lido.
    if (carregando || erroCarga) {
      return;
    }

    const imc = calcularIMC(
      formulario.peso,
      formulario.altura
    );

    if (!imc) {
      return;
    }

    const novaAvaliacao = {
      id: Date.now(),
      data: new Date().toLocaleDateString(
        'pt-BR'
      ),
      ...formulario,
      imc,
      classificacao: classificacaoIMC(imc)
    };

    const salvou = salvarAvaliacoes([
      novaAvaliacao,
      ...avaliacoes
    ]);

    if (!salvou) {
      return;
    }

    setFormulario({
      peso: '',
      altura: '',
      cintura: '',
      quadril: '',
      braco: '',
      coxa: '',
      dobraAbdominal: '',
      dobraTricipital: ''
    });
  };

  const excluirAvaliacao = (id) => {
    salvarAvaliacoes(
      avaliacoes.filter(
        (item) => item.id !== id
      )
    );
  };

  return (
    <div className="page-container">

      <h1>Avaliação Física</h1>

      <p className="subtitle">
        Registre as medidas e acompanhe a evolução
        física do aluno.
      </p>

      {erroSalvar && (
        <p role="alert" className="error-message">
          {erroSalvar}
        </p>
      )}

      <div className="card form-card">

        <h2>Nova Avaliação</h2>

        <form
          onSubmit={handleSubmit}
          className="assessment-form"
        >

          <div className="form-group">
            <label>Peso (kg)</label>

            <input
              name="peso"
              type="number"
              step="0.1"
              placeholder="Ex: 80"
              value={formulario.peso}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Altura (cm)</label>

            <input
              name="altura"
              type="number"
              placeholder="Ex: 175"
              value={formulario.altura}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Cintura (cm)</label>

            <input
              name="cintura"
              type="number"
              step="0.1"
              placeholder="Ex: 80"
              value={formulario.cintura}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Quadril (cm)</label>

            <input
              name="quadril"
              type="number"
              step="0.1"
              placeholder="Ex: 100"
              value={formulario.quadril}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Braço (cm)</label>

            <input
              name="braco"
              type="number"
              step="0.1"
              placeholder="Ex: 32"
              value={formulario.braco}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Coxa (cm)</label>

            <input
              name="coxa"
              type="number"
              step="0.1"
              placeholder="Ex: 55"
              value={formulario.coxa}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Dobra abdominal (mm)</label>

            <input
              name="dobraAbdominal"
              type="number"
              step="0.1"
              placeholder="Ex: 20"
              value={formulario.dobraAbdominal}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Dobra tricipital (mm)</label>

            <input
              name="dobraTricipital"
              type="number"
              step="0.1"
              placeholder="Ex: 15"
              value={formulario.dobraTricipital}
              onChange={handleChange}
            />
          </div>

          <div className="full-width">

            <button
              type="submit"
              className="primary-button"
              disabled={carregando || Boolean(erroCarga)}
            >
              Registrar avaliação
            </button>

          </div>

        </form>

      </div>

      <SugestaoFoco
        avaliacoes={avaliacoes}
        carregando={carregando}
        erro={erroCarga}
        onTentarNovamente={carregarAvaliacoes}
      />

      <div className="card">

        <div className="section-heading">
          <div>
            <h2>Histórico de Avaliações</h2>
            <p>
              {avaliacoes.length} avaliação(ões)
              registrada(s)
            </p>
          </div>
        </div>

        {carregando ? (

          <p>Carregando avaliações...</p>

        ) : erroCarga ? (

          <p className="field-hint">
            Histórico indisponível no momento.
          </p>

        ) : avaliacoes.length === 0 ? (

          <div className="empty-state">
            <span>📊</span>

            <h3>
              Nenhuma avaliação registrada
            </h3>

            <p>
              Registre a primeira avaliação física
              para começar a acompanhar a evolução.
            </p>
          </div>

        ) : (

          <div className="assessment-history">

            {avaliacoes.map((item) => (

              <div
                className="assessment-item"
                key={item.id}
              >

                <div>
                  <strong>
                    Avaliação de {item.data}
                  </strong>

                  <p>
                    Peso: {item.peso} kg |
                    Altura: {item.altura} cm
                  </p>

                  <p>
                    Cintura: {item.cintura || '-'} cm |
                    Quadril: {item.quadril || '-'} cm
                  </p>
                </div>

                <div className="imc-result">

                  <strong>
                    IMC {item.imc}
                  </strong>

                  <span>
                    {item.classificacao}
                  </span>

                </div>

                <button
                  className="delete-button"
                  onClick={() =>
                    excluirAvaliacao(item.id)
                  }
                >
                  Excluir
                </button>

              </div>

            ))}

          </div>

        )}

      </div>

    </div>
  );
}
