import { useEffect, useState } from "react";
import Api from "../servico/Api";

// Liga a conta ao bot do Telegram: gera um código de uso único e mostra o link
// t.me/<bot>?start=<código>. Ao tocar em "Começar" no Telegram, o vínculo é feito.
export default function CartaoTelegram() {
  const [status, setStatus] = useState(null); // { configurado, vinculado, bot }
  const [codigo, setCodigo] = useState(null); // { codigo, link, bot, validade_minutos }
  const [erro, setErro] = useState("");
  const [aguarde, setAguarde] = useState(false);

  const carregarStatus = async () => {
    try {
      const { data } = await Api.api.get("/telegram/status");
      setStatus(data);
      if (data.vinculado) setCodigo(null);
    } catch {
      setErro("Não foi possível ver o status do Telegram.");
    }
  };

  useEffect(() => {
    carregarStatus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Enquanto o código está na tela, confere sozinho se o vínculo já foi feito
  useEffect(() => {
    if (!codigo) return undefined;
    const conferir = setInterval(carregarStatus, 4000);
    const expirar = setTimeout(() => setCodigo(null), codigo.validade_minutos * 60 * 1000);
    return () => {
      clearInterval(conferir);
      clearTimeout(expirar);
    };
  }, [codigo]); // eslint-disable-line react-hooks/exhaustive-deps

  const conectar = async () => {
    setErro("");
    setAguarde(true);
    try {
      const { data } = await Api.api.post("/telegram/codigo");
      setCodigo(data);
    } catch (e) {
      setErro(e.response?.data?.erro || "Não foi possível gerar o código.");
    } finally {
      setAguarde(false);
    }
  };

  const desconectar = async () => {
    if (!window.confirm("Desligar o Telegram da sua conta? O bot para de lançar suas mensagens.")) return;
    setAguarde(true);
    try {
      await Api.api.delete("/telegram/vinculo");
      await carregarStatus();
    } catch {
      setErro("Não foi possível desconectar.");
    } finally {
      setAguarde(false);
    }
  };

  let conteudo;
  if (status === null) {
    conteudo = <div className="spinner-border spinner-border-sm" role="status" />;
  } else if (!status.configurado) {
    conteudo = (
      <div className="alert alert-warning small mb-0">
        O bot ainda não foi configurado no servidor (falta o <code>TELEGRAM_BOT_TOKEN</code> no Render).
      </div>
    );
  } else if (status.vinculado) {
    conteudo = (
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="text-success fw-bold">
          <i className="bi bi-check-circle-fill me-1"></i>
          Conectado
          {status.bot && (
            <>
              {" "}ao{" "}
              <a href={`https://t.me/${status.bot}`} target="_blank" rel="noreferrer">
                @{status.bot}
              </a>
            </>
          )}
        </span>
        <button className="btn btn-outline-danger btn-sm" onClick={desconectar} disabled={aguarde}>
          Desconectar
        </button>
      </div>
    );
  } else if (codigo) {
    conteudo = (
      <>
        <a className="btn btn-primary w-100 mb-3" href={codigo.link} target="_blank" rel="noreferrer">
          <i className="bi bi-telegram me-2"></i>Abrir o bot no Telegram
        </a>
        <p className="small mb-1">
          No Telegram, toque em <strong>Começar</strong>. Se o Telegram estiver em outro aparelho,
          procure <strong>@{codigo.bot}</strong> e mande este código:
        </p>
        <div className="fs-3 fw-bold font-monospace text-center my-2 user-select-all">{codigo.codigo}</div>
        <p className="small text-body-secondary text-center mb-0">
          Vale por {codigo.validade_minutos} minutos. Esta tela atualiza sozinha quando conectar.
        </p>
      </>
    );
  } else {
    conteudo = (
      <button className="btn btn-primary" onClick={conectar} disabled={aguarde}>
        <i className="bi bi-telegram me-2"></i>Conectar Telegram
      </button>
    );
  }

  return (
    <div className="card shadow p-4 w-100" style={{ maxWidth: "500px" }}>
      <h5 className="mb-1">
        <i className="bi bi-telegram text-primary me-2"></i>Lançar pelo Telegram
      </h5>
      <p className="small text-body-secondary">
        Mande <em>“gastei 35 no mercado no pix”</em> (ou um áudio) para o bot e o lançamento entra sozinho.
      </p>
      {conteudo}
      {erro && <div className="alert alert-danger small mt-3 mb-0">{erro}</div>}
    </div>
  );
}
