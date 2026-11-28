
import { AppDataSource } from "./data-source";

import CreateSituationsSeeds from "./seeds/CreateSituationsSeeds";
import CreateProductsCategoriesSeeds from "./seeds/CreateProductsCategoriesSeeds";
import CreateProductsSituationsSeeds from "./seeds/CreateProductsSituationsSeeds";
import CreateProductsSeeds from "./seeds/CreateProductsSeeds";
import CreateUsersSeeds from "./seeds/CreateUsersSeed";

const runSeeds = async () => {

    try {
        console.log("Conectando ao banco de dados...");

        await AppDataSource.initialize();

        console.log("Banco de dados conectado!");

        // Criar as instâncias das classes de seed
        const situationsSeeds = new CreateSituationsSeeds();
        const usersSeeds = new CreateUsersSeeds();
        const productsCategoriesSeeds = new CreateProductsCategoriesSeeds();
        const productsSituationsSeeds = new CreateProductsSituationsSeeds();
        const productsSeeds = new CreateProductsSeeds();

        // Executar os seeds na ordem correta
        await situationsSeeds.run(AppDataSource);

        await usersSeeds.run(AppDataSource);

        await productsCategoriesSeeds.run(AppDataSource);

        await productsSituationsSeeds.run(AppDataSource);

        await productsSeeds.run(AppDataSource);

        console.log("Todos os seeds foram executados com sucesso!");

    } catch (error) {

        console.error("Erro ao executar os seeds:", error);
        process.exitCode = 1;

    } finally {

        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
            console.log("Conexão com o banco de dados encerrada!");
        }

    }
};

runSeeds();
