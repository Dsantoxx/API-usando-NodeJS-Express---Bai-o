//IMPORTAR BIBLIOTECA
import express from 'express';

//MPORTAR VARIAVEIS DE AMBIENTE
import dotenv from 'dotenv';

//IMPORTAR A BIBLIOTECA PARA PERMITIR CONEXÃO EXTERNA
import cors from 'cors';

//CARREGANDO AS VARIAVEIS DO .env
dotenv.config();

//CRIAR APLICACAO EXPRESS
const app = express();

//CRIAR UM MIDDLEWARE PARA RECEBER OS DADOS NO CORPO DA REQUISICAO
app.use(express.json());

//CRIAR O MIDDLEWARE PARA PERMITIR REQUISIÇÃO EXTERNA
app.use(cors());

//INCLUIR CONTROLLERS
import TestConnectionController from"./controllers/TestConnectionController";
import AuthController from"./controllers/AuthController";
import UsersController from"./controllers/UsersController";
import SituationsController from"./controllers/SituationsController";
import ProductsController from"./controllers/ProductsController";
import ProductsSituationsController from"./controllers/ProductsSituationsController";
import ProductsCategoriesController from"./controllers/ProductsCategoriesController";

//CRIAR ROTA
app.use("/", TestConnectionController);
app.use("/", AuthController);
app.use("/", UsersController);
app.use("/", SituationsController);
app.use("/", ProductsController);
app.use("/", ProductsSituationsController);
app.use("/", ProductsCategoriesController);

//INICIAR O SERVIDOR NA PORTA 8080
app.listen(process.env.PORT, () => {
    console.log(`servidor iniciado na porta ${process.env.PORT}: http://localhost:${process.env.PORT}`);
});

