// IMPORTAR BIBLIOTECAS
import express, { Request, Response } from 'express';

// IMPORTAR A CONEXÃO COM O BANCO DE DADOS
import { AppDataSource } from '../data-source';

// IMPORTAR A ENTIDADE USERS
import { User } from '../entity/User';

// IMPORTAR O SERVIÇO DE PAGINAÇÃO
import { PaginationService } from '../services/paginationService';

// IMPORTAR A BIBLIOTECA PARA VALIDAR OS DADOS
import * as yup from 'yup';

// IMPORTAR O NOT PARA IGNORAR O PRÓPRIO ID NA CONSULTA
import { Not } from 'typeorm';

import { ProductCategory } from '../entity/ProductsCategories';

import { Situation } from '../entity/Situations';

// CRIAR A APLICAÇÃO EXPRESS
const router = express.Router();

//CRIAR A LISTA
router.get("/users", async (req: Request, res: Response) => {
    try {
        const UserRepository = AppDataSource.getRepository(User);

        const limite = Number(req.query.limite) || 10;
        const page = Number(req.query.page) || 1;

        const result = await PaginationService.paginate(
            UserRepository, page, limite, { id: "DESC" }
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
// Endereço para acessar a API através de aplicação externa ou verbo GET: http://localhost:8080/users/:id
router.get("/users/:id", async (req: Request, res: Response) => {
    try {

        // OBTER O ID DO USUÁRIO
        const id = Number(req.params.id);

        // VALIDAR O ID
        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        // OBTER O REPOSITÓRIO DA ENTIDADE USER
        const userRepository = AppDataSource.getRepository(User);

        // BUSCAR O USUÁRIO PELO ID
        const user = await userRepository.findOneBy({
            id: id
        });

        // VERIFICAR SE O USUÁRIO FOI ENCONTRADO
        if (!user) {
            res.status(404).json({
                message: "Usuário não encontrado!"
            });
            return;
        }

        // RETORNAR O USUÁRIO ENCONTRADO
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
router.post("/users", async (req: Request, res: Response) => {

    try {

        // Receber os dados enviados no corpo da requisição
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
        const newUser = userRepository.create(data);

        // Salvar o registro no banco de dados
        await userRepository.save(newUser);

        // Retornar resposta de sucesso
        res.status(201).json({
            message: "Usuário cadastrado com sucesso!",
            situation: newUser
        });
        return;

    } catch (error) {

        if (error instanceof yup.ValidationError) {

            // Retornar erros de validação
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        // Retornar erro em caso de falha
        console.error("Erro ao cadastrar usuário:", error);

        res.status(500).json({
            message: "Erro ao cadastrar usuário",
        });
        return;
    }
});



// ROTA PARA ATUALIZAR UM USUÁRIO
router.put("/users/:id", async (req: Request, res: Response) => {

    try {

        // Obter o ID do usuário
        const id = Number(req.params.id);

        // Receber os dados da requisição
        const data = req.body;

        // Validar o ID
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

        // Validar os dados recebidos
        const validatedData = await schema.validate(data, {
            abortEarly: false
        });

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Buscar o usuário pelo ID
        const user = await userRepository.findOneBy({
            id: id
        });

        // Verificar se o usuário existe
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

        // Salvar as alterações no banco de dados
        const updatedUser = await userRepository.save(user);

        // Retornar resposta de sucesso
        res.status(200).json({
            message: "Usuário atualizado com sucesso!",
            user: updatedUser
        });
        return;

    } catch (error) {

        // Erros de validação do Yup
        if (error instanceof yup.ValidationError) {
            res.status(400).json({
                message: error.errors
            });
            return;
        }

        // Erros internos
        console.error("Erro ao editar usuário:", error);

        res.status(500).json({
            message: "Erro ao editar usuário"
        });
        return;
    }
});


// ROTA PARA APAGAR UM USUÁRIO
// Endereço para acessar a API através do verbo DELETE:
// http://localhost:8080/users/:id

router.delete("/users/:id", async (req: Request, res: Response) => {

    try {

        // Obter o ID do usuário a partir dos parâmetros da requisição
        const id = Number(req.params.id);

        // Validar o ID
        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                message: "ID do usuário inválido!"
            });
            return;
        }

        // Obter o repositório da entidade User
        const userRepository = AppDataSource.getRepository(User);

        // Buscar o usuário no banco de dados pelo ID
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

        // Remover o usuário do banco de dados
        await userRepository.remove(user);

        // Retornar resposta de sucesso
        res.status(200).json({
            message: "Usuário apagado com sucesso!"
        });
        return;

    } catch (error) {

        // Retornar erro em caso de falha
        console.error("Erro ao apagar usuário:", error);

        res.status(500).json({
            message: "Erro ao apagar o usuário"
        });
        return;
    }
});

//EXPORTAR A INSTRUÇÃO QUE ESTÁ SENDO EXECUTADA 
export default router;