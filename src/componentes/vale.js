// Lançamentos em meio de pagamento marcado como "vale" (alimentação/refeição)
// têm saldo próprio e ficam fora dos totais de receitas e despesas.
export const ehVale = (mov) => Boolean(mov?.meio_pagamento?.vale);

export const semVale = (lista) => lista.filter((mov) => !ehVale(mov));

export const somaValores = (lista) => lista.reduce((acc, mov) => acc + Number(mov.valor), 0);

export const formatarValor = (valor) =>
  Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
