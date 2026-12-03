
import express, { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entity/User";
import { Situation } from "../entity/Situations";
import { PaginationService } from "../services/paginationService";
import * as yup from "yup";
import { Not } from "typeorm";
import { verifyToken } from "../middlewares/authMiddleware";

// CRIAR A APLICAÇÃO EXPRESS
const router = express.Router();

// REMOVER DADOS SENSÍVEIS DO RETORNO
const formatUser = (user: User) => {
    const { password, recoverPassword, ...userData } = user;
    return userData;
};

// ROTA PARA LISTAR OS USUÁRIOS
router.get("/users", verifyToken, async (req: Request, res: Response) => {
    try {
        const userRepository = AppDataSource.getRepository(User);

        const limite = Number(req.query.limite) || 10;
        const page = Number(req.query.page) || 1;

        if (
            !Number.isInteger(limite) ||
            limite <= 0 ||
            !Number.isInteger(page) ||
            page <= 0
        ) {
            res.status(400).json({
                message: "Página ou limite inválido!"
            });
            return;
        }

        const result = await PaginationService.paginate(
            userRepository,
            page,
            limite,
            { id: "DESC" },
            { situation: true }
        );

        res.status(200).json({
            ...result,
            data: result.data.map(formatUser)
        });
        return;

    } catch (error) {
        console.error("Erro ao listar usuários:", error);

        res.status(500).json({
            message: "Erro ao listar usuários"
        });
        return;
    }
});

// ROTA PARA VISUALIZAR UM USUÁRIO ESPECÍFICO
router.get("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        const userRepository = AppDataSource.getRepository(User);

        // BUSCAR USUÁRIO COM OS DADOS DA SITUAÇÃO
        const user = await userRepository.findOne({
            where: { id: id },
            relations: {
                situation: true
            }
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        res.status(200).json(formatUser(user));
        return;

    } catch (error) {
        console.error("Erro ao visualizar usuário:", error);

        res.status(500).json({
            message: "Erro ao visualizar o usuário"
        });
        return;
    }
});

// ROTA PARA CADASTRAR UM NOVO USUÁRIO
router.post("/users", verifyToken, async (req: Request, res: Response) => {
    try {
        const data = req.body;

        // VALIDAR OS DADOS UTILIZANDO O YUP
        const schema = yup.object().shape({
            name: yup.string()
                .trim()
                .required("O campo nome é obrigatório")
                .min(3, "O campo nome deve ter no mínimo 3 caracteres"),

            email: yup.string()
                .trim()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório"),

            password: yup.string()
                .required("O campo senha é obrigatório")
                .min(6, "O campo senha deve ter no mínimo 6 caracteres"),

            situation: yup.number()
                .typeError("A situação deve ser um número")
                .integer("A situação deve ser um número inteiro")
                .positive("A situação deve ser maior que zero")
                .required("O campo situação é obrigatório")
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false
        });

        const userRepository = AppDataSource.getRepository(User);
        const situationRepository = AppDataSource.getRepository(Situation);

        // VERIFICAR SE O E-MAIL JÁ EXISTE
        const existingUser = await userRepository.findOne({
            where: {
                email: validatedData.email
            }
        });

        if (existingUser) {
            res.status(400).json({
                message: "Já existe um usuário cadastrado com esse e-mail!"
            });
            return;
        }

        // VERIFICAR SE A SITUAÇÃO EXISTE
        const situation = await situationRepository.findOneBy({
            id: validatedData.situation
        });

        if (!situation) {
            res.status(404).json({
                message: "Situação não encontrada!"
            });
            return;
        }

        // CRIAR O NOVO USUÁRIO
        const newUser = userRepository.create({
            name: validatedData.name,
            email: validatedData.email,
            password: validatedData.password,
            situation: situation
        });

        // SALVAR NO BANCO DE DADOS
        // O @BeforeInsert DA ENTIDADE CRIPTOGRAFA A SENHA
        const savedUser = await userRepository.save(newUser);

        res.status(201).json({
            message: "Usuário cadastrado com sucesso!",
            user: formatUser(savedUser)
        });
        return;

    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        console.error("Erro ao cadastrar usuário:", error);

        res.status(500).json({
            message: "Erro ao cadastrar usuário"
        });
        return;
    }
});

// ROTA PARA ATUALIZAR A SENHA DO USUÁRIO
router.put("/users-password/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const data = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        const schema = yup.object().shape({
            password: yup.string()
                .required("O campo senha é obrigatório")
                .min(6, "O campo senha deve ter no mínimo 6 caracteres")
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false
        });

        const userRepository = AppDataSource.getRepository(User);

        // BUSCAR USUÁRIO PELO ID
        const user = await userRepository.findOneBy({
            id: id
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // ATRIBUIR A NOVA SENHA
        // O @BeforeUpdate DA ENTIDADE DEVE CRIPTOGRAFÁ-LA
        user.password = validatedData.password;

        // SALVAR AS ALTERAÇÕES
        await userRepository.save(user);

        res.status(200).json({
            message: "Senha do usuário atualizada com sucesso!"
        });
        return;

    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        console.error("Erro ao editar senha:", error);

        res.status(500).json({
            message: "Erro ao editar a senha do usuário"
        });
        return;
    }
});

