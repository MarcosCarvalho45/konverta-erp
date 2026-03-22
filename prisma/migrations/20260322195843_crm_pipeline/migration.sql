-- CreateTable
CREATE TABLE "Negocio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pessoaId" TEXT NOT NULL,
    "pessoaNome" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "produto" TEXT,
    "valor" REAL,
    "responsavel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Lead',
    "dataFechamentoPrevista" TEXT,
    "observacao" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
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
    "email" TEXT,
    "telefone" TEXT,
    "observacao" TEXT,
    "statusCrm" TEXT NOT NULL DEFAULT 'Lead',
    "syncAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Pessoa" ("cpfCnpj", "definicao", "email", "id", "nome", "observacao", "syncAt", "telefone", "tipo") SELECT "cpfCnpj", "definicao", "email", "id", "nome", "observacao", "syncAt", "telefone", "tipo" FROM "Pessoa";
DROP TABLE "Pessoa";
ALTER TABLE "new_Pessoa" RENAME TO "Pessoa";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
