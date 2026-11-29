import axios from "axios";
import cookie from "js-cookie";

// npm start usa o backend local (http://localhost:5000); o build de produção
// (npm run deploy) pega a URL do Render no .env.production.
const Api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000"
});

// Lê o token a cada requisição: assim ele vale logo após o login
// e deixa de ser enviado assim que o cookie é removido no "Sair".
Api.interceptors.request.use((config) => {
  const token = cookie.get("token");
  if (token) {
    config.headers.token = token;
  }
  return config;
});

Api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const status = error.response?.status;

    // O backend responde 402 para token ausente, inválido ou expirado
    if (status === 401 || status === 402) {
      cookie.remove('token');

      // HashRouter: "/login" puro sairia do app no GitHub Pages
      if (!window.location.hash.startsWith('#/login')) {
        window.location.hash = '#/login';
      }

      console.error("Sessão expirada, redirecionando para o login.");
    }

    return Promise.reject(error);
  }
);
export default {
  api: Api
};
