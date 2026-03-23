/*
  Warnings:

  - You are about to drop the column `pessoaId` on the `Negocio` table. All the data in the column will be lost.
  - You are about to drop the column `pessoaNome` on the `Negocio` table. All the data in the column will be lost.
  - Added the required column `contatoNome` to the `Negocio` table without a default value. This is not possible if the table is not empty.
  - Added the required column `empresaNome` to the `Negocio` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "EmpresaCrm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "cnpj" TEXT,
    "segmento" TEXT,
    "site" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "cidade" TEXT,
    "estado" TEXT,
    "observacao" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ContatoCrm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "empresaId" TEXT,
    "empresaNome" TEXT,
    "nome" TEXT NOT NULL,
    "cargo" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "cpf" TEXT,
    "observacao" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Negocio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "empresaId" TEXT,
    "empresaNome" TEXT NOT NULL,
    "contatoId" TEXT,
    "contatoNome" TEXT NOT NULL,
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
INSERT INTO "new_Negocio" ("createdAt", "dataFechamentoPrevista", "id", "observacao", "produto", "responsavel", "status", "titulo", "updatedAt", "valor") SELECT "createdAt", "dataFechamentoPrevista", "id", "observacao", "produto", "responsavel", "status", "titulo", "updatedAt", "valor" FROM "Negocio";
DROP TABLE "Negocio";
ALTER TABLE "new_Negocio" RENAME TO "Negocio";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
