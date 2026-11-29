import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import Api from "../servico/Api";
import cookie from "js-cookie";
import Select from "react-select";
import { estilosSelect } from "../componentes/estilosSelect";
import { ehVale, somaValores } from "../componentes/vale";

// Configuração do Dayjs
dayjs.locale("pt-br"); 
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault(dayjs.tz.guess());

const normalizarTexto = (texto) => {
  if (!texto) return "";
  return texto
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
};

export default function Home() {
  const [dados, setDados] = useState([]);
  const [loadingUpdate, setLoadingUpdate] = useState(false);
  const [nome, setNome] = useState("");

  // Filtros
  const [filtroPago, setFiltroPago] = useState("todos");
  // Abre sempre no mês atual (dá para trocar para "Todos" no filtro)
  const [mes, setMes] = useState(dayjs().month() + 1);
  const [ano, setAno] = useState(dayjs().year());
  const [anosDisponiveis, setAnosDisponiveis] = useState([]);
  // Categoria = categoria cadastrada; Descrição = nome do lançamento (ex.: "Parcela Saveiro")
  const [filtroCategoria, setFiltroCategoria] = useState(null);
  const [filtroDescricao, setFiltroDescricao] = useState(null);

  // Ordenação
  const [configOrdenacao, setConfigOrdenacao] = useState({
    chave: "due_date_vencimento",
    direcao: "descendente",
  });

  const mesesDoAno = Array.from({ length: 12 }, (_, i) => ({
    valor: i + 1,
    nome: dayjs().month(i).format("MMMM"),
  }));

  const listar = async () => {
    try {
      const { data } = await Api.api.get("/movimentacoes");
      setDados(data);

      if (data.length > 0) {
        // O ano atual sempre aparece, mesmo sem lançamentos ainda (ex.: começo de janeiro)
        const anos = Array.from(
          new Set([
            dayjs().year(),
            ...data.map((m) => {
              const dataRef =
                m.data_lancamento || m.data_pagamento || m.due_date_vencimento || m.created_at;
              return dataRef ? dayjs(dataRef).year() : dayjs().year();
            }),
          ])
        ).sort((a, b) => b - a);
        setAnosDisponiveis(anos.length > 0 ? anos : [dayjs().year()]);
      }
    } catch (error) {
      console.error("Erro ao carregar movimentações:", error);
    }
  };

  const carregarUsuario = async () => {
    const token = cookie.get("token");
    if (!token) {
      setNome("");
      return;
    }
    try {
      const { data } = await Api.api.get("/usuarios/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNome(data.nome);
    } catch (error) {
      console.error("Erro ao carregar dados do usuário:", error);
      setNome("");
    }
  };

  useEffect(() => {
    listar();
    carregarUsuario();
  }, []);

  // --- Filtros ---
  const noPeriodo = (d) => {
    const dataRef = d.data_lancamento || d.data_pagamento || d.due_date_vencimento;
    if (ano !== "todos" && ano && !(dataRef && dayjs(dataRef).year() === Number(ano))) return false;
    if (mes !== "todos" && mes && !(dataRef && dayjs(dataRef).month() + 1 === Number(mes))) return false;
    return true;
  };

  // Gastos no vale alimentação têm saldo próprio (tela Vale alimentação)
  const despesasSemVale = useMemo(
    () => dados.filter((d) => d.type === "Despesa" && !ehVale(d)),
    [dados]
  );

  // Opções dos filtros: só o que existe nas despesas (sem o vale)
  const opcoesCategoria = useMemo(() => {
    const porId = new Map();
    despesasSemVale.forEach((d) => d.categorias && porId.set(d.categorias.id, d.categorias.nome));
    return [...porId]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  }, [despesasSemVale]);

  // Descrições da categoria escolhida (ou de todas)
  const opcoesDescricao = useMemo(() => {
    const nomes = new Set(
      despesasSemVale
        .filter((d) => !filtroCategoria || d.categoria_id === filtroCategoria.value)
        .map((d) => d.group_name.trim())
    );
    return [...nomes]
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((nome) => ({ value: nome, label: nome }));
  }, [despesasSemVale, filtroCategoria]);

  const dadosFiltradosBase = useMemo(() => {
    return despesasSemVale
      .filter((d) => !filtroCategoria || d.categoria_id === filtroCategoria.value)
      .filter((d) => !filtroDescricao || normalizarTexto(d.group_name) === normalizarTexto(filtroDescricao.value))
      .filter(noPeriodo);
  }, [despesasSemVale, filtroCategoria, filtroDescricao, ano, mes]); // eslint-disable-line react-hooks/exhaustive-deps

  const gastosNoVale = dados.filter((d) => d.type === "Despesa" && ehVale(d) && noPeriodo(d));

  const dadosFiltradosParaTabela = useMemo(() => {
    if (filtroPago === "todos") return dadosFiltradosBase;
    return dadosFiltradosBase.filter((d) =>
      filtroPago === "pagos" ? d.paid === true : d.paid === false
    );
  }, [dadosFiltradosBase, filtroPago]);

  const dadosOrdenados = useMemo(() => {
    let dadosSensiveisAOrdenacao = [...dadosFiltradosParaTabela];
    if (configOrdenacao.chave) {
      dadosSensiveisAOrdenacao.sort((a, b) => {
        // "categoria" vem do objeto incluído pela API (categorias.nome)
        const valorDe = (mov) => (configOrdenacao.chave === "categoria" ? mov.categorias?.nome : mov[configOrdenacao.chave]) || "";
        const valorA = valorDe(a);
        const valorB = valorDe(b);
        let comparacao = 0;
        if (configOrdenacao.chave === "valor") comparacao = Number(valorA) - Number(valorB);
        else if (typeof valorA === "string" && typeof valorB === "string")
          comparacao = valorA.localeCompare(valorB, "pt-BR", { sensitivity: "base" });
        else {
          if (valorA < valorB) comparacao = -1;
          if (valorA > valorB) comparacao = 1;
        }
        return configOrdenacao.direcao === "ascendente" ? comparacao : comparacao * -1;
      });
    }
    return dadosSensiveisAOrdenacao;
  }, [dadosFiltradosParaTabela, configOrdenacao]);

  // Totais
  const atrasados = dadosFiltradosBase.filter(
    (d) =>
      !d.paid &&
      d.due_date_vencimento &&
      dayjs(d.due_date_vencimento).tz(dayjs.tz.guess()).isBefore(dayjs().startOf("day"))
  );
  const pagos = dadosFiltradosBase.filter((d) => d.paid);
  const aPagar = dadosFiltradosBase.filter((d) => !d.paid);
  const totalDespesasVisivel = dadosOrdenados.reduce(
    (acc, curr) => acc + Number(curr.valor),
    0
  );

  const solicitarOrdenacao = (chave) => {
    let direcao = "ascendente";
    if (configOrdenacao.chave === chave && configOrdenacao.direcao === "ascendente")
      direcao = "descendente";
    setConfigOrdenacao({ chave, direcao });
  };

  const IconeOrdenacao = ({ chaveColuna }) => {
    if (configOrdenacao.chave !== chaveColuna) return null;
    return configOrdenacao.direcao === "ascendente" ? <i className="bi bi-arrow-up ms-1"></i> : <i className="bi bi-arrow-down ms-1"></i>;
  };

  const formatarData = (dataISO) => (!dataISO ? "-" : dayjs(dataISO).tz(dayjs.tz.guess()).format("DD/MM/YYYY"));
  const formatarValor = (valor) => Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const togglePago = async (id, pagoAtual) => {
    setLoadingUpdate(true);
    try {
      await Api.api.put(`/movimentacoes/${id}`, { paid: !pagoAtual });
      await listar();
    } catch (error) {
      console.error("Erro ao atualizar pagamento:", error);
      alert("Erro ao atualizar status de pagamento.");
    } finally {
      setLoadingUpdate(false);
    }
  };

  return (
    <div className="container mt-4">
      {/* Cabeçalho */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">Resumo de Despesas</h2>
        {nome && <div className="fw-bold">Bem-vindo, {nome}</div>}
      </div>

      {/* Filtros */}
      <div className="card shadow-sm mb-4">
        <div className="card-body row g-3">
          <div className="col-md-2">
            <label className="form-label fw-bold">Status</label>
            <select className="form-select" value={filtroPago} onChange={(e) => setFiltroPago(e.target.value)}>
              <option value="todos">Todos</option>
              <option value="pagos">Pagos</option>
              <option value="nao-pagos">Não pagos</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label fw-bold">Categoria</label>
            <Select
              styles={estilosSelect}
              options={opcoesCategoria}
              value={filtroCategoria}
              onChange={(opcao) => {
                setFiltroCategoria(opcao);
                setFiltroDescricao(null); // a descrição escolhida pode não existir na nova categoria
              }}
              placeholder="Todas"
              isClearable
              isSearchable
              noOptionsMessage={() => "Nenhuma categoria encontrada"}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-bold">Descrição</label>
            <Select
              styles={estilosSelect}
              options={opcoesDescricao}
              value={filtroDescricao}
              onChange={setFiltroDescricao}
              placeholder="Selecione ou digite..."
              isClearable
              isSearchable
              noOptionsMessage={() => "Nenhuma descrição encontrada"}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label fw-bold">Mês</label>
            <select className="form-select" value={mes} onChange={(e) => setMes(e.target.value)}>
              <option value="todos">Todos</option>
              {mesesDoAno.map(m => <option key={m.valor} value={m.valor}>{m.nome.charAt(0).toUpperCase() + m.nome.slice(1)}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label fw-bold">Ano</label>
            <select className="form-select" value={ano} onChange={(e) => setAno(e.target.value)}>
              <option value="todos">Todos</option>
              {anosDisponiveis.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="d-flex flex-wrap justify-content-between mb-4">
        <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill">
          <strong>{dadosOrdenados.length}</strong><br />Visíveis<br /><span className="text-muted">{formatarValor(totalDespesasVisivel)}</span>
        </div>
        <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill text-danger">
          <strong>{atrasados.length}</strong><br />Atrasado(s)<br /><span>{formatarValor(atrasados.reduce((acc, cur) => acc + Number(cur.valor), 0))}</span>
        </div>
        <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill text-success">
          <strong>{pagos.length}</strong><br />Pago(s)<br /><span>{formatarValor(pagos.reduce((acc, cur) => acc + Number(cur.valor), 0))}</span>
        </div>
        <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill">
          <strong>{aPagar.length}</strong><br />A pagar<br /><span>{formatarValor(aPagar.reduce((acc, cur) => acc + Number(cur.valor), 0))}</span>
        </div>
      </div>

      {gastosNoVale.length > 0 && (
        <div className="alert alert-secondary py-2 small">
          <i className="bi bi-info-circle me-1"></i>
          {gastosNoVale.length} gasto(s) no vale ({formatarValor(somaValores(gastosNoVale))}) não
          entram neste resumo. <Link to="/vales">Ver vale alimentação</Link>
        </div>
      )}

      {/* Tabela */}
      <div className="table-responsive">
        <table className="table table-bordered table-hover align-middle">
          <thead className="cabecalho-tabela">
            <tr>
              <th onClick={() => solicitarOrdenacao("paid")} style={{ cursor: "pointer" }}>Pago <IconeOrdenacao chaveColuna="paid" /></th>
              <th onClick={() => solicitarOrdenacao("group_name")} style={{ cursor: "pointer" }}>Nome do gasto <IconeOrdenacao chaveColuna="group_name" /></th>
              <th onClick={() => solicitarOrdenacao("categoria")} style={{ cursor: "pointer" }}>Categoria <IconeOrdenacao chaveColuna="categoria" /></th>
              <th onClick={() => solicitarOrdenacao("valor")} style={{ cursor: "pointer" }}>Valor <IconeOrdenacao chaveColuna="valor" /></th>
              <th onClick={() => solicitarOrdenacao("due_date_vencimento")} style={{ cursor: "pointer" }}>Vencimento/Pagamento <IconeOrdenacao chaveColuna="due_date_vencimento" /></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {dadosOrdenados.length === 0 && <tr><td colSpan="6" className="text-center">Nenhuma despesa encontrada.</td></tr>}
            {dadosOrdenados.map((mov) => (
              <tr key={mov.id}>
                <td className="text-center">
                  <div className="form-check form-switch d-flex justify-content-center">
                    <input className="form-check-input" type="checkbox" role="switch" checked={mov.paid || false} disabled={loadingUpdate} onChange={() => togglePago(mov.id, mov.paid)} />
                  </div>
                </td>
                <td>
                  {mov.group_name}
                  {mov.necessidade === "evitavel" && (
                    <span className="badge text-bg-warning ms-2" title="Marcado como dava pra evitar">dava pra evitar</span>
                  )}
                </td>
                <td>{mov.categorias?.nome || "-"}</td>
                <td className="fw-bold text-danger">{formatarValor(mov.valor)}</td>
                <td className={mov.paid ? "text-success" : mov.due_date_vencimento && dayjs(mov.due_date_vencimento).tz(dayjs.tz.guess()).isBefore(dayjs().startOf("day")) ? "text-danger" : ""}>
                  {mov.paid ? <>Pago em <br /><strong>{formatarData(mov.data_pagamento)}</strong></> : mov.due_date_vencimento && dayjs(mov.due_date_vencimento).tz(dayjs.tz.guess()).isBefore(dayjs().startOf("day")) ? <>Venceu em <br /><strong>{formatarData(mov.due_date_vencimento)}</strong></> : mov.due_date_vencimento ? <>Vence em <br /><strong>{formatarData(mov.due_date_vencimento)}</strong></> : "Data indefinida"}
                </td>
                <td className="text-center">
                  <Link to={`/Form_Rec_Des/${mov.id}`} className="btn btn-sm btn-outline-secondary"><i className="bi bi-pencil-square"></i> Editar</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
