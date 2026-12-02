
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

// ROTA PARA VALIDAR A CHAVE DE RECUPERAÇÃO DE SENHA
router.post("/validate-recover-password", async (req: Request, res: Response) => {
    try {
        // RECEBER OS DADOS ENVIADOS NA REQUISIÇÃO
        const data = req.body;

        // VALIDAR OS DADOS UTILIZANDO O YUP
        const schema = yup.object().shape({
            recoverPassword: yup.string()
                .required("A chave é obrigatória!"),

            email: yup.string()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório!"),
        });

        // VERIFICAR SE OS DADOS PASSARAM PELA VALIDAÇÃO
        const validatedData = await schema.validate(data, {
            abortEarly: false
        });

        // CRIAR UMA INSTÂNCIA DO REPOSITÓRIO DE USER
        const userRepository = AppDataSource.getRepository(User);

        // RECUPERAR O REGISTRO DO BANCO DE DADOS
        const user = await userRepository.findOneBy({
            email: validatedData.email,
            recoverPassword: validatedData.recoverPassword
        });

        // VERIFICAR SE EXISTE UM USUÁRIO COM O E-MAIL E A CHAVE
        if (!user) {
            res.status(404).json({
                message: "A chave recuperar senha é inválida",
            });
            return;
        }

        // RETORNAR RESPOSTA DE SUCESSO
        // MESMO FORMATO DO PROFESSOR
        res.status(200).json({
            message: "A chave recuperar senha é válida",
        });
        return;


    } catch (error: any) {

        // RETORNAR ERROS DE VALIDAÇÃO
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        // RETORNAR ERRO EM CASO DE FALHA
        console.error("Erro ao validar chave:", error);

        res.status(500).json({
            message: "Erro ao validar a chave de recuperação de senha",
        });
        return;
    }
});

// Criar a rota para atualizar a senha
// Endereço para acessar a api através da aplicação externa com o verbo POST http://localhost:8080/update-password
// A aplicação externa deve enviar os dados no formato de objeto Content-Type: application/json
// Dados em formato de objeto
/*
{
    "recoverPassword": "chave-recuperar-senha",
    "email": "baiao@baiao.com.br",
    "password": "123456"
}

// Exportar a instrução da rota
*/

router.put("/update-password", async (req: Request, res: Response) => {
    try {
        // Receber os dados enviados no corpo da requisição
        var data = req.body;

        // Validar os dados utilizando o Yup
        const schema = yup.object().shape({
            recoverPassword: yup.string().required("A chave é obrigatória!"),
            email: yup.string().email("E-mail inválido!").required("O campo e-mail é obrigatório!"),
            password: yup.string().required("O campo senha é obrigatório").min(6, "O campo senha deve ter no mínimo 6 caracteres"),
        });

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });

        // Criar uma instância do repositório de User
        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o registro do banco de dados com o valor da coluna email
        const user = await userRepository.findOneBy({
            email: data.email,
            recoverPassword: data.recoverPassword
        });

        // Verificar se já existe um usuário com o mesmo e-mail
        if (!user) {
            res.status(404).json({
                message: "A chave recuperar senha é inválida",
            });
            return;
        }

        // Atribuir valor nulo para a coluna recoverPassword
        data.recoverPassword = null;

        // Atualizar os dados do usuário
        userRepository.merge(user, data);

        // Salvar as alterações no banco de dados
        await userRepository.save(user);

        res.status(200).json({
            message: "Senha atualizada com sucesso!",
        });
        return;

    } catch (error: any) {

        // RETORNAR ERROS DE VALIDAÇÃO
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        // RETORNAR ERRO EM CASO DE FALHA
        console.error("Erro ao validar chave:", error);

        res.status(500).json({
            message: "Erro ao validar a chave de recuperação de senha",
        });
        return;
    }
});


// EXPORTAR A ROTA
export default router;
