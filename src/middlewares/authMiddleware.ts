
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

// Interface para armazenar o ID do usuário autenticado
interface AuthRequest extends Request {
    user?: { id: number };
}

// Middleware para validar o token JWT
export function verifyToken(
    req: AuthRequest,
    res: Response,
    next: NextFunction
): void {

    // Obter o token do cabeçalho
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        res.status(401).json({
            message: "Token não fornecido!"
        });
        return;
    }

    // Separar Bearer e token
    const [bearer, token] = authHeader.trim().split(/\s+/);

    if (!token || bearer.toLowerCase() !== "bearer") {
        res.status(401).json({
            message: "Token inválido ou não fornecido!"
        });
        return;
    }

    try {
        const secret = process.env.JWT_SECRET;

        if (!secret) {
            console.error("JWT_SECRET não configurado!");

            res.status(500).json({
                message: "Erro na configuração da autenticação!"
            });
            return;
        }

        // Verificar a assinatura e a validade do token
        const decoded = jwt.verify(token, secret);

        if (
            typeof decoded === "string" ||
            typeof decoded.id !== "number"
        ) {
            res.status(401).json({
                message: "Token inválido!"
            });
            return;
        }

        // Armazenar o ID do usuário autenticado
        req.user = { id: decoded.id };

        // Continuar para a rota protegida
        next();

    } catch (error) {
        res.status(401).json({
            message: "Token inválido ou expirado!"
        });
        return;
    }
}
