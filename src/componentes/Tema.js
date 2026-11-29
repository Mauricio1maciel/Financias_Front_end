import { createContext, useContext, useEffect, useState } from "react";

// Mesma chave usada antes, para manter a escolha de quem já tinha trocado o tema
const CHAVE_TEMA = "theme";

const TemaContext = createContext(null);

function lerTemaSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    return salvo === "dark" || salvo === "light" ? salvo : null;
  } catch {
    return null;
  }
}

function temaDoSistema() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// O script em public/index.html já aplicou o tema antes do React carregar,
// então o estado nasce com o valor certo (sem "piscar" o tema claro).
function temaInicial() {
  const aplicado = document.documentElement.getAttribute("data-bs-theme");
  if (aplicado === "dark" || aplicado === "light") return aplicado;
  return lerTemaSalvo() || temaDoSistema();
}

export function TemaProvider({ children }) {
  const [tema, setTema] = useState(temaInicial);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", tema);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", tema === "dark" ? "#212529" : "#ffffff");
  }, [tema]);

  // Enquanto o usuário não escolher um tema, acompanha o do sistema operacional
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return;

    const aoMudarSistema = (evento) => {
      if (!lerTemaSalvo()) setTema(evento.matches ? "dark" : "light");
    };

    media.addEventListener("change", aoMudarSistema);
    return () => media.removeEventListener("change", aoMudarSistema);
  }, []);

  const alternarTema = () => {
    const novo = tema === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(CHAVE_TEMA, novo);
    } catch {
      // navegação privada pode bloquear o localStorage; o tema só não fica salvo
    }
    setTema(novo);
  };

  // Chart.js desenha em canvas e não enxerga as variáveis CSS do Bootstrap
  const coresGrafico =
    tema === "dark"
      ? { texto: "#dee2e6", grade: "rgba(255, 255, 255, 0.12)", borda: "#212529" }
      : { texto: "#495057", grade: "rgba(0, 0, 0, 0.1)", borda: "#ffffff" };

  return (
    <TemaContext.Provider value={{ tema, alternarTema, coresGrafico }}>
      {children}
    </TemaContext.Provider>
  );
}

export function useTema() {
  return useContext(TemaContext);
}
