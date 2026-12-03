
import express, { Request, Response } from "express";
import { Product } from "../entity/Products";
import { ProductCategory } from "../entity/ProductsCategories";
import { ProductSituation } from "../entity/ProductsSituations";
import { AppDataSource } from "../data-source";
import { PaginationService } from "../services/paginationService";
import slugify from "slugify";
import * as yup from "yup";
import { Not } from "typeorm";

// CRIAR A APLICAÇÃO EXPRESS
const router = express.Router();

// VALIDAR OS DADOS DO PRODUTO
const productSchema = yup.object().shape({
    name: yup.string()
        .trim()
        .required("O campo nome é obrigatório")
        .min(3, "O nome deve ter no mínimo 3 caracteres")
        .max(255, "O nome deve ter no máximo 255 caracteres"),

    slug: yup.string()
        .trim()
        .required("O campo slug é obrigatório")
        .min(3, "O slug deve ter no mínimo 3 caracteres")
        .max(255, "O slug deve ter no máximo 255 caracteres"),

    productCategoryId: yup.number()
        .typeError("A categoria deve ser um número")
        .integer("A categoria deve ser um número inteiro")
        .positive("A categoria deve ser válida")
        .required("A categoria é obrigatória"),

    productSituationId: yup.number()
        .typeError("A situação deve ser um número")
        .integer("A situação deve ser um número inteiro")
        .positive("A situação deve ser válida")
        .required("A situação é obrigatória")
});

// FUNÇÃO PARA GERAR O SLUG
const generateSlug = (name: string): string => {
    return slugify(name, {
        lower: true,
        strict: true,
        trim: true
    });
};

// FUNÇÃO PARA TRATAR ERROS
const handleError = (
    error: unknown,
    res: Response,
    message: string
): void => {

    if (error instanceof yup.ValidationError) {
        res.status(400).json({
            message: error.errors
        });
        return;
    }

    console.error(message, error);

    res.status(500).json({
        mensagem: message
    });
};

// ROTA PARA LISTAR PRODUTOS
router.get("/products", async (req: Request, res: Response) => {
    try {
        const ProductRepository = AppDataSource.getRepository(Product);

        const limite = Number(req.query.limite) || 10;
        const page = Number(req.query.page) || 1;

        const result = await PaginationService.paginate(
            ProductRepository,
            page,
            limite,
            { id: "DESC" },
            {
                productCategory: true,
                productSituation: true
            }
);

        res.status(200).json(result);
        return;

    } catch (error) {
        handleError(error, res, "Erro ao listar produtos");
        return;
    }
});

// ROTA PARA VISUALIZAR UM PRODUTO ESPECÍFICO
router.get("/products/:id", async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                mensagem: "ID do produto inválido!"
            });
            return;
        }

        const ProductRepository = AppDataSource.getRepository(Product);

        const product = await ProductRepository.findOne({
            where: { id },
            relations: {
                productCategory: true,
                productSituation: true
            }
        });

        if (!product) {
            res.status(404).json({
                mensagem: "Produto não encontrado!"
            });
            return;
        }

        res.status(200).json(product);
        return;

    } catch (error) {
        handleError(error, res, "Erro ao visualizar produto");
        return;
    }
});

// ROTA PARA CADASTRAR UM NOVO PRODUTO
router.post("/products", async (req: Request, res: Response) => {
    try {

        // RECEBER OS DADOS
        const data = { ...req.body };

        // GERAR O SLUG AUTOMATICAMENTE
        data.slug = generateSlug(
            typeof data.name === "string" ? data.name : ""
        );

        // VALIDAR OS DADOS COM YUP
        const validatedData = await productSchema.validate(data, {
            abortEarly: false,
            stripUnknown: true
        });

        // OBTER OS REPOSITÓRIOS
        const ProductRepository = AppDataSource.getRepository(Product);
        const CategoryRepository = AppDataSource.getRepository(ProductCategory);
        const SituationRepository = AppDataSource.getRepository(ProductSituation);

        // VERIFICAR SE JÁ EXISTE UM PRODUTO COM O MESMO SLUG
        const existingProduct = await ProductRepository.findOne({
            where: {
                slug: validatedData.slug
            }
        });

        if (existingProduct) {
            res.status(400).json({
                mensagem: "Já existe um produto cadastrado com esse slug!"
            });
            return;
        }

        // VERIFICAR SE A CATEGORIA EXISTE
        const category = await CategoryRepository.findOneBy({
            id: validatedData.productCategoryId
        });

        if (!category) {
            res.status(404).json({
                mensagem: "Categoria não encontrada!"
            });
            return;
        }

        // VERIFICAR SE A SITUAÇÃO EXISTE
        const situation = await SituationRepository.findOneBy({
            id: validatedData.productSituationId
        });

        if (!situation) {
            res.status(404).json({
                mensagem: "Situação do produto não encontrada!"
            });
            return;
        }

        // CRIAR O NOVO PRODUTO
        const newProduct = ProductRepository.create({
            name: validatedData.name,
            slug: validatedData.slug,
            productCategory: category,
            productSituation: situation
        });

        // SALVAR NO BANCO DE DADOS
        const savedProduct = await ProductRepository.save(newProduct);

        // RETORNAR RESPOSTA DE SUCESSO
        res.status(201).json({
            mensagem: "Produto cadastrado com sucesso!",
            product: savedProduct
        });
        return;

    } catch (error) {
        handleError(error, res, "Erro ao cadastrar produto");
        return;
    }
});

