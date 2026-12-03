
import {
    Repository,
    ObjectLiteral,
    FindOptionsOrder,
    FindOptionsRelations
} from "typeorm";

// INTERFACE DO RESULTADO DA PAGINAÇÃO
interface PaginationResult<T> {
    error: boolean;
    data: T[];
    currentPage: number;
    lastPage: number;
    totalRecords: number;
}

// CLASSE RESPONSÁVEL PELA PAGINAÇÃO
export class PaginationService {

    static async paginate<T extends ObjectLiteral>(
        repository: Repository<T>,
        page: number = 1,
        limite: number = 10,
        order: FindOptionsOrder<T> = {},
        relations?: FindOptionsRelations<T>
    ): Promise<PaginationResult<T>> {

        // VALIDAR A PÁGINA E O LIMITE
        if (
            !Number.isInteger(page) ||
            page <= 0 ||
            !Number.isInteger(limite) ||
            limite <= 0
        ) {
            throw new Error("Página ou limite inválido!");
        }

        // CONTAR TODOS OS REGISTROS
        const totalRecords = await repository.count();

        // CALCULAR O TOTAL DE PÁGINAS
        const lastPage = Math.ceil(totalRecords / limite);

        // VERIFICAR SE A PÁGINA EXISTE
        if (page > lastPage && lastPage > 0) {
            throw new Error(
                `Página inválida. Total de páginas: ${lastPage}`
            );
        }

        // CALCULAR O DESLOCAMENTO
        const offset = (page - 1) * limite;

        // BUSCAR OS REGISTROS COM OS RELACIONAMENTOS
        const data = await repository.find({
            take: limite,
            skip: offset,
            order,
            relations
        });

        // RETORNAR O RESULTADO DA PAGINAÇÃO
        return {
            error: false,
            data,
            currentPage: page,
            lastPage,
            totalRecords
        };
    }
}
