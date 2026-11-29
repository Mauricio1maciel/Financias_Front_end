import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import 'dayjs/locale/pt-br';
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import Api from "../servico/Api";
import cookie from "js-cookie";
import Select from 'react-select';
import { estilosSelect } from '../componentes/estilosSelect';
import { ehVale, somaValores } from '../componentes/vale';

// Configura o Dayjs
dayjs.locale('pt-br');
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault(dayjs.tz.guess());

// Função para corrigir a busca com acentos e maiúsculas/minúsculas
const normalizarTexto = (texto) => {
  if (!texto) return "";
  return texto
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
};

export default function Receitas() {
  const [dados, setDados] = useState([]);
  const [loadingUpdate, setLoadingUpdate] = useState(false);
  const [nome, setNome] = useState("");

  // Estados para os filtros
  const [filtroRecebido, setFiltroRecebido] = useState("todos");
  // Abre sempre no mês atual (dá para trocar para "Todos" no filtro)
  const [mes, setMes] = useState(dayjs().month() + 1);
  const [ano, setAno] = useState(dayjs().year());
  const [anosDisponiveis, setAnosDisponiveis] = useState([]);
  // Categoria = categoria cadastrada; Descrição = nome do lançamento (ex.: "Parcela Saveiro")
  const [filtroCategoria, setFiltroCategoria] = useState(null);
  const [filtroDescricao, setFiltroDescricao] = useState(null);
  
  // Estado para controlar a ordenação
  const [configOrdenacao, setConfigOrdenacao] = useState({ chave: 'due_date_vencimento', direcao: 'descendente' });

  const mesesDoAno = Array.from({ length: 12 }, (_, i) => ({
    valor: i + 1,
    nome: dayjs().month(i).format('MMMM'),
  }));

  const listar = async () => {
    try {
      const { data } = await Api.api.get("/movimentacoes");
      setDados(data);

      if (data.length > 0) {
        // O ano atual sempre aparece, mesmo sem lançamentos ainda (ex.: começo de janeiro)
        const anos = Array.from(new Set([dayjs().year(), ...data.map(m => {
          const dataRef = m.data_lancamento || m.data_pagamento || m.due_date_vencimento || m.created_at;
          return dataRef ? dayjs(dataRef).year() : dayjs().year();
        })])).sort((a, b) => b - a);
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
  
  // --- LÓGICA DE FILTRO CORRIGIDA ---
  // 1. Cria uma base de dados com todos os filtros, EXCETO o de status (recebido/não recebido)
  const noPeriodo = (d) => {
    const dataRef = d.data_lancamento || d.data_pagamento || d.due_date_vencimento;
    if (ano !== 'todos' && ano && !(dataRef && dayjs(dataRef).year() === Number(ano))) return false;
    if (mes !== 'todos' && mes && !(dataRef && (dayjs(dataRef).month() + 1) === Number(mes))) return false;
    return true;
  };

  // Recargas do vale alimentação têm saldo próprio (tela Vale alimentação)
  const receitasSemVale = useMemo(
    () => dados.filter((d) => d.type === "Receita" && !ehVale(d)),
    [dados]
  );

  // Opções dos filtros: só o que existe nas receitas (sem o vale)
  const opcoesCategoria = useMemo(() => {
    const porId = new Map();
    receitasSemVale.forEach((d) => d.categorias && porId.set(d.categorias.id, d.categorias.nome));
    return [...porId]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  }, [receitasSemVale]);

  // Descrições da categoria escolhida (ou de todas)
  const opcoesDescricao = useMemo(() => {
    const nomes = new Set(
      receitasSemVale
        .filter((d) => !filtroCategoria || d.categoria_id === filtroCategoria.value)
        .map((d) => d.group_name.trim())
    );
    return [...nomes]
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((nome) => ({ value: nome, label: nome }));
  }, [receitasSemVale, filtroCategoria]);

  const dadosFiltradosBase = useMemo(() => {
    return receitasSemVale
      .filter((d) => !filtroCategoria || d.categoria_id === filtroCategoria.value)
      .filter((d) => !filtroDescricao || normalizarTexto(d.group_name) === normalizarTexto(filtroDescricao.value))
      .filter(noPeriodo);
  }, [receitasSemVale, filtroCategoria, filtroDescricao, ano, mes]); // eslint-disable-line react-hooks/exhaustive-deps

  const recargasDoVale = dados.filter((d) => d.type === "Receita" && ehVale(d) && noPeriodo(d));

  // 2. Cria a lista para a TABELA, aplicando o filtro de status sobre a base
  const dadosFiltradosParaTabela = useMemo(() => {
    if (filtroRecebido === 'todos') {
      return dadosFiltradosBase;
    }
    return dadosFiltradosBase.filter((d) => {
      if (filtroRecebido === "recebidos") return d.paid === true;
      if (filtroRecebido === "nao-recebidos") return d.paid === false;
      return true;
    });
  }, [dadosFiltradosBase, filtroRecebido]);

  const dadosOrdenados = useMemo(() => {
    let dadosSensiveisAOrdenacao = [...dadosFiltradosParaTabela];
    if (configOrdenacao.chave) {
      dadosSensiveisAOrdenacao.sort((a, b) => {
        // "categoria" vem do objeto incluído pela API (categorias.nome)
        const valorDe = (mov) => (configOrdenacao.chave === 'categoria' ? mov.categorias?.nome : mov[configOrdenacao.chave]) || '';
        const valorA = valorDe(a);
        const valorB = valorDe(b);
        let comparacao = 0;
        if (configOrdenacao.chave === 'valor') {
            comparacao = Number(valorA) - Number(valorB);
        } else if (typeof valorA === 'string' && typeof valorB === 'string') {
            comparacao = valorA.localeCompare(valorB, 'pt-BR', { sensitivity: 'base' });
        } else {
            if (valorA < valorB) comparacao = -1;
            if (valorA > valorB) comparacao = 1;
        }
        return configOrdenacao.direcao === 'ascendente' ? comparacao : comparacao * -1;
      });
    }
    return dadosSensiveisAOrdenacao;
  }, [dadosFiltradosParaTabela, configOrdenacao]);
  
  // 3. Calcula os totais dos cards usando a base (para os cards de status) e os dados da tabela (para o total visível)
  const aReceberVencidas = dadosFiltradosBase.filter((d) => !d.paid && d.due_date_vencimento && dayjs(d.due_date_vencimento).tz(dayjs.tz.guess()).isBefore(dayjs().startOf('day')));
  const recebidas = dadosFiltradosBase.filter((d) => d.paid);
  const aReceber = dadosFiltradosBase.filter((d) => !d.paid);
  const totalReceitasVisivel = dadosOrdenados.reduce((acc, curr) => acc + Number(curr.valor), 0);

  const solicitarOrdenacao = (chave) => {
    let direcao = 'ascendente';
    if (configOrdenacao.chave === chave && configOrdenacao.direcao === 'ascendente') {
      direcao = 'descendente';
    }
    setConfigOrdenacao({ chave, direcao });
  };
  
  const IconeOrdenacao = ({ chaveColuna }) => {
    if (configOrdenacao.chave !== chaveColuna) return null;
    return configOrdenacao.direcao === 'ascendente' ? <i className="bi bi-arrow-up ms-1"></i> : <i className="bi bi-arrow-down ms-1"></i>;
  };

  const formatarData = (dataISO) => {
    if (!dataISO) return "-";
    return dayjs(dataISO).tz(dayjs.tz.guess()).format("DD/MM/YYYY");
  };

  const formatarValor = (valor) => {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const toggleRecebido = async (id, recebidoAtual) => {
    setLoadingUpdate(true);
    try {
      await Api.api.put(`/movimentacoes/${id}`, { paid: !recebidoAtual });
      await listar();
    } catch (error) {
      console.error("Erro ao atualizar status de recebimento:", error);
      alert("Erro ao atualizar status de recebimento. Tente novamente.");
    } finally {
      setLoadingUpdate(false);
    }
  };

  

  return (
    <div className="container mt-4"> 
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Resumo de Receitas</h2>
        <div className="fw-bold fs-5">{nome ? `Bem-vindo, ${nome}` : ""}</div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body row g-3">
          <div className="col-md-2">
            <label className="form-label fw-bold">Status</label>
            <select className="form-select" value={filtroRecebido} onChange={(e) => setFiltroRecebido(e.target.value)}>
              <option value="todos">Todos</option>
              <option value="recebidos">Recebidas</option>
              <option value="nao-recebidos">Não Recebidas</option>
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


        <div className="d-flex flex-wrap justify-content-between mb-4">
          <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill">
            <strong>{dadosOrdenados.length}</strong><br />Visíveis<br />
            <span className="text-muted">{formatarValor(totalReceitasVisivel)}</span>
          </div>
          <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill text-warning-emphasis">
            <strong>{aReceberVencidas.length}</strong><br />Previsão Vencida<br />
            <span>{formatarValor(aReceberVencidas.reduce((acc, cur) => acc + Number(cur.valor), 0))}</span>
          </div>
          <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill text-success">
            <strong>{recebidas.length}</strong><br />Recebida(s)<br />
            <span>{formatarValor(recebidas.reduce((acc, cur) => acc + Number(cur.valor), 0))}</span>
          </div>
          <div className="p-3 bg-body-tertiary rounded shadow-sm me-2 mb-2 text-center flex-fill">
            <strong>{aReceber.length}</strong><br />A Receber<br />
            <span>{formatarValor(aReceber.reduce((acc, cur) => acc + Number(cur.valor), 0))}</span>
          </div>
        </div>
      {recargasDoVale.length > 0 && (
        <div className="alert alert-secondary py-2 small">
          <i className="bi bi-info-circle me-1"></i>
          {recargasDoVale.length} recarga(s) do vale ({formatarValor(somaValores(recargasDoVale))}) não
          entram neste resumo. <Link to="/vales">Ver vale alimentação</Link>
        </div>
      )}
      <div className="table-responsive">
        <table className="table table-bordered table-hover align-middle">
          <thead className="cabecalho-tabela">
            <tr>
              <th onClick={() => solicitarOrdenacao('paid')} style={{ cursor: 'pointer' }}>Recebido <IconeOrdenacao chaveColuna="paid" /></th>
              <th onClick={() => solicitarOrdenacao('group_name')} style={{ cursor: 'pointer' }}>Nome da Receita <IconeOrdenacao chaveColuna="group_name" /></th>
              <th onClick={() => solicitarOrdenacao('categoria')} style={{ cursor: 'pointer' }}>Categoria <IconeOrdenacao chaveColuna="categoria" /></th>
              <th onClick={() => solicitarOrdenacao('valor')} style={{ cursor: 'pointer' }}>Valor <IconeOrdenacao chaveColuna="valor" /></th>
              <th onClick={() => solicitarOrdenacao('due_date_vencimento')} style={{ cursor: 'pointer' }}>Previsão/Recebimento <IconeOrdenacao chaveColuna="due_date_vencimento" /></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {dadosOrdenados.length === 0 && (<tr><td colSpan="6" className="text-center">Nenhuma receita encontrada.</td></tr>)}
            {dadosOrdenados.map((mov) => (
              <tr key={mov.id}>
                <td className="text-center"><div className="form-check form-switch d-flex justify-content-center"><input className="form-check-input" type="checkbox" role="switch" id={`switch-receita-${mov.id}`} checked={mov.paid || false} disabled={loadingUpdate} onChange={() => toggleRecebido(mov.id, mov.paid)}/></div></td>
                <td>{mov.group_name}</td>
                <td>{mov.categorias?.nome || "-"}</td>
                <td className="fw-bold text-success">{formatarValor(mov.valor)}</td>
                <td className={mov.paid ? "text-success" : (mov.due_date_vencimento && dayjs(mov.due_date_vencimento).tz(dayjs.tz.guess()).isBefore(dayjs().startOf('day'))) ? "text-danger" : "text-warning-emphasis"}>
                  {mov.paid ? (<>Recebido em <br/> <strong>{formatarData(mov.data_pagamento)}</strong></>) : mov.due_date_vencimento ? ( dayjs(mov.due_date_vencimento).tz(dayjs.tz.guess()).isBefore(dayjs().startOf('day')) ? (<>Previsão Vencida <br/> <strong>{formatarData(mov.due_date_vencimento)}</strong></>) : (<>Previsto para <br/> <strong>{formatarData(mov.due_date_vencimento)}</strong></>) ) : ("Aguardando recebimento")}
                </td>
                <td className="text-center"><Link to={`/Form_Rec_Des/${mov.id}`} className="btn btn-sm btn-outline-secondary"><i className="bi bi-pencil-square"></i> Editar</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}