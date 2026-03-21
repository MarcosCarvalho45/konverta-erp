-- CreateTable
CREATE TABLE "F360Token" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "jwt" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ItauToken" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "jwt" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Relatorio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "f360Id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'processando',
    "parametros" TEXT NOT NULL,
    "arquivoUrl" TEXT,
    "webhookAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Cobranca" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tipo" TEXT NOT NULL,
    "txid" TEXT,
    "bankSlipId" TEXT,
    "stripeId" TEXT,
    "valor" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "pagadorNome" TEXT NOT NULL,
    "pagadorDoc" TEXT,
    "vencimento" TEXT,
    "qrCode" TEXT,
    "qrCodeImage" TEXT,
    "pdfUrl" TEXT,
    "webhookAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tipo" TEXT NOT NULL,
    "e2eId" TEXT,
    "paymentId" TEXT,
    "valor" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "destNome" TEXT NOT NULL,
    "destDoc" TEXT,
    "destChavePix" TEXT,
    "destBanco" TEXT,
    "destAgencia" TEXT,
    "destConta" TEXT,
    "codigoBarras" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ApiLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sistema" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "statusCode" INTEGER,
    "duration" INTEGER,
    "error" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PlanoContas" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "tipo" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Pessoa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "cpfCnpj" TEXT,
    "tipo" TEXT NOT NULL,
    "definicao" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Relatorio_f360Id_key" ON "Relatorio"("f360Id");

-- CreateIndex
CREATE UNIQUE INDEX "Cobranca_txid_key" ON "Cobranca"("txid");
