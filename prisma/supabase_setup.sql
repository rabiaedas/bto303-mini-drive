-- ============================================================
-- BTÖ-303 Mini Drive — Supabase Setup & Demo Seed SQL
-- Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================

-- 1. TABLOLARI OLUŞTUR
CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "usedStorage" INTEGER NOT NULL DEFAULT 0,
    "storageQuota" INTEGER NOT NULL DEFAULT 20971520,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");

CREATE TABLE IF NOT EXISTS "folders" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentId" TEXT,
    "color" TEXT DEFAULT 'blue',
    "isTrash" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "folders_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "folders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
    CONSTRAINT "folders_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "folders"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "files" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "storagePath" TEXT NOT NULL,
    "storageProvider" TEXT NOT NULL DEFAULT 'supabase',
    "contentBase64" TEXT,
    "userId" TEXT NOT NULL,
    "folderId" TEXT,
    "isTrash" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "publicShareToken" TEXT,
    "isPublicShared" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "files_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "files_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
    CONSTRAINT "files_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "folders"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "files_publicShareToken_key" ON "files"("publicShareToken");

CREATE TABLE IF NOT EXISTS "shares" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "targetEmail" TEXT NOT NULL,
    "targetUserId" TEXT,
    "role" TEXT NOT NULL DEFAULT 'VIEWER',
    "fileId" TEXT,
    "folderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "shares_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "shares_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE,
    CONSTRAINT "shares_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "users"("id") ON DELETE CASCADE,
    CONSTRAINT "shares_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "files"("id") ON DELETE CASCADE,
    CONSTRAINT "shares_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "folders"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "starred_items" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fileId" TEXT,
    "folderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "starred_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "starred_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
    CONSTRAINT "starred_items_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "files"("id") ON DELETE CASCADE,
    CONSTRAINT "starred_items_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "folders"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "starred_items_userId_fileId_key" ON "starred_items"("userId", "fileId");
CREATE UNIQUE INDEX IF NOT EXISTS "starred_items_userId_folderId_key" ON "starred_items"("userId", "folderId");

-- 2. DEMO KULLANICILARI EKLE (Şifre: Demo1234 -> bcryptjs $2b$10$ hash)
INSERT INTO "users" ("id", "name", "email", "password", "usedStorage", "storageQuota", "createdAt", "updatedAt")
VALUES
  ('demo_user_a', 'Demo Kullanıcı A', 'a@demo.com', '$2b$10$2JH8vPqlnNDzpzkZ.fKQbunPauX2aqtn.Rbe80iZpm4mieD5ahoJ.', 1034, 20971520, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_user_b', 'Demo Kullanıcı B', 'b@demo.com', '$2b$10$2JH8vPqlnNDzpzkZ.fKQbunPauX2aqtn.Rbe80iZpm4mieD5ahoJ.', 417, 20971520, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("email") DO NOTHING;

-- 3. DEMO KLASÖRLER (İç içe 3 seviye + B ile paylaşılan klasör)
INSERT INTO "folders" ("id", "name", "userId", "parentId", "color", "isTrash", "createdAt", "updatedAt")
VALUES
  ('demo_folder_ders', 'Ders Notları', 'demo_user_a', NULL, 'blue', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_folder_sinav', 'Ara Sınav Hazırlık', 'demo_user_a', 'demo_folder_ders', 'indigo', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_folder_cozum', 'Örnek Çözümler', 'demo_user_a', 'demo_folder_sinav', 'emerald', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_folder_ortak', 'Ortak Proje Klasörü', 'demo_user_a', NULL, 'amber', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_folder_b', 'Kişisel Belgelerim', 'demo_user_b', NULL, 'purple', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- 4. DEMO DOSYALAR (Magic bytes uyumlu PDF, PNG, WEBP, JPG)
INSERT INTO "files" ("id", "name", "originalName", "mimeType", "size", "storagePath", "storageProvider", "contentBase64", "userId", "folderId", "isTrash", "deletedAt", "createdAt", "updatedAt")
VALUES
  ('demo_file_1', 'bto303_ders_izlencesi.pdf', 'bto303_ders_izlencesi.pdf', 'application/pdf', 417, 'files/demo_user_a/bto303_ders_izlencesi.pdf', 'database', 'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvQ29udGVudHMgNCAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA0NCA+PgpzdHJlYW0KQlQKL0YxIDE4IFRmCjEwMCA3MDAgVGQKKFBCVE8tMzAzIE1pbmkgRHJpdmUgVGVzdCBCZWxnZXNpKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA1CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxMCAwMDAwMCBuIAowMDAwMDAwMDY5IDAwMDAwIG4gCjAwMDAwMDAxMjkgMDAwMDAgbiAKMDAwMDAwMDIyMiAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDUgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjMxNgolJUVPRg==', 'demo_user_a', 'demo_folder_ders', false, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_file_2', 'sinav_plani.png', 'sinav_plani.png', 'image/png', 68, 'files/demo_user_a/sinav_plani.png', 'database', 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'demo_user_a', 'demo_folder_sinav', false, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_file_3', 'final_sorulari_2026.pdf', 'final_sorulari_2026.pdf', 'application/pdf', 417, 'files/demo_user_a/final_sorulari_2026.pdf', 'database', 'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvQ29udGVudHMgNCAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA0NCA+PgpzdHJlYW0KQlQKL0YxIDE4IFRmCjEwMCA3MDAgVGQKKFBCVE8tMzAzIE1pbmkgRHJpdmUgVGVzdCBCZWxnZXNpKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA1CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxMCAwMDAwMCBuIAowMDAwMDAwMDY5IDAwMDAwIG4gCjAwMDAwMDAxMjkgMDAwMDAgbiAKMDAwMDAwMDIyMiAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDUgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjMxNgolJUVPRg==', 'demo_user_a', 'demo_folder_cozum', false, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_file_4', 'proje_mimarisi.webp', 'proje_mimarisi.webp', 'image/webp', 44, 'files/demo_user_a/proje_mimarisi.webp', 'database', 'UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoBAAEAAQAcJaACdLoAAP7/2QAA', 'demo_user_a', 'demo_folder_ortak', false, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_file_trash', 'eski_taslak_kopya.jpg', 'eski_taslak_kopya.jpg', 'image/jpeg', 135, 'files/demo_user_a/eski_taslak_kopya.jpg', 'database', '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'demo_user_a', NULL, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo_file_b1', 'b_kullanici_ozgecmis.pdf', 'b_kullanici_ozgecmis.pdf', 'application/pdf', 417, 'files/demo_user_b/b_kullanici_ozgecmis.pdf', 'database', 'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvQ29udGVudHMgNCAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA0NCA+PgpzdHJlYW0KQlQKL0YxIDE4IFRmCjEwMCA3MDAgVGQKKFBCVE8tMzAzIE1pbmkgRHJpdmUgVGVzdCBCZWxnZXNpKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA1CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxMCAwMDAwMCBuIAowMDAwMDAwMDY5IDAwMDAwIG4gCjAwMDAwMDAxMjkgMDAwMDAgbiAKMDAwMDAwMDIyMiAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDUgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjMxNgolJUVPRg==', 'demo_user_b', 'demo_folder_b', false, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- 5. A -> B PAYLAŞIMI (Ortak Proje Klasörü, EDITOR)
INSERT INTO "shares" ("id", "ownerId", "targetEmail", "targetUserId", "role", "folderId", "createdAt", "updatedAt")
VALUES
  ('demo_share_ab', 'demo_user_a', 'b@demo.com', 'demo_user_b', 'EDITOR', 'demo_folder_ortak', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
