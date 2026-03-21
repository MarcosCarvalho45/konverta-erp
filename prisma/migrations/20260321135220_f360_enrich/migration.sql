-- AlterTable
ALTER TABLE "Titulo" ADD COLUMN "dataEmissao" TEXT;
ALTER TABLE "Titulo" ADD COLUMN "numeroDocumento" TEXT;
ALTER TABLE "Titulo" ADD COLUMN "observacao" TEXT;
ALTER TABLE "Titulo" ADD COLUMN "tipoTitulo" TEXT;

-- CreateTable
CREATE TABLE "CentroDeCusto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "syncAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ContaBancaria" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "banco" TEXT,
    "agencia" TEXT,
    "conta" TEXT,
    "saldo" REAL,
    "syncAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Pessoa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "cpfCnpj" TEXT,
    "tipo" TEXT NOT NULL,
    "definicao" TEXT NOT NULL,
    "syncAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Pessoa" ("cpfCnpj", "definicao", "id", "nome", "tipo") SELECT "cpfCnpj", "definicao", "id", "nome", "tipo" FROM "Pessoa";
DROP TABLE "Pessoa";
ALTER TABLE "new_Pessoa" RENAME TO "Pessoa";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
