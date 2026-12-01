
import express, { Request, Response } from 'express';
import { AuthService } from "../services/AuthService";


// CRIAR A APLICAÇÃO EXPRESS
const router = express.Router();

// Criar a rota post principal
router.post("/", async (req: Request, res: Response) => {
    try {
        // Extrair 'email' e 'password' do corpo da requisição
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({
                message: "Email e senha são obrigatórios",
            });
            return;
        }

        // Criar uma instância do serviço de autenticação
        const authService = new AuthService();

        // Chamar o método 'login' para validar as credenciais e obter os dados do usuário
        const userData = await authService.login(email, password);

        res.status(200).json({
            message: "Login realizado com sucesso",
            user: userData
        });
        return;

    } catch (error: any) {
        // Retornar erro em caso de falha
        res.status(401).json({
            message: error.message || "Erro ao realizar o login",
        });
        return;
    }
});

// EXPORTAR A ROTA
export default router;