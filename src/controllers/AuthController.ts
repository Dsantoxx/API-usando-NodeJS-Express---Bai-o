
import express, { Request, Response } from "express";
import { AuthService } from "../services/AuthService";
import * as yup from "yup";
import { AppDataSource } from "../data-source";
import { User } from "../entity/User";
import crypto from "crypto";

// CRIAR A APLICAÇÃO EXPRESS
const router = express.Router();

// ROTA DE LOGIN
router.post("/", async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({
                message: "Email e senha são obrigatórios",
            });
            return;
        }

        const authService = new AuthService();

        const userData = await authService.login(email, password);

        res.status(200).json({
            message: "Login realizado com sucesso",
            user: userData,
        });
        return;

    } catch (error: any) {
        res.status(401).json({
            message: error.message || "Erro ao realizar o login",
        });
        return;
    }
});

// ROTA DE RECUPERAÇÃO DE SENHA
router.post("/recover-password", async (req: Request, res: Response) => {
    try {
        const data = req.body;

        // LOGS PARA IDENTIFICAR O ERRO
        console.log("==================================");
        console.log("ROTA DE RECUPERAÇÃO ATUALIZADA");
        console.log("DADOS RECEBIDOS:", JSON.stringify(data));
        console.log("==================================");

        // VALIDAR OS DADOS UTILIZANDO O YUP
        const schema = yup.object().shape({
            urlRecoverPassword: yup.string()
                .required("A URL é obrigatória!"),

            email: yup.string()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório!"),
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false,
        });

        console.log("VALIDAÇÃO APROVADA!");

        const userRepository = AppDataSource.getRepository(User);

        // BUSCAR USUÁRIO PELO E-MAIL
        const user = await userRepository.findOneBy({
            email: validatedData.email,
        });

        // VERIFICAR SE O USUÁRIO EXISTE
        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado",
            });
            return;
        }

        console.log("USUÁRIO ENCONTRADO:", user.email);

        // GERAR TOKEN SEGURO DE 64 CARACTERES
        user.recoverPassword = crypto.randomBytes(32).toString("hex");

        // SALVAR TOKEN NO BANCO DE DADOS
        await userRepository.save(user);

        console.log("TOKEN SALVO COM SUCESSO!");

        // RETORNAR RESPOSTA DE SUCESSO
        // LINK NO MESMO FORMATO DO PROFESSOR
        res.status(200).json({
            message: "Gerado o link para recuperar a senha!",
            urlRecoverPassword: `${validatedData.urlRecoverPassword}?email=${validatedData.email}&key=${user.recoverPassword}`,
            key: user.recoverPassword,
        });
        return;

    } catch (error: any) {

        // ERROS DE VALIDAÇÃO
        if (error instanceof yup.ValidationError) {
            console.log("ERRO DE VALIDAÇÃO:", error.errors);

            res.status(400).json({
                message: error.errors,
            });
            return;
        }

        // OUTROS ERROS
        console.error("ERRO AO RECUPERAR SENHA:", error);

        res.status(500).json({
            message: "Erro ao recuperar a senha do usuário",
        });
        return;
    }
});

// EXPORTAR A ROTA
export default router;
