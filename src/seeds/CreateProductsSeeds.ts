
import { DataSource } from "typeorm";
import { Product } from "../entity/Products";
import { ProductCategory } from "../entity/ProductsCategories";
import { ProductSituation } from "../entity/ProductsSituations";

export default class CreateProductsSeeds {

    public async run(dataSource: DataSource): Promise<void> {
        console.log("Iniciando o seed de products...");

        const productRepository = dataSource.getRepository(Product);
        const categoryRepository = dataSource.getRepository(ProductCategory);
        const situationRepository = dataSource.getRepository(ProductSituation);

        const existingProducts = await productRepository.count();

        if (existingProducts > 0) {
            console.log("A tabela 'products' já possui dados. Nenhuma alteração foi realizada!");
            return;
        }

        const eletronicos = await categoryRepository.findOneBy({
            name: "Eletrônicos"
        });

        const informatica = await categoryRepository.findOneBy({
            name: "Informática"
        });

        const acessorios = await categoryRepository.findOneBy({
            name: "Acessórios"
        });

        const perifericos = await categoryRepository.findOneBy({
            name: "Periféricos"
        });

        const celulares = await categoryRepository.findOneBy({
            name: "Celulares"
        });

        const ativo = await situationRepository.findOneBy({
            name: "Ativo"
        });

        const inativo = await situationRepository.findOneBy({
            name: "Inativo"
        });

        const pendente = await situationRepository.findOneBy({
            name: "Pendente"
        });

        if (
            !eletronicos ||
            !informatica ||
            !acessorios ||
            !perifericos ||
            !celulares ||
            !ativo ||
            !inativo ||
            !pendente
        ) {
            console.log("Categorias ou situações não encontradas. Execute os outros seeds primeiro!");
            return;
        }

        // Criar os produtos
        const products = [
            Object.assign(new Product(), {
                name: "Smart TV Samsung",
                slug: "smart-tv-samsung",
                description: "Smart TV Samsung com resolução 4K e conexão Wi-Fi.",
                price: 2499.90,
                productCategory: eletronicos,
                productSituation: ativo
            }),

            Object.assign(new Product(), {
                name: "Notebook Dell",
                slug: "notebook-dell",
                description: "Notebook Dell para estudos, trabalho e atividades do dia a dia.",
                price: 3499.90,
                productCategory: informatica,
                productSituation: ativo
            }),

            Object.assign(new Product(), {
                name: "Carregador USB-C",
                slug: "carregador-usb-c",
                description: "Carregador USB-C para dispositivos compatíveis.",
                price: 79.90,
                productCategory: acessorios,
                productSituation: pendente
            }),

            Object.assign(new Product(), {
                name: "Mouse Gamer",
                slug: "mouse-gamer",
                description: "Mouse Gamer com sensor óptico e design ergonômico.",
                price: 129.90,
                productCategory: perifericos,
                productSituation: ativo
            }),

            Object.assign(new Product(), {
                name: "iPhone 15",
                slug: "iphone-15",
                description: "iPhone 15 com câmera avançada e excelente desempenho.",
                price: 4499.90,
                productCategory: celulares,
                productSituation: inativo
            })
        ];

        // Salvar os registros no banco de dados
        await productRepository.save(products);

        console.log("Seed concluído com sucesso: produtos cadastrados!");
    }
}
