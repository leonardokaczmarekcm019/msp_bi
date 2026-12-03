import { useEffect, useState } from "react";
import { baixarCsv } from "../exportar";
import { requisicao } from "../api";

type Chamado = {
  id: number;
  idExterno: string | null;
  titulo: string;
  url: string;
  descricao: string | null;
  impedido: boolean;
  suspenso: boolean;
  excluido: boolean;
  arquivado: boolean;
  dataAbertura: string | null;
  dataConclusao: string | null;
  solicitante: { nome: string } | null;
  tipoChamado: { nome: string } | null;
  categoriaChamado: { nome: string } | null;
  prioridadeChamado: { nome: string } | null;
  tecnicos: string[];
  fonteDados: {
    plataforma: string;
    organizacao: { nome: string } | null;
  } | null;
};

type ChamadoApi = Omit<Chamado, "tecnicos">;
type TecnicosChamado = { id: number; tecnicos: string[] };

function RelatorioChamados({ autorizacao }: { autorizacao: string }) {
  const [chamados, setChamados] = useState<Chamado[]>([]);
  const [busca, setBusca] = useState("");
  const [organizacao, setOrganizacao] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");

  useEffect(() => {
    Promise.all([
      requisicao("/api/chamados", autorizacao).then((resposta) => {
        if (!resposta.ok) {
          throw new Error(`Erro ao carregar chamados: HTTP ${resposta.status}`);
        }
        return resposta.json() as Promise<ChamadoApi[]>;
      }),
      requisicao("/api/chamados/relatorio-tecnicos", autorizacao).then(
        (resposta) => {
          if (!resposta.ok) {
            throw new Error(
              `Erro ao carregar técnicos dos chamados: HTTP ${resposta.status}`,
            );
          }
          return resposta.json() as Promise<TecnicosChamado[]>;
        },
      ),
    ])
      .then(([dados, detalhesTecnicos]) => {
        const tecnicosPorChamado = new Map(
          detalhesTecnicos.map(({ id, tecnicos }) => [id, tecnicos]),
        );
        setChamados(
          dados.map((chamado) => ({
            ...chamado,
            tecnicos: tecnicosPorChamado.get(chamado.id) ?? [],
          })),
        );
      })
      .catch((erro: unknown) => {
        console.error("Não foi possível carregar chamados:", erro);
      });
  }, [autorizacao]);

  const organizacoes = [
    ...new Set(chamados.map((c) => c.fonteDados?.organizacao?.nome ?? "")),
  ].filter((nome) => nome !== "");

  const filtrados = chamados.filter((c) => {
    const org = c.fonteDados?.organizacao?.nome ?? "";
    const data = c.dataAbertura ? c.dataAbertura.slice(0, 10) : "";

    return (
      c.titulo.toLowerCase().includes(busca.toLowerCase()) &&
      (organizacao === "" || org === organizacao) &&
      (de === "" || data >= de) &&
      (ate === "" || data <= ate)
    );
  });

  function exportarPlanilha() {
    baixarCsv("chamados", [
      [
        "ID",
        "ID externo",
        "Título",
        "Descrição",
        "Solicitante",
        "Tipo",
        "Categoria",
        "Prioridade",
        "Técnicos",
        "Organização",
        "Fonte",
        "Impedido",
        "Suspenso",
        "Excluído",
        "Arquivado",
        "Abertura",
        "Conclusão",
        "URL",
      ],
      ...filtrados.map((c) => [
        c.id,
        c.idExterno,
        c.titulo,
        c.descricao,
        c.solicitante?.nome,
        c.tipoChamado?.nome,
        c.categoriaChamado?.nome,
        c.prioridadeChamado?.nome,
        c.tecnicos.join(", "),
        c.fonteDados?.organizacao?.nome,
        c.fonteDados?.plataforma,
        c.impedido ? "Sim" : "Não",
        c.suspenso ? "Sim" : "Não",
        c.excluido ? "Sim" : "Não",
        c.arquivado ? "Sim" : "Não",
        c.dataAbertura?.slice(0, 10),
        c.dataConclusao?.slice(0, 10),
        c.url,
      ]),
    ]);
  }

  return (
    <div>
      <div className="filtros">
        <div>
          <label>Título</label>
          <input
            placeholder="Buscar pelo título"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div>
          <label>Organização</label>
          <select
            value={organizacao}
            onChange={(e) => setOrganizacao(e.target.value)}
          >
            <option value="">Todas as organizações</option>
            {organizacoes.map((nome) => (
              <option key={nome} value={nome}>
                {nome}
              </option>
            ))}
          </select>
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
        <button onClick={exportarPlanilha}>Exportar planilha</button>
        <button onClick={() => window.print()}>Exportar PDF</button>
      </div>

      <p>{filtrados.length} chamado(s)</p>

      <div className="tabela-relatorio-container">
        <table className="tabela-relatorio">
          <thead>
            <tr>
              <th>ID</th>
              <th>ID externo</th>
              <th>Título</th>
              <th>Descrição</th>
              <th>Solicitante</th>
              <th>Tipo</th>
              <th>Categoria</th>
              <th>Prioridade</th>
              <th>Técnicos</th>
              <th>Organização</th>
              <th>Fonte</th>
              <th>Impedido</th>
              <th>Suspenso</th>
              <th>Excluído</th>
              <th>Arquivado</th>
              <th>Abertura</th>
              <th>Conclusão</th>
              <th>URL</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.idExterno ?? "-"}</td>
                <td>{c.titulo}</td>
                <td>{c.descricao ?? "-"}</td>
                <td>{c.solicitante?.nome ?? "-"}</td>
                <td>{c.tipoChamado?.nome ?? "-"}</td>
                <td>{c.categoriaChamado?.nome ?? "-"}</td>
                <td>{c.prioridadeChamado?.nome ?? "-"}</td>
                <td>{c.tecnicos.join(", ") || "-"}</td>
                <td>{c.fonteDados?.organizacao?.nome ?? "-"}</td>
                <td>{c.fonteDados?.plataforma ?? "-"}</td>
                <td>{c.impedido ? "Sim" : "Não"}</td>
                <td>{c.suspenso ? "Sim" : "Não"}</td>
                <td>{c.excluido ? "Sim" : "Não"}</td>
                <td>{c.arquivado ? "Sim" : "Não"}</td>
                <td>{c.dataAbertura?.slice(0, 10) ?? "-"}</td>
                <td>{c.dataConclusao?.slice(0, 10) ?? "-"}</td>
                <td>
                  <a href={c.url} target="_blank" rel="noreferrer">
                    Abrir
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RelatorioChamados;