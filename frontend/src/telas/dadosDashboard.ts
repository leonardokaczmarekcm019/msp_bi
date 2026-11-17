export type TipoPainel = "chamados" | "tarefas" | "alertas";
export type TipoGrafico = "barras" | "linha" | "pizza";
export type Agrupamento = "categoria" | "prioridade" | "organizacao" | "data";
export type Periodo = "todos" | "7" | "30";
export type Situacao = "todos" | "ativos" | "concluidos";

export type Opcao = {
  id: number;
  nome: string;
};

export type Registro = {
  id: number;
  data: string | null;
  ativo: boolean | null;
  organizacao: Opcao | null;
  tecnicos: Opcao[];
  categoria: string | null;
  prioridade: string | null;
};

export type Configuracao = {
  grafico: TipoGrafico;
  agrupamento: Agrupamento;
  periodo: Periodo;
  situacao: Situacao;
  organizacao: string;
  tecnico: string;
};

export function listarOpcoes(opcoes: (Opcao | null)[]): Opcao[] {
  const porId = new Map<number, Opcao>();

  for (const opcao of opcoes) {
    if (opcao !== null) {
      porId.set(opcao.id, opcao);
    }
  }

  return [...porId.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

export function filtrarRegistros(
  registros: Registro[],
  config: Configuracao,
  tipo: TipoPainel,
  agora = new Date(),
): Registro[] {
  const hoje = agora.toISOString().slice(0, 10);
  const inicio = new Date(agora);

  if (config.periodo !== "todos") {
    inicio.setUTCDate(inicio.getUTCDate() - (Number(config.periodo) - 1));
  }

  const primeiroDia = inicio.toISOString().slice(0, 10);

  return registros.filter((registro) => {
    if (config.periodo !== "todos") {
      if (registro.data === null || registro.data < primeiroDia || registro.data > hoje) {
        return false;
      }
    }

    if (config.organizacao !== "" && String(registro.organizacao?.id) !== config.organizacao) {
      return false;
    }

    if (tipo !== "alertas") {
      if (config.tecnico !== "" && !registro.tecnicos.some(
        (tecnico) => String(tecnico.id) === config.tecnico,
      )) {
        return false;
      }

      if (config.situacao === "ativos" && registro.ativo !== true) {
        return false;
      }

      if (config.situacao === "concluidos" && registro.ativo !== false) {
        return false;
      }
    }

    return true;
  });
}

export function agruparRegistros(
  registros: Registro[],
  agrupamento: Agrupamento,
  coresOrganizacao: Record<number, string>,
) {
  const grupos = new Map<string, { nome: string; quantidade: number; cor?: string }>();

  for (const registro of registros) {
    let nome: string;
    let cor: string | undefined;

    if (agrupamento === "categoria") {
      nome = registro.categoria ?? "Não informado";
    } else if (agrupamento === "prioridade") {
      nome = registro.prioridade ?? "Não informada";
    } else if (agrupamento === "organizacao") {
      nome = registro.organizacao
        ? `${registro.organizacao.nome} (#${registro.organizacao.id})`
        : "Não informada";
      if (registro.organizacao) {
        cor = coresOrganizacao[registro.organizacao.id] || undefined;
      }
    } else {
      nome = registro.data ?? "Sem data";
    }

    const grupo = grupos.get(nome);
    if (grupo) {
      grupo.quantidade++;
      if (cor) grupo.cor = cor;
    } else {
      grupos.set(nome, { nome, quantidade: 1, cor });
    }
  }

  return [...grupos.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}
