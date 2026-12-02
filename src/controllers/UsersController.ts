
import express, { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { User } from '../entity/User';
import { Situation } from '../entity/Situations';
import { PaginationService } from '../services/paginationService';
import * as yup from 'yup';
import { Not } from 'typeorm';
import bcrypt from 'bcryptjs';

import { verifyToken } from "../middlewares/authMiddleware";

// CRIAR A APLICAÇÃO EXPRESS
const router = express.Router();

// ROTA PARA LISTAR OS USUÁRIOS
router.get("/users", verifyToken, async (req: Request, res: Response) => {
    try {
        const userRepository = AppDataSource.getRepository(User);

        const limite = Number(req.query.limite) || 10;
        const page = Number(req.query.page) || 1;

        const result = await PaginationService.paginate(
            userRepository, page, limite, { id: "DESC" }
        );

        res.status(200).json(result);
        return;

    } catch (error) {
        console.error("Erro ao listar usuários:", error);

        res.status(500).json({
            mensagem: "Erro ao listar usuários"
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

        const user = await userRepository.findOneBy({
            id: id
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        res.status(200).json(user);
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
        // Receber os dados enviados
        const data = req.body;

        // Validar os dados utilizando o Yup
        const schema = yup.object().shape({
            name: yup.string()
                .required("O campo nome é obrigatório")
                .min(3, "O campo nome deve ter no mínimo 3 caracteres"),

            email: yup.string()
                .email("E-mail inválido!")
                .required("O campo e-mail é obrigatório"),

            password: yup.string()
                .required("O campo senha é obrigatório")
                .min(6, "O campo senha deve ter no mínimo 6 caracteres"),

            situation: yup.number()
                .required("O campo situação é obrigatório")
        });

        await schema.validate(data, { abortEarly: false });

        const userRepository = AppDataSource.getRepository(User);

        // Verificar se já existe usuário com o mesmo e-mail
        const existingUser = await userRepository.findOne({
            where: { email: data.email }
        });

        if (existingUser) {
            res.status(400).json({
                message: "Já existe um usuário cadastrado com esse e-mail!"
            });
            return;
        }

        // Criptografar a senha antes de salvar
        //data.password = await bcrypt.hash(data.password, 10);

        // Criar novo usuário
        const newUser = userRepository.create(data);

        // Salvar no banco de dados
        await userRepository.save(newUser);

        res.status(201).json({
            message: "Usuário cadastrado com sucesso!",
            situation: newUser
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
        // Obter o ID do usuário
        const id = Number(req.params.id);

        // Receber os dados enviados
        const data = req.body;

        // Validar o ID
        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        // Validar a senha utilizando o Yup
        const schema = yup.object().shape({
            password: yup.string()
                .required("O campo senha é obrigatório")
                .min(6, "O campo senha deve ter no mínimo 6 caracteres")
        });

        const validatedData = await schema.validate(data, {
            abortEarly: false
        });

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Buscar o usuário pelo ID
        const user = await userRepository.findOneBy({
            id: id
        });

        // Verificar se o usuário foi encontrado
        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // Criptografar a nova senha
        const password = await bcrypt.hash(
            validatedData.password, 10
        );

        // Atualizar a senha
        user.password = password;

        // Salvar as alterações no banco de dados
        await userRepository.save(user);

        // Retornar resposta de sucesso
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

        // Validar os dados utilizando o Yup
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

        // Buscar o usuário pelo ID
        const user = await userRepository.findOneBy({
            id: id
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // Verificar se existe outro usuário com o mesmo e-mail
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

        // Verificar se a situação existe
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

        // Atualizar os dados do usuário
        userRepository.merge(user, {
            name: validatedData.name,
            email: validatedData.email,
            situation: situation
        });

        // Salvar as alterações
        const updatedUser = await userRepository.save(user);

        res.status(200).json({
            message: "Usuário atualizado com sucesso!",
            user: updatedUser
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

        const user = await userRepository.findOneBy({
            id: id
        });

        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // Remover o usuário do banco de dados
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
