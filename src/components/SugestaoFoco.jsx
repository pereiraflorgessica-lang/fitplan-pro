import { sugerirFoco } from '../services/sugestaoFoco';

export default function SugestaoFoco({
  avaliacoes = [],
  carregando = false,
  erro = '',
  onTentarNovamente
}) {
  let conteudo;

  if (carregando) {
    conteudo = <p role="status">Analisando a evolução...</p>;
  } else if (erro) {
    conteudo = (
      <>
        <p role="alert" className="error-message">
          {erro}
        </p>
        {onTentarNovamente && (
          <button
            type="button"
            className="secondary-button"
            onClick={onTentarNovamente}
          >
            Tentar novamente
          </button>
        )}
      </>
    );
  } else {
    const sugestao = sugerirFoco(avaliacoes);

    if (sugestao.situacao === 'vazio') {
      conteudo = (
        <p className="field-hint">
          Registre uma avaliação com peso e altura para receber uma sugestão.
        </p>
      );
    } else if (sugestao.situacao === 'ordem-indefinida') {
      conteudo = (
        <p className="field-hint">
          Não foi possível identificar qual avaliação é a mais recente.
          Confira as datas registradas.
        </p>
      );
    } else {
      conteudo = (
        <>
          <p className="focus-title">{sugestao.titulo}</p>
          <p>{sugestao.descricao}</p>
          <ul className="focus-reasons">
            {sugestao.motivos.map((motivo) => (
              <li key={motivo}>{motivo}</li>
            ))}
          </ul>
          <p className="field-hint">
            Sugestão automática e orientativa. O IMC não diferencia massa
            muscular de gordura; a decisão final é do profissional responsável.
          </p>
        </>
      );
    }
  }

  return (
    <section className="card focus-card" aria-labelledby="titulo-foco">
      <h2 id="titulo-foco">🎯 Foco de treino sugerido</h2>
      {conteudo}
    </section>
  );
}
