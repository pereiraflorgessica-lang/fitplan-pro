import { useState } from 'react';
import { analisarMidia } from '../services/extrasPlanilha';

function Aviso({ texto, link }) {
  return (
    <div className="media-fallback" role="status">
      <span aria-hidden="true">🎬</span>
      <p>{texto}</p>
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer">
          Abrir em nova aba
        </a>
      )}
    </div>
  );
}

// Use key={url} neste componente para limpar o erro quando o endereço mudar.
export default function MidiaExercicio({ url, nome }) {
  const [falhou, setFalhou] = useState(false);
  const midia = analisarMidia(url);

  if (midia.tipo === 'vazia') {
    return <Aviso texto="Nenhuma mídia cadastrada para este exercício." />;
  }

  if (midia.tipo === 'invalida') {
    return (
      <Aviso texto="Endereço inválido. Use um link começando com http:// ou https://." />
    );
  }

  if (midia.tipo === 'link') {
    return (
      <Aviso
        texto="Não é possível exibir este formato aqui."
        link={midia.original}
      />
    );
  }

  if (falhou) {
    return (
      <Aviso
        texto="Não foi possível carregar a mídia."
        link={midia.original}
      />
    );
  }

  if (midia.tipo === 'incorporado') {
    return (
      <div className="media-block">
        <div className="media-frame">
          <iframe
            src={midia.src}
            title={'Vídeo: ' + nome}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
        {/* O navegador não informa falhas dentro do iframe. */}
        <a href={midia.original} target="_blank" rel="noopener noreferrer">
          O vídeo não abriu? Assistir em nova aba
        </a>
      </div>
    );
  }

  return (
    <div className="media-frame">
      {midia.tipo === 'imagem' ? (
        <img
          src={midia.src}
          alt={'Demonstração: ' + nome}
          loading="lazy"
          onError={() => setFalhou(true)}
        />
      ) : (
        <video
          src={midia.src}
          controls
          playsInline
          preload="metadata"
          aria-label={'Vídeo: ' + nome}
          onError={() => setFalhou(true)}
        />
      )}
    </div>
  );
}
