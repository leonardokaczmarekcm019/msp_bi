import { useEffect, useState } from "react";
import { requisicao } from "../api";
import { baixarCsv } from "../exportar";

type Alerta = {
  id: number;
  idExterno: string | null;
  mensagem: string;
  prioridade: string;
  severidade: string | null;
  data: string | null;
  notificacao: boolean;
  tipoAlerta: { nome: string; descricao: string } | null;
  dispositivo: {
    nome: string;
    endereco_mac: string | null;
    endereco_ip: string | null;
    url: string | null;
    modelo: { nome: string } | null;
    fabricante: { nome: string } | null;
  } | null;
  servicoRede: {
    nome: string;
    endereco_ip: string;
    url: string | null;
  } | null;
  fonteDados: {
    plataforma: string;
    organizacao: { nome: string } | null;
  } | null;
};

function RelatorioAlertas({ autorizacao }: { autorizacao: string }) {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [busca, setBusca] = useState("");
  const [organizacao, setOrganizacao] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    requisicao("/api/alertas", autorizacao)
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error(`Erro ao carregar alertas: HTTP ${resposta.status}`);
        }
        return resposta.json();
      })
      .then((dados: Alerta[]) => {
        if (ativo) {
          setAlertas(dados);
          setErro("");
        }
      })
      .catch((erro: unknown) => {
        console.error("Não foi possível carregar alertas:", erro);
        if (ativo) {
          setErro("Não foi possível carregar os alertas.");
        }
      });

    return () => {
      ativo = false;
    };
  }, [autorizacao]);

  const organizacoes = [
    ...new Set(alertas.map((a) => a.fonteDados?.organizacao?.nome ?? "")),
  ].filter((nome) => nome !== "");

  const filtrados = alertas.filter((alerta) => {
    const org = alerta.fonteDados?.organizacao?.nome ?? "";
    const data = alerta.data?.slice(0, 10) ?? "";

    return (
      alerta.mensagem.toLowerCase().includes(busca.toLowerCase()) &&
      (organizacao === "" || org === organizacao) &&
      (de === "" || data >= de) &&
      (ate === "" || data <= ate)
    );
  });

  function exportarPlanilha() {
    baixarCsv("alertas", [
      [
        "ID",
        "ID externo",
        "Mensagem",
        "Tipo",
        "Descrição do tipo",
        "Tipo de recurso",
        "Recurso",
        "IP",
        "MAC",
        "Modelo",
        "Fabricante",
        "URL do recurso",
        "Prioridade",
        "Severidade",
        "Notificação",
        "Organização",
        "Fonte",
        "Data",
      ],
      ...filtrados.map((alerta) => [
        alerta.id,
        alerta.idExterno,
        alerta.mensagem,
        alerta.tipoAlerta?.nome,
        alerta.tipoAlerta?.descricao,
        alerta.dispositivo
          ? "Dispositivo"
          : alerta.servicoRede
            ? "Serviço de rede"
            : "",
        alerta.dispositivo?.nome ?? alerta.servicoRede?.nome,
        alerta.dispositivo?.endereco_ip ?? alerta.servicoRede?.endereco_ip,
        alerta.dispositivo?.endereco_mac,
        alerta.dispositivo?.modelo?.nome,
        alerta.dispositivo?.fabricante?.nome,
        alerta.dispositivo?.url ?? alerta.servicoRede?.url,
        alerta.prioridade,
        alerta.severidade,
        alerta.notificacao ? "Sim" : "Não",
        alerta.fonteDados?.organizacao?.nome,
        alerta.fonteDados?.plataforma,
        alerta.data?.slice(0, 10),
      ]),
    ]);
  }

  return (
    <div>
      <div className="filtros">
        <div>
          <label>Mensagem</label>
          <input
            placeholder="Buscar pela mensagem"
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
              <option key={nome} value={nome}>{nome}</option>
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
        <button onClick={exportarPlanilha} disabled={!!erro}>
          Exportar planilha
        </button>
        <button onClick={() => window.print()}>Exportar PDF</button>
      </div>

      {erro ? (
        <p role="alert">{erro}</p>
      ) : (
        <>
          <p>{filtrados.length} alerta(s)</p>

          <div className="tabela-relatorio-container">
            <table className="tabela-relatorio">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>ID externo</th>
                  <th>Mensagem</th>
                  <th>Tipo</th>
                  <th>Descrição do tipo</th>
                  <th>Tipo de recurso</th>
                  <th>Recurso</th>
                  <th>IP</th>
                  <th>MAC</th>
                  <th>Modelo</th>
                  <th>Fabricante</th>
                  <th>URL do recurso</th>
                  <th>Prioridade</th>
                  <th>Severidade</th>
                  <th>Notificação</th>
                  <th>Organização</th>
                  <th>Fonte</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((alerta) => (
                  <tr key={alerta.id}>
                    <td>{alerta.id}</td>
                    <td>{alerta.idExterno ?? "-"}</td>
                    <td>{alerta.mensagem}</td>
                    <td>{alerta.tipoAlerta?.nome ?? "-"}</td>
                    <td>{alerta.tipoAlerta?.descricao ?? "-"}</td>
                    <td>
                      {alerta.dispositivo
                        ? "Dispositivo"
                        : alerta.servicoRede
                          ? "Serviço de rede"
                          : "-"}
                    </td>
                    <td>
                      {alerta.dispositivo?.nome ?? alerta.servicoRede?.nome ?? "-"}
                    </td>
                    <td>
                      {alerta.dispositivo?.endereco_ip ??
                        alerta.servicoRede?.endereco_ip ??
                        "-"}
                    </td>
                    <td>{alerta.dispositivo?.endereco_mac ?? "-"}</td>
                    <td>{alerta.dispositivo?.modelo?.nome ?? "-"}</td>
                    <td>{alerta.dispositivo?.fabricante?.nome ?? "-"}</td>
                    <td>
                      {alerta.dispositivo?.url ?? alerta.servicoRede?.url ?? "-"}
                    </td>
                    <td>{alerta.prioridade}</td>
                    <td>{alerta.severidade ?? "-"}</td>
                    <td>{alerta.notificacao ? "Sim" : "Não"}</td>
                    <td>{alerta.fonteDados?.organizacao?.nome ?? "-"}</td>
                    <td>{alerta.fonteDados?.plataforma ?? "-"}</td>
                    <td>{alerta.data?.slice(0, 10) ?? "-"}</td>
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

export default RelatorioAlertas;