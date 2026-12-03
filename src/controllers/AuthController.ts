
import express, { Request, Response } from "express";
import { AuthService } from "../services/AuthService";
import * as yup from "yup";
import { AppDataSource } from "../data-source";
import { User } from "../entity/User";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { verifyToken } from "../middlewares/authMiddleware";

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

// Criar a rota para validar o token
// Endereço para acessar a API através da aplicação externa:
// GET http://localhost:8080/validate-token
// Enviar o token no cabeçalho Authorization: Bearer TOKEN

router.get("/validate-token", verifyToken, async (req: Request, res: Response) => {
    res.status(200).json({
        message: "Token válido!",
        userId: (req as any).user.id,
    });
    return;
});

// Criar a rota pública para cadastrar usuário
// Endereço para acessar a API através da aplicação externa com o verbo POST http://localhost:8080/new-users
// A aplicação externa deve indicar que está enviando os dados no formato de objeto Content-Type: application/json
// Dados em formato de objeto
/*
{
    "name": "Adriano",
    "email": "adriano@baiao.com.br",
    "password": "123456",
    "situation": 1
}
*/

router.post("/new-users", async (req: Request, res: Response) => {
    try {
        // Receber os dados enviados no corpo da requisição
        var data = req.body;

        // Validar os dados utilizando o Yup
        const schema = yup.object().shape({
            name: yup.string().required("O campo nome é obrigatório!").min(3, "O campo nome deve ter no mínimo 3 caracteres!"),
            email: yup.string().email("E-mail inválido!").required("O campo e-mail é obrigatório!"),
            password: yup.string().required("O campo senha é obrigatório!").min(6, "O campo senha deve ter no mínimo 6 caracteres!"),
            situation: yup.number().required("O campo situação é obrigatório!"),
        });

        // Verificar se os dados passaram pela validação
        await schema.validate(data, { abortEarly: false });

        // Criar uma instância do repositório de User
        const userRepository = AppDataSource.getRepository(User);

        // Recuperar o registro do banco de dados com o valor da coluna email
        const existingUser = await userRepository.findOne({
            where: { email: data.email }
        });

        // Verificar se já existe um usuário com o mesmo e-mail
        if (existingUser) {
            res.status(400).json({
                message: "Já existe um usuário cadastrado com esse e-mail!",
            });
            return;
        }

        // Criar um novo registro
        userRepository.create(data);

        // Salvar o registro no banco de dados
        const newUser = await userRepository.save(userRepository.create(data));

        // Retornar resposta de sucesso
        res.status(201).json({
            message: "Usuário cadastrado com sucesso!",
            user: newUser
        });
        return;

    } catch (error: any) {
        if (error instanceof yup.ValidationError) {
            // Retornar erros de validação
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        // Retornar erro em caso de falha
        res.status(500).json({
            message: "Erro ao cadastrar usuário!",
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
                .required("A URL é obrigatória!")
                .test(
                    "valid-url",
                    "URL inválida!",
                    (value) => {
                        if (!value) return true;

                        try {
                            const url = new URL(value);

                            return (
                                url.protocol === "http:" ||
                                url.protocol === "https:"
                            );
                        } catch {
                            return false;
                        }
                    }
                ),

            email: yup.string()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório!"),
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false,
        });

        console.log("VALIDAÇÃO APROVADA!");

        // BUSCAR USUÁRIO
        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({
            email: validatedData.email,
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado",
            });
            return;
        }

        console.log("USUÁRIO ENCONTRADO:", user.email);

        // VERIFICAR AS CONFIGURAÇÕES DO E-MAIL
        const emailHost = process.env.EMAIL_HOST;
        const emailPort = Number(process.env.EMAIL_PORT);
        const emailUser = process.env.EMAIL_USER;
        const emailPass = process.env.EMAIL_PASS;
        const emailFrom = process.env.EMAIL_FROM;

        if (
            !emailHost ||
            !emailPort ||
            !emailUser ||
            !emailPass ||
            !emailFrom
        ) {
            console.error("ERRO: Configurações SMTP incompletas!");

            res.status(500).json({
                message: "Configurações do servidor de e-mail incompletas.",
            });
            return;
        }

        // VERIFICAR SE AS CREDENCIAIS FORAM PREENCHIDAS
        if (
            emailUser === "SEU_USUARIO_MAILTRAP" ||
            emailPass === "SUA_SENHA_MAILTRAP"
        ) {
            console.error("ERRO: Credenciais do Mailtrap não configuradas!");

            res.status(500).json({
                message: "Configure o usuário e a senha SMTP do Mailtrap no arquivo .env.",
            });
            return;
        }

        // CONFIGURAR O NODEMAILER
        const transporter = nodemailer.createTransport({
            host: emailHost,
            port: emailPort,
            secure: emailPort === 465,
            auth: {
                user: emailUser,
                pass: emailPass,
            },
        });

        console.log("VERIFICANDO CONEXÃO COM O SERVIDOR SMTP...");

        try {
            await transporter.verify();

            console.log("CONEXÃO SMTP REALIZADA COM SUCESSO!");
        } catch (error: any) {
            console.error("ERRO NA CONEXÃO SMTP:", error);
            console.error("MENSAGEM:", error.message);
            console.error("CÓDIGO:", error.code);
            console.error("RESPOSTA:", error.response);

            res.status(500).json({
                message: "Erro na conexão com o servidor de e-mail. Verifique as credenciais SMTP.",
            });
            return;
        }

        // GERAR TOKEN SEGURO
        user.recoverPassword = crypto.randomBytes(32).toString("hex");

        // SALVAR TOKEN NO BANCO DE DADOS
        await userRepository.save(user);

        console.log("TOKEN SALVO COM SUCESSO!");

        // MONTAR LINK DE RECUPERAÇÃO
        const url = new URL(validatedData.urlRecoverPassword);

        url.searchParams.set("email", validatedData.email);
        url.searchParams.set("key", user.recoverPassword);

        const linkRecoverPassword = url.toString();

        // CRIAR CONTEÚDO DO E-MAIL
        const messageContent = {
            from: emailFrom,
            to: validatedData.email,
            subject: "Recuperar Senha",

            text: `Prezado(a) ${user.name}

Informamos que a sua solicitação de alteração de senha foi recebida com sucesso.

Clique ou copie o link para criar uma nova senha em nosso sistema:

${linkRecoverPassword}

Esta mensagem foi enviada a você pela empresa ${process.env.APP}.

Você está recebendo porque está cadastrado no banco de dados da empresa ${process.env.APP}.

Nenhum e-mail enviado pela empresa ${process.env.APP} terá arquivos anexados ou solicitará o preenchimento de senhas e informações cadastrais.

Se você não solicitou a recuperação de senha, ignore esta mensagem.`,

            html: `
                <h2>Recuperação de Senha</h2>

                <p>Prezado(a) ${user.name}</p>

                <p>
                    Informamos que a sua solicitação de alteração
                    de senha foi recebida com sucesso.
                </p>

                <p>
                    Clique no link abaixo para criar uma nova senha:
                </p>

                <p>
                    <a href="${linkRecoverPassword}">
                        Recuperar minha senha
                    </a>
                </p>

                <p>
                    Ou copie o link:
                    ${linkRecoverPassword}
                </p>

                <p>
                    Esta mensagem foi enviada pela empresa
                    ${process.env.APP}.
                </p>

                <p>
                    Nenhum e-mail enviado pela empresa
                    ${process.env.APP} solicitará sua senha.
                </p>

                <p>
                    Se você não solicitou a recuperação,
                    ignore esta mensagem.
                </p>
            `,
        };

        // ENVIAR O E-MAIL
        console.log("INICIANDO ENVIO DO E-MAIL...");

        try {
            const info = await transporter.sendMail(messageContent);

            console.log("E-MAIL ENVIADO COM SUCESSO!");
            console.log("ID DA MENSAGEM:", info.messageId);

            res.status(200).json({
                message: "Email enviado! Verifique sua caixa de entrada!",
                urlRecoverPassword: linkRecoverPassword,
            });
            return;

        } catch (error: any) {
            console.error("ERRO AO ENVIAR E-MAIL:", error);
            console.error("MENSAGEM:", error.message);
            console.error("CÓDIGO:", error.code);
            console.error("RESPOSTA SMTP:", error.response);

            res.status(500).json({
                message: "E-mail não enviado. Verifique as configurações SMTP.",
            });
            return;
        }

    } catch (error: any) {

        if (error instanceof yup.ValidationError) {
            console.log("ERRO DE VALIDAÇÃO:", error.errors);

            res.status(400).json({
                message: error.errors,
            });
            return;
        }

        console.error("ERRO AO RECUPERAR SENHA:", error);
        console.error("MENSAGEM:", error.message);
        console.error("CÓDIGO:", error.code);
        console.error("RESPOSTA SMTP:", error.response);

        res.status(500).json({
            message: "Erro ao recuperar a senha ou enviar o e-mail",
        });
        return;
    }
});

