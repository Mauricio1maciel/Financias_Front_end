import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import Select from "react-select";
import Api from "../servico/Api";
import { estilosSelect } from "../componentes/estilosSelect";

export default function FormRecDes() {
  const navigate = useNavigate();
  const { id } = useParams();
  // A tela do vale abre o formulário já com tipo e meio: ?tipo=Despesa&meio=4
  const [parametros] = useSearchParams();

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Estados dos campos
  const [type, setType] = useState(id ? "" : parametros.get("tipo") || "");
  const [group_name, setGroupName] = useState("");
  const [valor, setValor] = useState("");
  const [paid, setPaid] = useState(false);
  // Só despesas: "necessario", "evitavel" ou null (não marcada)
  const [necessidade, setNecessidade] = useState(null);

  const [categoriaId, setCategoriaId] = useState("");
  const [meioPagamentoId, setMeioPagamentoId] = useState(id ? "" : parametros.get("meio") || "");

  const [categorias, setCategorias] = useState([]);
  const [meiosPagamento, setMeiosPagamento] = useState([]);

  const [dataLancamento, setDataLancamento] = useState("");
  const [dueDateVencimento, setDueDateVencimento] = useState("");

  // Vale alimentação/refeição: saldo separado, sem vencimento e sempre "pago"
  const meioSelecionado = meiosPagamento.find((m) => String(m.id) === String(meioPagamentoId));
  const ehVale = Boolean(meioSelecionado?.vale);
  const meiosComuns = meiosPagamento.filter((m) => !m.vale);
  const meiosVale = meiosPagamento.filter((m) => m.vale);

  // Opções dos campos com pesquisa (react-select): clica para escolher ou digita para filtrar
  const paraOpcao = (item) => ({ value: item.id, label: item.nome });
  const opcoesMeio = meiosVale.length === 0
    ? meiosComuns.map(paraOpcao)
    : [
        { label: "Dinheiro, PIX e cartões", options: meiosComuns.map(paraOpcao) },
        { label: "Vales (saldo separado)", options: meiosVale.map(paraOpcao) },
      ];
  const opcoesCategoria = categorias.map(paraOpcao);
  const categoriaSelecionada = opcoesCategoria.find((o) => String(o.value) === String(categoriaId)) || null;

  const voltar = () => navigate(ehVale ? "/vales" : "/");

  // Carregar dados e listas
  useEffect(() => {
    const init = async () => {
      await carregarListas();
      if (id) await carregarDados();
      setCarregando(false);
    };
    init();
  }, [id]);

  const carregarListas = async () => {
    try {
      const [catRes, meioRes] = await Promise.all([
        Api.api.get("/categorias"),
        Api.api.get("/meios-pagamento"),
      ]);
      setCategorias(catRes.data);
      setMeiosPagamento(meioRes.data);
    } catch {
      alert("Erro ao carregar categorias ou meios de pagamento");
    }
  };

  const carregarDados = async () => {
    try {
      const { data } = await Api.api.get(`/movimentacoes/${id}`);

      setType(data.type || "");
      setGroupName(data.group_name || "");
      setValor(data.valor != null ? String(data.valor) : "");
      setPaid(!!data.paid);
      setNecessidade(data.necessidade || null);

      setCategoriaId(data.categoria_id || "");
      setMeioPagamentoId(data.meio_pagamento_id || "");

      setDataLancamento(
        data.data_lancamento
          ? dayjs(data.data_lancamento).format("YYYY-MM-DD")
          : ""
      );

      setDueDateVencimento(
        data.due_date_vencimento
          ? dayjs(data.due_date_vencimento).format("YYYY-MM-DD")
          : ""
      );
    } catch {
      alert("Erro ao carregar dados");
    }
  };

  // Salvar
  const salvar = async () => {
    if (salvando) return;

    if (!type || !group_name || !valor || !categoriaId || !meioPagamentoId) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }

    setSalvando(true);

    const dados = {
      type,
      group_name,
      valor: parseFloat(valor),
      paid,
      categoria_id: categoriaId,
      meio_pagamento_id: meioPagamentoId,
      data_lancamento: dataLancamento || dayjs().format("YYYY-MM-DD"),
      due_date_vencimento: ehVale ? null : dueDateVencimento || null,
      necessidade: type === "Despesa" ? necessidade : null,
    };

    try {
      if (id) {
        await Api.api.put(`/movimentacoes/${id}`, dados);
      } else {
        await Api.api.post("/movimentacoes", dados);
      }
      voltar();
    } catch (erro) {
      alert(erro.response?.data?.erro || "Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  };

  // Excluir
  const excluir = async () => {
    if (window.confirm("Deseja realmente excluir este registro?")) {
      try {
        await Api.api.delete(`/movimentacoes/${id}`);
        voltar();
      } catch (erro) {
        console.error("Erro ao excluir:", erro);
        alert("Erro ao excluir o registro. Verifique o console.");
      }
    }
  };

  return (
    <div className="container mt-4" style={{ maxWidth: "700px" }}>
      <div className="card shadow-sm">
        {/* Cabeçalho igual ao da imagem */}
        <div className="card-header bg-primary text-white">
          <h4 className="mb-0">{id ? "Editar Lançamento" : "Novo Lançamento"}</h4>
        </div>
        
        <div className="card-body">
          {carregando ? (
            <p className="text-center mt-3">Carregando...</p>
          ) : (
            <form>
              {/* LINHA 1: Tipo e Meio de Pagamento */}
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Receita ou Despesa</label>
                  <select
                    className="form-select"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    <option value="Receita">{ehVale ? "Recarga do vale" : "Receita"}</option>
                    <option value="Despesa">{ehVale ? "Gasto no vale" : "Despesa"}</option>
                  </select>
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label" htmlFor="meioPagamento">Meio de Pagamento</label>
                  <Select
                    inputId="meioPagamento"
                    styles={estilosSelect}
                    options={opcoesMeio}
                    value={meioSelecionado ? paraOpcao(meioSelecionado) : null}
                    onChange={(opcao) => setMeioPagamentoId(opcao ? opcao.value : "")}
                    placeholder="Selecione ou digite..."
                    noOptionsMessage={() => "Nenhum meio de pagamento encontrado"}
                    isSearchable
                  />
                </div>
              </div>

              {ehVale && (
                <div className="alert alert-info py-2 small">
                  <i className="bi bi-info-circle me-1"></i>
                  Lançamento no vale: não entra nos totais de receitas e despesas, só no saldo
                  de <strong>{meioSelecionado.nome}</strong>. Use <em>Recarga</em> para o crédito
                  que cai no cartão e <em>Gasto</em> para as compras.
                </div>
              )}

              {/* LINHA 2: Categoria e Valor */}
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label" htmlFor="categoria">Categoria</label>
                  <Select
                    inputId="categoria"
                    styles={estilosSelect}
                    options={opcoesCategoria}
                    value={categoriaSelecionada}
                    onChange={(opcao) => setCategoriaId(opcao ? opcao.value : "")}
                    placeholder="Selecione ou digite..."
                    noOptionsMessage={() => "Nenhuma categoria encontrada"}
                    isSearchable
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Valor</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                  />
                </div>
              </div>

              {/* LINHA 3: Descrição */}
              <div className="mb-3">
                <label className="form-label">Descrição</label>
                <input
                  type="text"
                  className="form-control"
                  value={group_name}
                  onChange={(e) => setGroupName(e.target.value)}
                />
              </div>

              {/* LINHA 4: Datas */}
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Data do Lançamento</label>
                  <input
                    type="date"
                    className="form-control"
                    value={dataLancamento}
                    onChange={(e) => setDataLancamento(e.target.value)}
                  />
                </div>

                {!ehVale && (
                <div className="col-md-6 mb-3">
                  <label className="form-label">Data de Vencimento</label>
                  <input
                    type="date"
                    className="form-control"
                    value={dueDateVencimento}
                    onChange={(e) => setDueDateVencimento(e.target.value)}
                  />
                </div>
                )}
              </div>

              {/* Checkbox de despesa paga */}
              {type === "Despesa" && (
                <div className="mb-3">
                  <label className="form-label d-block">Esse gasto era necessário?</label>
                  <div className="btn-group flex-wrap" role="group" aria-label="Esse gasto era necessário?">
                    <input type="radio" className="btn-check" name="necessidade" id="necessidade-nenhuma"
                      checked={!necessidade} onChange={() => setNecessidade(null)} />
                    <label className="btn btn-outline-secondary" htmlFor="necessidade-nenhuma">Não marcar</label>

                    <input type="radio" className="btn-check" name="necessidade" id="necessidade-sim"
                      checked={necessidade === "necessario"} onChange={() => setNecessidade("necessario")} />
                    <label className="btn btn-outline-success" htmlFor="necessidade-sim">✅ Necessário</label>

                    <input type="radio" className="btn-check" name="necessidade" id="necessidade-evitavel"
                      checked={necessidade === "evitavel"} onChange={() => setNecessidade("evitavel")} />
                    <label className="btn btn-outline-warning" htmlFor="necessidade-evitavel">⚠️ Dava pra evitar</label>
                  </div>
                  <div className="form-text">No fim do mês, o relatório mostra quanto foi gasto por impulso.</div>
                </div>
              )}

              {type === "Despesa" && !ehVale && (
                <div className="form-check mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="paid"
                    checked={paid}
                    onChange={(e) => setPaid(e.target.checked)}
                  />
                  <label htmlFor="paid" className="form-check-label">
                    Despesa paga
                  </label>
                </div>
              )}
            </form>
          )}
        </div>

        {/* RODAPÉ: Botões alinhados à direita */}
        <div className="card-footer text-end">
          <button
            type="button"
            className="btn btn-primary me-2"
            onClick={salvar}
            disabled={salvando || carregando}
          >
            {salvando ? "Salvando..." : "Salvar"}
          </button>

          <button
            type="button"
            className="btn btn-secondary me-2"
            onClick={voltar}
          >
            Cancelar
          </button>

          {id && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={excluir}
            >
              Excluir
            </button>
          )}
        </div>
      </div>
    </div>
  );
}