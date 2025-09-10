-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."RequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "public"."AdminAction" AS ENUM ('ACCEPT', 'DECLINE');

-- CreateTable
CREATE TABLE "public"."SignupRequest" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "emailFinal" TEXT,
    "status" "public"."RequestStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "handledBy" TEXT,

    CONSTRAINT "SignupRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AdminActionToken" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "action" "public"."AdminAction" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminActionToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AuditLog" (
    "id" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestId" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SignupRequest_status_createdAt_idx" ON "public"."SignupRequest"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SignupRequest_username_domain_key" ON "public"."SignupRequest"("username", "domain");

-- CreateIndex
CREATE INDEX "AdminActionToken_requestId_action_idx" ON "public"."AdminActionToken"("requestId", "action");

-- CreateIndex
CREATE INDEX "AuditLog_requestId_createdAt_idx" ON "public"."AuditLog"("requestId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."AdminActionToken" ADD CONSTRAINT "AdminActionToken_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "public"."SignupRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AuditLog" ADD CONSTRAINT "AuditLog_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "public"."SignupRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

