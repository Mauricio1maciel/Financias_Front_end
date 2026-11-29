import { NavLink } from "react-router-dom";
import {
  FaBars,
  FaChartLine,
  FaCogs,
  FaMoneyBillWave,
  FaPiggyBank,
  FaCommentDots,
  FaPlus,
  FaFileAlt,
  FaMoon,
  FaSun,
  FaUtensils
} from "react-icons/fa";
import { useTema } from "./Tema";

const itensMenu = [
  { rota: "/despesas", icone: FaMoneyBillWave, texto: "Despesas" },
  { rota: "/receitas", icone: FaPiggyBank, texto: "Receitas" },
  { rota: "/vales", icone: FaUtensils, texto: "Vale alimentação" },
  { rota: "/Form_Rec_Des", icone: FaPlus, texto: "Adicionar" },
  { rota: "/relatoriospage", icone: FaChartLine, texto: "Relatórios" },
  { rota: "/relatorioperiodo", icone: FaFileAlt, texto: "Relatório - Detalhado" },
  { rota: "/chat", icone: FaCommentDots, texto: "Chat" },
  { rota: "/configuracoes", icone: FaCogs, texto: "Configurações" },
];

export default function Menu({ isExpanded, toggleMenu }) {
  const { tema, alternarTema } = useTema();
  const textoTema = tema === "dark" ? "Modo claro" : "Modo escuro";
  const centralizar = isExpanded ? "" : "justify-content-center";

  return (
    <div
      className="bg-body-tertiary border-end d-flex flex-column pt-3 min-vh-100 position-fixed top-0 start-0"
      style={{
        width: isExpanded ? "250px" : "60px",
        zIndex: 1030,
        transition: "width 0.3s ease-in-out"
      }}
    >
      <button
        onClick={toggleMenu}
        className="btn btn-outline-secondary d-flex align-items-center justify-content-center mb-3 ms-2"
        style={{ width: '40px', height: '40px' }}
        aria-label={isExpanded ? "Recolher menu" : "Expandir menu"}
      >
        <FaBars size={20} />
      </button>

      <ul className="nav nav-pills flex-column mb-auto">
        {itensMenu.map(({ rota, icone: Icone, texto }) => (
          <li className="nav-item mb-3" key={rota}>
            <NavLink
              to={rota}
              title={texto}
              className={({ isActive }) =>
                `nav-link d-flex align-items-center p-2 rounded ${centralizar} ${
                  isActive ? "bg-primary text-white" : "text-body"
                }`
              }
            >
              <Icone size={20} />
              {isExpanded && <span className="ms-3">{texto}</span>}
            </NavLink>
          </li>
        ))}
      </ul>

      <button
        onClick={alternarTema}
        className={`btn btn-outline-secondary d-flex align-items-center mx-2 mb-3 ${centralizar}`}
        title={textoTema}
        aria-label={textoTema}
      >
        {tema === "dark" ? <FaSun size={18} /> : <FaMoon size={18} />}
        {isExpanded && <span className="ms-2">{textoTema}</span>}
      </button>
    </div>
  );
}
