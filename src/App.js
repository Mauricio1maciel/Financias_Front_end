import { lazy, Suspense, useState } from "react";
import { HashRouter, Routes, Route, useLocation } from "react-router-dom";
import "./App.css";

import Menu from "./componentes/Menu";
import { TemaProvider } from "./componentes/Tema";
import Home from "./paginas/Home";
import FormLogin from "./paginas/FormLogin";
import PaginaSegura from "./componentes/PaginaSegura";

// Carregadas só quando abertas: gráficos, PDF e markdown não pesam na primeira visita
const FormRecDes = lazy(() => import("./paginas/Form_Rec_Des"));
const Receitas = lazy(() => import("./paginas/Receita"));
const RelatoriosPage = lazy(() => import("./paginas/RelatoriosPage"));
const Configuracoes = lazy(() => import("./paginas/Configuracoes"));
const FormTrocarSenha = lazy(() => import("./paginas/FormTrocarSenha"));
const FormNovoUsuario = lazy(() => import("./paginas/FormNovoUsuario"));
const Chat = lazy(() => import("./paginas/Chat"));
const Vales = lazy(() => import("./paginas/Vales"));
const RelatorioPeriodo = lazy(() => import("./paginas/RelatorioPorPeriodo"));

function AppContent() {
  const location = useLocation();
  const esconderMenu = location.pathname === "/login";

  const [isExpanded, setIsExpanded] = useState(false);

  const toggleMenu = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Menu */}
      {!esconderMenu && (
        <Menu isExpanded={isExpanded} toggleMenu={toggleMenu} />
      )}

      {/* Conteúdo principal */}
      <main
        className="bg-body text-body"
        style={{
          marginLeft: esconderMenu ? "0px" : isExpanded ? "250px" : "60px",
          flexGrow: 1,
          padding: "2rem",
          transition: "margin-left 0.3s ease-in-out",
        }}
      >
        <Suspense
          fallback={
            <div className="text-center mt-5">
              <div className="spinner-border" role="status">
                <span className="visually-hidden">Carregando...</span>
              </div>
            </div>
          }
        >
        <Routes>
          <Route path="/" element={<PaginaSegura><Home /></PaginaSegura>} />
          <Route path="/despesas" element={<PaginaSegura><Home /></PaginaSegura>} />
          <Route path="/configuracoes" element={<PaginaSegura><Configuracoes /></PaginaSegura>} />
          <Route path="/novousuario" element={<PaginaSegura><FormNovoUsuario /></PaginaSegura>} />
          <Route path="/trocarsenha" element={<PaginaSegura><FormTrocarSenha /></PaginaSegura>} />
          <Route path="/receitas" element={<PaginaSegura><Receitas /></PaginaSegura>} />
          <Route path="/vales" element={<PaginaSegura><Vales /></PaginaSegura>} />
          <Route path="/relatoriospage" element={<PaginaSegura><RelatoriosPage /></PaginaSegura>} />
          <Route path="/relatorioperiodo" element={<PaginaSegura><RelatorioPeriodo /></PaginaSegura>} />
          <Route path="/Form_Rec_Des" element={<PaginaSegura><FormRecDes /></PaginaSegura>} />
          <Route path="/Form_Rec_Des/:id" element={<PaginaSegura><FormRecDes /></PaginaSegura>} />
          <Route path="/chat" element={<PaginaSegura><Chat /></PaginaSegura>} />
          <Route path="/login" element={<FormLogin />} />
          <Route path="*" element={<PaginaSegura><Home /></PaginaSegura>} />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <TemaProvider>
      <HashRouter>
        <AppContent />
      </HashRouter>
    </TemaProvider>
  );
}