// ROTA PARA ATUALIZAR UM PRODUTO
router.put("/products/:id", async (req: Request, res: Response) => {
    try {

        // OBTER O ID DO PRODUTO
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                mensagem: "ID do produto inválido!"
            });
            return;
        }

        // OBTER OS REPOSITÓRIOS
        const ProductRepository = AppDataSource.getRepository(Product);
        const CategoryRepository = AppDataSource.getRepository(ProductCategory);
        const SituationRepository = AppDataSource.getRepository(ProductSituation);

        // BUSCAR O PRODUTO
        const product = await ProductRepository.findOneBy({ id });

        if (!product) {
            res.status(404).json({
                mensagem: "Produto não encontrado!"
            });
            return;
        }

        // RECEBER OS DADOS
        const data = { ...req.body };

        // MANTER OS VALORES ATUAIS SE NÃO FOREM ENVIADOS
        const name = data.name !== undefined
            ? data.name
            : product.name;

        // GERAR O SLUG AUTOMATICAMENTE
        const slug = generateSlug(
            typeof name === "string" ? name : ""
        );

        const productCategoryId = data.productCategoryId !== undefined
            ? data.productCategoryId
            : product.productCategoryId;

        const productSituationId = data.productSituationId !== undefined
            ? data.productSituationId
            : product.productSituationId;

        // VALIDAR OS DADOS
        const validatedData = await productSchema.validate({
            name,
            slug,
            productCategoryId,
            productSituationId
        }, {
            abortEarly: false,
            stripUnknown: true
        });

        // VERIFICAR SE EXISTE OUTRO PRODUTO COM O MESMO SLUG
        const existingProduct = await ProductRepository.findOne({
            where: {
                slug: validatedData.slug,
                id: Not(id)
            }
        });

        if (existingProduct) {
            res.status(400).json({
                mensagem: "Já existe outro produto cadastrado com esse slug!"
            });
            return;
        }

        // VERIFICAR A CATEGORIA
        const category = await CategoryRepository.findOneBy({
            id: validatedData.productCategoryId
        });

        if (!category) {
            res.status(404).json({
                mensagem: "Categoria não encontrada!"
            });
            return;
        }

        // VERIFICAR A SITUAÇÃO
        const situation = await SituationRepository.findOneBy({
            id: validatedData.productSituationId
        });

        if (!situation) {
            res.status(404).json({
                mensagem: "Situação do produto não encontrada!"
            });
            return;
        }

        // ATUALIZAR OS DADOS DO PRODUTO
        product.name = validatedData.name;
        product.slug = validatedData.slug;
        product.productCategory = category;
        product.productSituation = situation;

        // SALVAR AS ALTERAÇÕES
        const updatedProduct = await ProductRepository.save(product);

        // RETORNAR RESPOSTA DE SUCESSO
        res.status(200).json({
            mensagem: "Produto atualizado com sucesso!",
            product: updatedProduct
        });
        return;

    } catch (error) {
        handleError(error, res, "Erro ao editar produto");
        return;
    }
});

// ROTA PARA EXCLUIR UM PRODUTO
router.delete("/products/:id", async (req: Request, res: Response) => {
    try {

        // OBTER O ID DO PRODUTO
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            res.status(400).json({
                mensagem: "ID do produto inválido!"
            });
            return;
        }

        // OBTER O REPOSITÓRIO
        const ProductRepository = AppDataSource.getRepository(Product);

        // BUSCAR O PRODUTO
        const product = await ProductRepository.findOneBy({ id });

        if (!product) {
            res.status(404).json({
                mensagem: "Produto não encontrado!"
            });
            return;
        }

        // REMOVER O PRODUTO
        await ProductRepository.remove(product);

        // RETORNAR RESPOSTA DE SUCESSO
        res.status(200).json({
            mensagem: "Produto removido com sucesso!"
        });
        return;

    } catch (error) {
        handleError(error, res, "Erro ao remover produto");
        return;
    }
});

// EXPORTAR AS ROTAS
export default router;
