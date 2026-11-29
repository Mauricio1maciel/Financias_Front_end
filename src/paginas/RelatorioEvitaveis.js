import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { formatarValor, somaValores } from "../componentes/vale";

dayjs.locale("pt-br");

const percentual = (parte, total) => (total > 0 ? Math.round((parte / total) * 100) : 0);
const nomeDoMes = (mes, ano) => {
  const nome = dayjs(`${ano}-${String(mes).padStart(2, "0")}-01`).format("MMMM");
  return nome.charAt(0).toUpperCase() + nome.slice(1);
};

// Para o objetivo de gastar menos: quanto das despesas do mês foi marcado como
// "dava pra evitar" (impulso), em que categorias e comparado com o mês anterior.
export default function RelatorioEvitaveis({ despesasDoPeriodo, despesasMesAnterior, valeDoPeriodo, mes, ano }) {
  const evitaveis = despesasDoPeriodo.filter((d) => d.necessidade === "evitavel");
  const necessarias = despesasDoPeriodo.filter((d) => d.necessidade === "necessario");
  const semMarcacao = despesasDoPeriodo.filter((d) => !d.necessidade);

  const total = somaValores(despesasDoPeriodo);
  const totalEvitavel = somaValores(evitaveis);
  const totalNecessario = somaValores(necessarias);
  const totalSemMarcacao = somaValores(semMarcacao);

  const anteriorEvitavel = somaValores(despesasMesAnterior.filter((d) => d.necessidade === "evitavel"));
  const diferenca = totalEvitavel - anteriorEvitavel;
  const mesAnterior = dayjs(`${ano}-${String(mes).padStart(2, "0")}-01`).subtract(1, "month");

  const valeEvitavel = somaValores(valeDoPeriodo.filter((d) => d.type === "Despesa" && d.necessidade === "evitavel"));

  // Onde está o impulso: categorias com gasto evitável, da maior para a menor
  const porCategoria = Object.values(
    despesasDoPeriodo.reduce((acc, d) => {
      const nome = d.categorias?.nome || "Sem categoria";
      acc[nome] ??= { nome, evitavel: 0, total: 0 };
      acc[nome].total += Number(d.valor);
      if (d.necessidade === "evitavel") acc[nome].evitavel += Number(d.valor);
      return acc;
    }, {})
  )
    .filter((c) => c.evitavel > 0)
    .sort((a, b) => b.evitavel - a.evitavel);

  const titulo = `Necessário x Dava pra evitar — ${nomeDoMes(mes, ano)} de ${ano}`;

  if (despesasDoPeriodo.length === 0) {
    return <p className="text-center fst-italic">Nenhuma despesa em {nomeDoMes(mes, ano)} de {ano}.</p>;
  }

  return (
    <div>
      <h4 className="mb-3">{titulo}</h4>

      <div className="row g-3 mb-3 text-center">
        <div className="col-md-4">
          <div className="card border-warning h-100">
            <div className="card-body">
              <div className="small text-body-secondary">⚠️ Dava pra evitar</div>
              <div className="fs-3 fw-bold text-warning-emphasis">{formatarValor(totalEvitavel)}</div>
              <div className="small">{percentual(totalEvitavel, total)}% das despesas · {evitaveis.length} gasto(s)</div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-success h-100">
            <div className="card-body">
              <div className="small text-body-secondary">✅ Necessário</div>
              <div className="fs-3 fw-bold text-success">{formatarValor(totalNecessario)}</div>
              <div className="small">{percentual(totalNecessario, total)}% das despesas · {necessarias.length} gasto(s)</div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <div className="small text-body-secondary">Sem marcação</div>
              <div className="fs-3 fw-bold">{formatarValor(totalSemMarcacao)}</div>
              <div className="small">{percentual(totalSemMarcacao, total)}% das despesas · {semMarcacao.length} gasto(s)</div>
            </div>
          </div>
        </div>
      </div>

      <p className="mb-4">
        Em {mesAnterior.format("MMMM")}, o que dava pra evitar somou <strong>{formatarValor(anteriorEvitavel)}</strong>
        {anteriorEvitavel > 0 || totalEvitavel > 0 ? (
          diferenca < 0 ? (
            <span className="text-success"> — neste mês foram {formatarValor(-diferenca)} a menos 👏</span>
          ) : diferenca > 0 ? (
            <span className="text-danger"> — neste mês foram {formatarValor(diferenca)} a mais</span>
          ) : (
            <span> — o mesmo valor deste mês</span>
          )
        ) : null}
        .
      </p>

      {evitaveis.length === 0 ? (
        <div className="alert alert-info">
          Nenhuma despesa deste mês foi marcada como <strong>dava pra evitar</strong>. Marque no formulário do
          lançamento ou pelos botões do bot no Telegram, logo depois de cada gasto.
        </div>
      ) : (
        <>
          <h5>Onde está o impulso</h5>
          <div className="table-responsive mb-4">
            <table className="table table-sm table-hover">
              <thead className="cabecalho-tabela">
                <tr>
                  <th>Categoria</th>
                  <th className="text-end">Dava pra evitar</th>
                  <th className="text-end">Total da categoria</th>
                  <th className="text-end">% evitável</th>
                </tr>
              </thead>
              <tbody>
                {porCategoria.map((c) => (
                  <tr key={c.nome}>
                    <td>{c.nome}</td>
                    <td className="text-end fw-bold text-warning-emphasis">{formatarValor(c.evitavel)}</td>
                    <td className="text-end">{formatarValor(c.total)}</td>
                    <td className="text-end">{percentual(c.evitavel, c.total)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h5>Gastos que dava pra evitar ({evitaveis.length})</h5>
          <div className="table-responsive">
            <table className="table table-sm table-hover table-striped">
              <thead className="cabecalho-tabela">
                <tr>
                  <th>Data</th>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th className="text-end">Valor</th>
                </tr>
              </thead>
              <tbody>
                {[...evitaveis]
                  .sort((a, b) => Number(b.valor) - Number(a.valor))
                  .map((d) => (
                    <tr key={d.id}>
                      <td>{dayjs(d.data_lancamento).format("DD/MM/YYYY")}</td>
                      <td>{d.group_name}</td>
                      <td>{d.categorias?.nome || "-"}</td>
                      <td className="text-end">{formatarValor(d.valor)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {valeEvitavel > 0 && (
        <p className="small text-body-secondary mt-3 mb-0">
          Fora destes totais: {formatarValor(valeEvitavel)} em gastos no vale alimentação marcados como dava pra evitar.
        </p>
      )}
    </div>
  );
}
