
import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";


export class AddSlugToProducts1796000000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {

        // Verificar se a coluna slug já existe
        const table = await queryRunner.getTable("products");

        const slugExists = table?.findColumnByName("slug");

        // Criar a coluna somente se não existir
        if (!slugExists) {
            await queryRunner.addColumn("products", new TableColumn({
                name: "slug",
                type: "varchar",
                length: "255",
                isNullable: true
            }));
        }

        console.log("Coluna slug verificada com sucesso!");
    }

    public async down(queryRunner: QueryRunner): Promise<void> {

        await queryRunner.dropColumn("products", "slug");

    }
}
