
import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddPasswordToUsers1795994446888 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {

        // Adicionar a coluna password na tabela users
        await queryRunner.addColumn("users", new TableColumn({
            name: "password",
            type: "varchar",
            length: "255",
            isNullable: true
        }));

        // Ajustar a ordem da coluna
        await queryRunner.query(
            "ALTER TABLE users MODIFY COLUMN password varchar(255) NULL AFTER email"
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {

        // Remover a coluna password
        await queryRunner.dropColumn("users", "password");

    }
}