// ROTA PARA ATUALIZAR UM USUÁRIO
router.put("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const data = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        const schema = yup.object().shape({
            name: yup.string()
                .trim()
                .required("O campo nome é obrigatório")
                .min(3, "O campo nome deve ter no mínimo 3 caracteres"),

            email: yup.string()
                .trim()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório"),

            situation: yup.number()
                .typeError("A situação deve ser um número")
                .integer("A situação deve ser um número inteiro")
                .positive("A situação deve ser maior que zero")
                .required("O campo situação é obrigatório")
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false
        });

        const userRepository = AppDataSource.getRepository(User);

        // BUSCAR O USUÁRIO PELO ID
        const user = await userRepository.findOne({
            where: { id: id },
            relations: {
                situation: true
            }
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // VERIFICAR SE EXISTE OUTRO USUÁRIO COM O MESMO E-MAIL
        const existingUser = await userRepository.findOne({
            where: {
                email: validatedData.email,
                id: Not(id)
            }
        });

        if (existingUser) {
            res.status(400).json({
                message: "Já existe um usuário cadastrado com esse e-mail!"
            });
            return;
        }

        // VERIFICAR SE A SITUAÇÃO EXISTE
        const situationRepository = AppDataSource.getRepository(Situation);

        const situation = await situationRepository.findOneBy({
            id: validatedData.situation
        });

        if (!situation) {
            res.status(404).json({
                message: "Situação não encontrada!"
            });
            return;
        }

        // ATUALIZAR OS DADOS DO USUÁRIO
        userRepository.merge(user, {
            name: validatedData.name,
            email: validatedData.email,
            situation: situation
        });

        // SALVAR AS ALTERAÇÕES
        const updatedUser = await userRepository.save(user);

        res.status(200).json({
            message: "Usuário atualizado com sucesso!",
            user: formatUser(updatedUser)
        });
        return;

    } catch (error) {
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        console.error("Erro ao editar usuário:", error);

        res.status(500).json({
            message: "Erro ao editar usuário"
        });
        return;
    }
});

// ROTA PARA APAGAR UM USUÁRIO
router.delete("/users/:id", verifyToken, async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        const userRepository = AppDataSource.getRepository(User);

        // BUSCAR O USUÁRIO
        const user = await userRepository.findOneBy({
            id: id
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // REMOVER O USUÁRIO DO BANCO DE DADOS
        await userRepository.remove(user);

        res.status(200).json({
            message: "Usuário apagado com sucesso!"
        });
        return;

    } catch (error) {
        console.error("Erro ao apagar usuário:", error);

        res.status(500).json({
            message: "Erro ao apagar o usuário"
        });
        return;
    }
});

// EXPORTAR AS ROTAS
export default router;
