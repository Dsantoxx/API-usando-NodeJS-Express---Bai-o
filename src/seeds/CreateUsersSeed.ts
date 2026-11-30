
// Importar a conexão com o banco de dados
import { DataSource } from "typeorm";

// Importar a entidade
import { User } from "../entity/User";
import { Situation } from "../entity/Situations";
import bcrypt from 'bcryptjs';

export default class CreateUsersSeeds {
    public async run(dataSource: DataSource): Promise<void> {
        console.log("Iniciando o seed para a tabela 'users'...");

        // Obter o repositório da entidade User e Situation
        const userRepository = dataSource.getRepository(User);
        const situationRepository = dataSource.getRepository(Situation);

        // Verificar se já existem registros na tabela
        const existingCount = await userRepository.count();

        if (existingCount > 0) {
            console.log("A tabela 'users' já possui dados. Nenhuma alteração foi realizada");
            return;
        }


        // Buscar a situação no banco de dados
        const situation = await situationRepository.findOneBy({
            id: 1
        });

        // Verificar se encontrou a situação no banco de dados
        if (!situation) {
            console.error(
                "Erro! Nenhuma situação encontrada com ID 1. Verifique se a tabela 'situations' está populada."
            );
            return;
        }

        // Criar os usuários com a referência correta à situação
        const users = [
            {
                id: 1,
                name: "Adriano Baião",
                email: "baiao@baiao.com.br",
                password: await bcrypt.hash("123456", 10),
                situation: situation,
            },
            {
                id: 2,
                name: "Aurora",
                email: "aurora@baiao.com.br",
                password: await bcrypt.hash("123456", 10),
                situation: situation,
            }
        ];

        
        // Salvar os registros no banco de dados
        await userRepository.save(users);

        console.log("Seed concluído com sucesso! Usuários cadastrados!");
    }
}
