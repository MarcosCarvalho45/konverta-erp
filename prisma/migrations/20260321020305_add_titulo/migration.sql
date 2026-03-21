-- CreateTable
CREATE TABLE "Titulo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "nomePessoa" TEXT,
    "empresa" TEXT,
    "planoDeContas" TEXT,
    "centroDeCusto" TEXT,
    "valor" REAL NOT NULL,
    "dataVencimento" TEXT NOT NULL,
    "dataPagamento" TEXT,
    "status" TEXT NOT NULL,
    "rawJson" TEXT NOT NULL,
    "webhookAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
