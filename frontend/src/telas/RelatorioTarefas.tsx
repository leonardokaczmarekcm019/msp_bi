import { useEffect, useState } from "react";
import { requisicao } from "../api";
import { baixarCsv } from "../exportar";

type Tarefa = {
  id: number;
  idExterno: string | null;
  nome: string;
  descricao: string | null;
  prioridade: string | null;
  prazo: string | null;
  porcentagem_progresso: number | null;
  data_criacao: string | null;
  data_conclusao: string | null;
  tecnicos: string[];
  quadro: string | null;
  organizacao: string | null;
  fonte: string | null;
  categoriaTarefa: {
    idExterno: string | null;
    nome: string;
  } | null;
};

type TarefaApi = Omit<
  Tarefa,
  "tecnicos" | "quadro" | "organizacao" | "fonte"
>;
type DetalhesTarefa = {
  id: number;
  tecnicos: string[];
  quadro: string | null;
  organizacao: string | null;
  fonte: string | null;
};

function RelatorioTarefas({ autorizacao }: { autorizacao: string }) {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [busca, setBusca] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    Promise.all([
      requisicao("/api/tarefas", autorizacao).then((resposta) => {
        if (!resposta.ok) {
          throw new Error(`Erro ao carregar tarefas: HTTP ${resposta.status}`);
        }
        return resposta.json() as Promise<TarefaApi[]>;
      }),
      requisicao("/api/tarefas/relatorio-detalhes", autorizacao).then(
        (resposta) => {
          if (!resposta.ok) {
            throw new Error(
              `Erro ao carregar detalhes das tarefas: HTTP ${resposta.status}`,
            );
          }
          return resposta.json() as Promise<DetalhesTarefa[]>;
        },
      ),
    ])
      .then(([dados, detalhesTecnicos]) => {
        if (ativo) {
          const detalhesPorTarefa = new Map(
            detalhesTecnicos.map((detalhes) => [detalhes.id, detalhes]),
          );
          setTarefas(
            dados.map((tarefa) => ({
              ...tarefa,
              tecnicos: detalhesPorTarefa.get(tarefa.id)?.tecnicos ?? [],
              quadro: detalhesPorTarefa.get(tarefa.id)?.quadro ?? null,
              organizacao:
                detalhesPorTarefa.get(tarefa.id)?.organizacao ?? null,
              fonte: detalhesPorTarefa.get(tarefa.id)?.fonte ?? null,
            })),
          );
          setErro("");
        }
      })
      .catch((erro: unknown) => {
        console.error("Não foi possível carregar tarefas:", erro);
        if (ativo) {
          setErro("Não foi possível carregar as tarefas.");
        }
      });

    return () => {
      ativo = false;
    };
  }, [autorizacao]);

  const filtradas = tarefas.filter((tarefa) => {
    const data = tarefa.data_criacao?.slice(0, 10) ?? "";

    return (
      tarefa.nome.toLowerCase().includes(busca.toLowerCase()) &&
      (de === "" || data >= de) &&
      (ate === "" || data <= ate)
    );
  });

  function exportarPlanilha() {
    baixarCsv("tarefas", [
      [
        "ID",
        "ID externo",
        "Nome",
        "Descrição",
        "ID externo da categoria",
        "Categoria",
        "Prioridade",
        "Técnicos",
        "Quadro",
        "Organização",
        "Fonte",
        "Prazo",
        "Progresso (%)",
        "Criação",
        "Conclusão",
      ],
      ...filtradas.map((tarefa) => [
        tarefa.id,
        tarefa.idExterno,
        tarefa.nome,
        tarefa.descricao,
        tarefa.categoriaTarefa?.idExterno,
        tarefa.categoriaTarefa?.nome,
        tarefa.prioridade,
        tarefa.tecnicos.join(", "),
        tarefa.quadro,
        tarefa.organizacao,
        tarefa.fonte,
        tarefa.prazo?.slice(0, 10),
        tarefa.porcentagem_progresso,
        tarefa.data_criacao?.slice(0, 10),
        tarefa.data_conclusao?.slice(0, 10),
      ]),
    ]);
  }

  return (
    <div>
      <div className="filtros">
        <div>
          <label>Nome</label>
          <input
            placeholder="Buscar pelo nome"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div>
          <label>Data de início</label>
          <input 
            type="date" 
            value={de} 
            onChange={(e) => setDe(e.target.value)}
          />
        </div>

        <div>
          <label>Data de término</label>
          <input 
            type="date" 
            value={ate} 
            onChange={(e) => setAte(e.target.value)}
          />
        </div>
      </div>

      <div className="filtros">
        <button onClick={exportarPlanilha} disabled={!!erro}>
          Exportar planilha
        </button>
        <button onClick={() => window.print()}>Exportar PDF</button>
      </div>

      {erro ? (
        <p role="alert">{erro}</p>
      ) : (
        <>
          <p>{filtradas.length} tarefa(s)</p>

          <div className="tabela-relatorio-container">
            <table className="tabela-relatorio">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>ID externo</th>
                  <th>Nome</th>
                  <th>Descrição</th>
                  <th>ID externo da categoria</th>
                  <th>Categoria</th>
                  <th>Prioridade</th>
                  <th>Técnicos</th>
                  <th>Quadro</th>
                  <th>Organização</th>
                  <th>Fonte</th>
                  <th>Prazo</th>
                  <th>Progresso (%)</th>
                  <th>Criação</th>
                  <th>Conclusão</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((tarefa) => (
                  <tr key={tarefa.id}>
                    <td>{tarefa.id}</td>
                    <td>{tarefa.idExterno ?? "-"}</td>
                    <td>{tarefa.nome}</td>
                    <td>{tarefa.descricao ?? "-"}</td>
                    <td>{tarefa.categoriaTarefa?.idExterno ?? "-"}</td>
                    <td>{tarefa.categoriaTarefa?.nome ?? "-"}</td>
                    <td>{tarefa.prioridade ?? "-"}</td>
                    <td>{tarefa.tecnicos.join(", ") || "-"}</td>
                    <td>{tarefa.quadro ?? "-"}</td>
                    <td>{tarefa.organizacao ?? "-"}</td>
                    <td>{tarefa.fonte ?? "-"}</td>
                    <td>{tarefa.prazo?.slice(0, 10) ?? "-"}</td>
                    <td>{tarefa.porcentagem_progresso ?? "-"}</td>
                    <td>{tarefa.data_criacao?.slice(0, 10) ?? "-"}</td>
                    <td>{tarefa.data_conclusao?.slice(0, 10) ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default RelatorioTarefas;