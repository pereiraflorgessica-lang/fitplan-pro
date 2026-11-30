import { useEffect, useRef, useState } from 'react';
import MidiaExercicio from './MidiaExercicio';
import {
  analisarMidia,
  obterVencimento,
  paraDataISO
} from '../services/extrasPlanilha';

export default function ModalExtrasPlanilha({
  planilha,
  extra,
  onSalvar,
  onFechar
}) {
  const dialogo = useRef(null);
  const quantidade = Math.max(0, Math.floor(Number(planilha.exercicios) || 0));
  const midiasSalvas = Array.isArray(extra?.midias) ? extra.midias : [];
  const vencimentoAtual = obterVencimento(planilha, extra);
  const prazoVemDaApi = vencimentoAtual?.origem === 'api';

  const [vencimento, setVencimento] = useState(extra?.vencimento || '');
  const [exercicios, setExercicios] = useState(() =>
    Array.from({ length: quantidade }, (_, indice) => {
      const salvo = midiasSalvas[indice];

      return {
        nome: salvo?.nome || '',
        url: salvo?.url || '',
        previa: salvo?.url || ''
      };
    })
  );
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!dialogo.current.open) {
      dialogo.current.showModal();
    }
  }, []);

  function fechar() {
    dialogo.current.close();
  }

  function aoFechar() {
    if (!dialogo.current?.open) {
      onFechar();
    }
  }

  function alterarExercicio(indice, campo, valor) {
    setExercicios((anteriores) =>
      anteriores.map((exercicio, posicao) =>
        posicao === indice ? { ...exercicio, [campo]: valor } : exercicio
      )
    );
  }

  function definirPrazoEmDias(dias) {
    const data = new Date();
    data.setDate(data.getDate() + dias);
    setVencimento(paraDataISO(data));
  }

  function handleSubmit(evento) {
    evento.preventDefault();
    setErro('');

    const invalido = exercicios.findIndex(
      (exercicio) => analisarMidia(exercicio.url).tipo === 'invalida'
    );

    if (invalido !== -1) {
      setErro(
        'Corrija o link do exercício ' + (invalido + 1) + ': use http:// ou https://.'
      );
      return;
    }

    const midias = [
      ...exercicios.map(({ nome, url }) => ({
        nome: nome.trim(),
        url: url.trim()
      })),
      // Preserva dados caso a quantidade de exercícios tenha sido reduzida.
      ...midiasSalvas.slice(quantidade)
    ];

    if (onSalvar({ vencimento, midias })) {
      fechar();
    } else {
      setErro('O navegador não permitiu salvar os dados.');
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="modal"
      aria-labelledby="titulo-modal-extras"
      onClose={aoFechar}
    >
      <form onSubmit={handleSubmit} className="modal-body" noValidate>
        <div className="modal-header">
          <div>
            <h2 id="titulo-modal-extras">{planilha.titulo}</h2>
            <p className="field-hint">
              Prazo e mídias ficam salvos somente neste navegador.
            </p>
          </div>
          <button type="button" className="secondary-button" onClick={fechar}>
            Fechar
          </button>
        </div>

        <div className="form-group">
          <label htmlFor="vencimento">Atualizar a planilha até</label>

          {prazoVemDaApi ? (
            <p id="vencimento" className="field-hint">
              {vencimentoAtual.data.toLocaleDateString('pt-BR')} (data definida
              pelo servidor)
            </p>
          ) : (
            <>
              <input
                id="vencimento"
                type="date"
                value={vencimento}
                onChange={(evento) => setVencimento(evento.target.value)}
              />
              <div className="card-actions">
                {[30, 45, 60].map((dias) => (
                  <button
                    key={dias}
                    type="button"
                    className="edit-button"
                    onClick={() => definirPrazoEmDias(dias)}
                  >
                    +{dias} dias
                  </button>
                ))}
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => setVencimento('')}
                >
                  Remover prazo
                </button>
              </div>
            </>
          )}
        </div>

        {quantidade === 0 && (
          <p className="field-hint">
            Informe a quantidade de exercícios na planilha para vincular vídeos
            ou GIFs.
          </p>
        )}

        {exercicios.map((exercicio, indice) => {
          const rotulo = exercicio.nome.trim() || 'Exercício ' + (indice + 1);

          return (
            <fieldset className="exercise-media" key={indice}>
              <legend>Exercício {indice + 1}</legend>

              <div className="form-group">
                <label htmlFor={'nome-' + indice}>Nome do exercício</label>
                <input
                  id={'nome-' + indice}
                  type="text"
                  placeholder="Ex: Remada baixa"
                  value={exercicio.nome}
                  onChange={(evento) =>
                    alterarExercicio(indice, 'nome', evento.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor={'url-' + indice}>Link do vídeo ou GIF</label>
                <input
                  id={'url-' + indice}
                  type="url"
                  inputMode="url"
                  placeholder="YouTube, Vimeo, .mp4 ou .gif"
                  value={exercicio.url}
                  onChange={(evento) =>
                    alterarExercicio(indice, 'url', evento.target.value)
                  }
                  onBlur={() =>
                    alterarExercicio(indice, 'previa', exercicio.url)
                  }
                />
              </div>

              <MidiaExercicio
                key={exercicio.previa}
                url={exercicio.previa}
                nome={rotulo}
              />
            </fieldset>
          );
        })}

        {erro && (
          <p role="alert" className="error-message">
            {erro}
          </p>
        )}

        <div className="form-actions">
          <button type="submit" className="primary-button">
            Salvar prazo e mídias
          </button>
          <button type="button" className="secondary-button" onClick={fechar}>
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  );
}
