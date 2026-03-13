-- CreateTable
CREATE TABLE "ProjectCommit" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "sha" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "committedAt" TIMESTAMP(3),
    "url" TEXT NOT NULL,
    "additions" INTEGER NOT NULL DEFAULT 0,
    "deletions" INTEGER NOT NULL DEFAULT 0,
    "changedFiles" TEXT[] NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectCommit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProjectCommit_projectId_sha_key" ON "ProjectCommit"("projectId", "sha");

-- CreateIndex
CREATE INDEX "ProjectCommit_projectId_committedAt_idx" ON "ProjectCommit"("projectId", "committedAt");

-- AddForeignKey
ALTER TABLE "ProjectCommit" ADD CONSTRAINT "ProjectCommit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;