// US06: sugestão de foco a partir do histórico de avaliações físicas.

function lerNumero(valor) {
  if (valor === undefined || valor === null || valor === '') return null;

  const numero = Number(String(valor).trim().replace(',', '.'));

  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

// Aceita "DD/MM/AAAA" (formato atual) e "AAAA-MM-DD".
function lerDia(valor) {
  const texto = String(valor ?? '').trim();

  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return Date.UTC(br[3], br[2] - 1, br[1]);

  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? Date.UTC(iso[1], iso[2] - 1, iso[3]) : null;
}

// Ordena por data; no mesmo dia, o id (Date.now) indica a mais recente.
function compararPorData(a, b) {
  return a.dia - b.dia || (a.ordem ?? 0) - (b.ordem ?? 0);
}

function normalizar(item) {
  const peso = lerNumero(item.peso);
  const altura = lerNumero(item.altura);
  const metros = altura ? altura / 100 : null;

  return {
    dia: lerDia(item.data),
    ordem: lerNumero(item.id),
    peso,
    imc:
      lerNumero(item.imc) ??
      (peso && metros ? peso / (metros * metros) : null),
    cintura: lerNumero(item.cintura),
    braco: lerNumero(item.braco),
    coxa: lerNumero(item.coxa),
    dobraAbdominal: lerNumero(item.dobraAbdominal),
    dobraTricipital: lerNumero(item.dobraTricipital)
  };
}

function formatar(numero) {
  return numero.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

const FOCOS = {
  hipertrofia: {
    titulo: 'Força e hipertrofia',
    descricao:
      'Priorize exercícios compostos com aumento gradual de carga e atenção à recuperação.'
  },
  condicionamento: {
    titulo: 'Condicionamento e força',
    descricao:
      'Combine musculação com atividade aeróbica, aumentando o volume aos poucos.'
  },
  progressao: {
    titulo: 'Manter o plano e progredir',
    descricao:
      'A evolução está favorável. Mantenha a rotina e aumente a carga gradualmente.'
  },
  equilibrado: {
    titulo: 'Treino equilibrado',
    descricao:
      'Distribua força, resistência e mobilidade ao longo da semana.'
  }
};

function focoPeloImc(imc) {
  if (imc !== null && imc < 18.5) return FOCOS.hipertrofia;
  if (imc !== null && imc >= 25) return FOCOS.condicionamento;
  return FOCOS.equilibrado;
}

// Retorna { situacao: "vazio" | "ordem-indefinida" | "ok", ... }.
export function sugerirFoco(avaliacoes) {
  const lista = (Array.isArray(avaliacoes) ? avaliacoes : [])
    .filter((item) => item && typeof item === 'object')
    .map(normalizar)
    .filter((a) => a.peso !== null || a.imc !== null);

  if (lista.length === 0) return { situacao: 'vazio' };

  if (lista.length > 1) {
    if (lista.some((a) => a.dia === null)) {
      return { situacao: 'ordem-indefinida' };
    }

    lista.sort(compararPorData);
  }

  const atual = lista[lista.length - 1];
  const anterior = lista[lista.length - 2];

  if (anterior && compararPorData(anterior, atual) === 0) {
    return { situacao: 'ordem-indefinida' };
  }

  const motivos = [];

  if (atual.imc !== null) {
    motivos.push('IMC mais recente: ' + formatar(atual.imc) + '.');
  }

  if (!anterior) {
    motivos.push(
      'Há apenas uma avaliação. Registre outra para analisar a evolução.'
    );
    return { situacao: 'ok', ...focoPeloImc(atual.imc), motivos };
  }

  // Diferença entre as duas avaliações mais recentes (null se faltar dado).
  function variacao(campo, nome, unidade) {
    if (atual[campo] === null || anterior[campo] === null) return null;

    const diferenca = Math.round((atual[campo] - anterior[campo]) * 10) / 10;

    motivos.push(
      diferenca === 0
        ? nome + ': sem alteração.'
        : nome + ': ' + (diferenca > 0 ? '+' : '-') + formatar(Math.abs(diferenca)) + ' ' + unidade + '.'
    );

    return diferenca;
  }

  const peso = variacao('peso', 'Peso', 'kg');
  const cintura = variacao('cintura', 'Cintura', 'cm');
  const braco = variacao('braco', 'Braço', 'cm');
  const coxa = variacao('coxa', 'Coxa', 'cm');
  const abdominal = variacao('dobraAbdominal', 'Dobra abdominal', 'mm');
  const tricipital = variacao('dobraTricipital', 'Dobra tricipital', 'mm');

  const dobras = (abdominal ?? 0) + (tricipital ?? 0);

  // Limiares simples para ignorar pequenas diferenças de medição.
  const gorduraSubiu = cintura >= 1 || dobras >= 2;
  const gorduraCaiu = cintura <= -1 || dobras <= -2;
  const membrosCairam = braco <= -1 || coxa <= -1;
  const membrosSubiram = braco >= 1 || coxa >= 1;

  let foco;

  if (gorduraSubiu && gorduraCaiu) {
    foco = FOCOS.equilibrado;
    motivos.push('Cintura e dobras mostram tendências diferentes.');
  } else if (gorduraSubiu) {
    foco = FOCOS.condicionamento;
  } else if (membrosCairam && !gorduraCaiu) {
    foco = FOCOS.hipertrofia;
  } else if (gorduraCaiu || membrosSubiram) {
    foco = FOCOS.progressao;
  } else if (peso <= -1 && atual.imc >= 25) {
    foco = FOCOS.progressao;
  } else {
    foco = focoPeloImc(atual.imc);
  }

  return { situacao: 'ok', ...foco, motivos };
}
