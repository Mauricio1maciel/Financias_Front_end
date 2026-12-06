import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import Api from "../servico/Api";
import { ehVale, formatarValor, somaValores } from "../componentes/vale";

dayjs.locale("pt-br");

const mesesDoAno = Array.from({ length: 12 }, (_, i) => {
  const nome = dayjs().month(i).format("MMMM");
  return { valor: i + 1, nome: nome.charAt(0).toUpperCase() + nome.slice(1) };
});

export default function Vales() {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [saldos, setSaldos] = useState([]);
  const [movimentos, setMovimentos] = useState([]);
  const [meios, setMeios] = useState([]);
  const [salvandoMeio, setSalvandoMeio] = useState(null);

  const [mes, setMes] = useState(dayjs().month() + 1);
  const [ano, setAno] = useState(dayjs().year());

  const carregar = async () => {
    try {
      const [saldosRes, movRes, meiosRes] = await Promise.all([
        Api.api.get("/vales"),
        Api.api.get("/movimentacoes"),
        Api.api.get("/meios-pagamento"),
      ]);
      setSaldos(saldosRes.data);
      setMovimentos(movRes.data.filter(ehVale));
      setMeios(meiosRes.data);
      setErro("");
    } catch (error) {
      console.error("Erro ao carregar vales:", error);
      setErro("Não foi possível carregar os vales.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const anosDisponiveis = useMemo(() => {
    const anos = new Set([dayjs().year(), ...movimentos.map((m) => dayjs(m.data_lancamento).year())]);
    return [...anos].sort((a, b) => b - a);
  }, [movimentos]);

  const doPeriodo = useMemo(
    () =>
      movimentos
        .filter((m) => {
          const data = dayjs(m.data_lancamento);
          if (ano !== "todos" && data.year() !== Number(ano)) return false;
          if (mes !== "todos" && data.month() + 1 !== Number(mes)) return false;
          return true;
        })
        .sort((a, b) => b.data_lancamento.localeCompare(a.data_lancamento) || b.id - a.id),
    [movimentos, mes, ano]
  );

  const recargasPeriodo = somaValores(doPeriodo.filter((m) => m.type === "Receita"));
  const gastosPeriodo = somaValores(doPeriodo.filter((m) => m.type === "Despesa"));
  const variosVales = saldos.length > 1;

  const alternarVale = async (meio) => {
    const pergunta = meio.vale
      ? `Desmarcar "${meio.nome}" como vale? Os lançamentos nele voltam para os totais de receitas e despesas.`
      : `Marcar "${meio.nome}" como vale? Os lançamentos nele saem dos totais de receitas e despesas e passam a contar no saldo do vale.`;
    if (!window.confirm(pergunta)) return;

    setSalvandoMeio(meio.id);
    try {
      await Api.api.put(`/meios-pagamento/${meio.id}`, { vale: !meio.vale });
      await carregar();
    } catch (error) {
      console.error("Erro ao atualizar meio de pagamento:", error);
      alert("Não foi possível atualizar o meio de pagamento.");
    } finally {
      setSalvandoMeio(null);
    }
  };

  return (
    <div className="container mt-4">
      <h2 className="fw-bold mb-1">Vale alimentação</h2>
      <p className="text-body-secondary mb-4">
        O vale só pode ser usado em estabelecimentos específicos, então tem saldo próprio e não entra
        nos totais de receitas e despesas. Recarga é o crédito que cai no cartão; gasto é a compra feita com ele.
      </p>

      {erro && <div className="alert alert-danger">{erro}</div>}

      {!carregando && saldos.length === 0 && !erro && (
        <div className="alert alert-info">
          Nenhum meio de pagamento está marcado como vale. Marque o seu vale na lista no fim da página.
        </div>
      )}

      {/* Saldo de cada vale */}
      <div className="row g-3 mb-4">
        {carregando && (
          <div className="col-md-6 col-lg-4">
            <div className="card shadow-sm h-100" aria-hidden="true">
              <div className="card-body placeholder-glow">
                <span className="placeholder col-5 mb-2 d-block"></span>
                <span className="placeholder placeholder-lg col-7 mb-2 d-block"></span>
                <span className="placeholder col-10 d-block"></span>
              </div>
            </div>
          </div>
        )}
        {saldos.map((vale) => (
          <div className="col-md-6 col-lg-4" key={vale.id}>
            <div className="card shadow-sm h-100">
              <div className="card-body">
                <div className="text-body-secondary small">{vale.nome}</div>
                <div className={`fs-2 fw-bold ${vale.saldo < 0 ? "text-danger" : "text-success"}`}>
                  {formatarValor(vale.saldo)}
                </div>
                <div className="small text-body-secondary mb-3">
                  Saldo atual · {formatarValor(vale.recargas)} em recargas − {formatarValor(vale.gastos)} em gastos
                </div>
                {vale.saldo < 0 && (
                  <div className="small text-danger mb-3">Saldo negativo: falta lançar alguma recarga?</div>
                )}
                <div className="d-flex gap-2">
                  <Link to={`/Form_Rec_Des?tipo=Receita&meio=${vale.id}`} className="btn btn-sm btn-outline-success">
                    <i className="bi bi-plus-circle"></i> Recarga
                  </Link>
                  <Link to={`/Form_Rec_Des?tipo=Despesa&meio=${vale.id}`} className="btn btn-sm btn-outline-danger">
                    <i className="bi bi-cart"></i> Gasto
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(carregando || saldos.length > 0) && (
        <>
          {/* Filtro e resumo do período */}
          <div className="card shadow-sm mb-3">
            <div className="card-body row g-3 align-items-end">
              <div className="col-6 col-md-3">
                <label className="form-label fw-bold">Mês</label>
                <select className="form-select" value={mes} onChange={(e) => setMes(e.target.value)}>
                  <option value="todos">Todos</option>
                  {mesesDoAno.map((m) => (
                    <option key={m.valor} value={m.valor}>{m.nome}</option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label fw-bold">Ano</label>
                <select className="form-select" value={ano} onChange={(e) => setAno(e.target.value)}>
                  <option value="todos">Todos</option>
                  {anosDisponiveis.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-6 d-flex gap-4 justify-content-md-end">
                <div>
                  <div className="small text-body-secondary">Recargas no período</div>
                  <div className="fw-bold text-success">{formatarValor(recargasPeriodo)}</div>
                </div>
                <div>
                  <div className="small text-body-secondary">Gastos no período</div>
                  <div className="fw-bold text-danger">{formatarValor(gastosPeriodo)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="table-responsive mb-5">
            <table className="table table-bordered table-hover align-middle">
              <thead className="cabecalho-tabela">
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  {variosVales && <th>Vale</th>}
                  <th className="text-end">Valor</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {doPeriodo.length === 0 && (
                  <tr>
                    <td colSpan={variosVales ? 7 : 6} className="text-center">
                      {carregando ? "Carregando..." : "Nenhum lançamento no vale neste período."}
                    </td>
                  </tr>
                )}
                {doPeriodo.map((mov) => {
                  const recarga = mov.type === "Receita";
                  return (
                    <tr key={mov.id}>
                      <td>{dayjs(mov.data_lancamento).format("DD/MM/YYYY")}</td>
                      <td>
                        <span className={`badge ${recarga ? "text-bg-success" : "text-bg-danger"}`}>
                          {recarga ? "Recarga" : "Gasto"}
                        </span>
                      </td>
                      <td>{mov.group_name}</td>
                      <td>{mov.categorias?.nome || "-"}</td>
                      {variosVales && <td>{mov.meio_pagamento.nome}</td>}
                      <td className={`text-end fw-bold ${recarga ? "text-success" : "text-danger"}`}>
                        {recarga ? "+" : "−"} {formatarValor(mov.valor)}
                      </td>
                      <td className="text-center">
                        <Link to={`/Form_Rec_Des/${mov.id}`} className="btn btn-sm btn-outline-secondary">
                          <i className="bi bi-pencil-square"></i> Editar
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Quais meios são vale */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h5 className="card-title">Quais meios de pagamento são vale?</h5>
          <p className="small text-body-secondary">
            Os lançamentos nos meios marcados saem dos totais de receitas e despesas e passam a contar no saldo do vale.
          </p>
          {meios.length === 0 && (
            <p className="mb-0">{carregando ? "Carregando..." : "Nenhum meio de pagamento cadastrado."}</p>
          )}
          {meios.map((meio) => (
            <div className="form-check form-switch mb-2" key={meio.id}>
              <input
                className="form-check-input"
                type="checkbox"
                role="switch"
                id={`meio-vale-${meio.id}`}
                checked={meio.vale}
                disabled={salvandoMeio !== null}
                onChange={() => alternarVale(meio)}
              />
              <label className="form-check-label" htmlFor={`meio-vale-${meio.id}`}>
                {meio.nome}
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