// ROTA PARA VALIDAR A CHAVE DE RECUPERAÇÃO
router.post("/validate-recover-password", async (req: Request, res: Response) => {
    try {
        const data = req.body;

        const schema = yup.object().shape({
            recoverPassword: yup.string()
                .required("A chave é obrigatória!"),

            email: yup.string()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório!"),
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false,
        });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({
            email: validatedData.email,
            recoverPassword: validatedData.recoverPassword,
        });

        if (!user) {
            res.status(404).json({
                message: "A chave recuperar senha é inválida",
            });
            return;
        }

        res.status(200).json({
            message: "A chave recuperar senha é válida",
        });
        return;

    } catch (error: any) {

        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors,
            });
            return;
        }

        console.error("ERRO AO VALIDAR CHAVE:", error);

        res.status(500).json({
            message: "Erro ao validar a chave de recuperação de senha",
        });
        return;
    }
});

// ROTA PARA ATUALIZAR A SENHA
router.put("/update-password", async (req: Request, res: Response) => {
    try {
        const data = req.body;

        const schema = yup.object().shape({
            recoverPassword: yup.string()
                .required("A chave é obrigatória!"),

            email: yup.string()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório!"),

            password: yup.string()
                .required("O campo senha é obrigatório!")
                .min(6, "O campo senha deve ter no mínimo 6 caracteres"),
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false,
        });

        const userRepository = AppDataSource.getRepository(User);

        const user = await userRepository.findOneBy({
            email: validatedData.email,
            recoverPassword: validatedData.recoverPassword,
        });

        if (!user) {
            res.status(404).json({
                message: "A chave recuperar senha é inválida",
            });
            return;
        }

        // ATUALIZAR SENHA
        user.password = validatedData.password;

        // INVALIDAR CHAVE DE RECUPERAÇÃO
        user.recoverPassword = null as any;

        // SALVAR NO BANCO DE DADOS
        // O @BeforeUpdate DEVE CRIPTOGRAFAR A SENHA
        await userRepository.save(user);

        res.status(200).json({
            message: "Senha atualizada com sucesso!",
        });
        return;

    } catch (error: any) {

        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors,
            });
            return;
        }

        console.error("ERRO AO ATUALIZAR SENHA:", error);

        res.status(500).json({
            message: "Erro ao atualizar a senha",
        });
        return;
    }
});

// EXPORTAR A ROTA
export default router;
