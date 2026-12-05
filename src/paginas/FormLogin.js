import { useNavigate } from "react-router-dom";
import { useState } from "react"
import cookie from "js-cookie";
import Api, { OPCOES_COOKIE } from "../servico/Api";


export default function FormLogin(){
    const navegacao = useNavigate();
    
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
        const [erro, setErro] = useState('');

    const login = async (evento) => {
        evento.preventDefault();
        setErro('');
        let body = {
            "senha": senha,
            "email": email
        };

        try{
        const resposta = await Api.api.put('/usuarios/login',body);
        if(resposta.status === 200){
           const token = resposta.data;
           cookie.set('token', token, OPCOES_COOKIE);
           navegacao('/');
        }
        }
        catch (erro) {
            if (erro.response && (erro.response.status === 401 || erro.response.status === 404)) {
                setErro("E-mail ou senha inválidos.");
            } else if (erro.response?.status === 429) {
                setErro("Muitas tentativas erradas. Aguarde alguns minutos e tente de novo.");
            } else {
                setErro("Erro ao tentar fazer login. Tente novamente.");
            }
            
        }
    }

    return(
        <>
    <div className="container vh-100 d-flex justify-content-center align-items-center">
        <div className="w-100" style={{ maxWidth: "400px" }}>
            <h1 className="text-center mb-4">Login</h1>
            
            <form onSubmit={login}>
                <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                       E-mail
                    </label>
                    <input
                        type="text"
                        id="email"
                        className="form-control"
                        value={email}
                        onChange={(evento) => setEmail(evento.target.value)}
                    />
                </div>
                <div className="mb-3">
                    <label htmlFor="senha" className="form-label">
                       Senha
                    </label>
                    <input
                        type="password"
                        id="senha"
                        className="form-control"
                        value={senha}
                        onChange={(evento) => setSenha(evento.target.value)}
                    />
                </div>
                
                {erro && <div className="alert alert-danger py-2">{erro}</div>}

                <button 
                    type="submit" 
                    className="btn btn-primary w-100"
                >
                    Entrar
                </button>
            </form>
        </div>
    </div>
</>
    );
};