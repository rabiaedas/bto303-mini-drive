const fs = require('fs');
const path = require('path');

// .env.local veya .env dosyasını yükle (yalnızca tanımlı değilse)
['.env.local', '.env'].forEach((file) => {
  const envPath = path.resolve(process.cwd(), file);
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, 'utf8')
      .split('\n')
      .forEach((line) => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          const [k, ...v] = trimmed.split('=');
          const key = k ? k.trim() : '';
          if (key && v.length && !process.env[key]) {
            process.env[key] = v.join('=').trim().replace(/^["']|["']$/g, '');
          }
        }
      });
  }
});

// Supabase Transaction Pooler (6543) için pgbouncer=true ve sslmode=require ekle
function resolveDbUrl(url) {
  if (!url) return url;
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    const params = [];
    if (url.includes(':6543/') && !url.includes('pgbouncer=true')) {
      params.push('pgbouncer=true');
    }
    if (!url.includes('sslmode=')) {
      params.push('sslmode=require');
    }
    if (params.length > 0) {
      url += (url.includes('?') ? '&' : '?') + params.join('&');
    }
  }
  return url;
}

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const resolvedUrl = resolveDbUrl(process.env.DATABASE_URL);
const prisma = new PrismaClient(
  resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : undefined
);

// Geçerli test dosyası içerikleri (Magic bytes doğrulaması için)
const VALID_PDF_BASE64 = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 44 >>\nstream\nBT\n/F1 18 Tf\n100 700 Td\n(BTÖ-303 Mini Drive Test Belgesi) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000010 00000 n \n0000000069 00000 n \n0000000129 00000 n \n0000000222 00000 n \ntrailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n316\n%%EOF'
).toString('base64');

// 1x1 saydam PNG
const VALID_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

// 1x1 WebP
const VALID_WEBP_BASE64 = 'UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoBAAEAAQAcJaACdLoAAP7/2QAA';

// 1x1 JPEG
const VALID_JPG_BASE64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

async function main() {
  const forceReset = process.argv.includes('--force');

  // Yerel SQLite üzerinde postgresql client ile yanlışlıkla çalışmasını önle
  if (resolvedUrl && resolvedUrl.startsWith('file:') && !forceReset) {
    console.log('ℹ️ Yerel SQLite DATABASE_URL tespit edildi, seed atlanıyor.');
    return;
  }

  console.log('🌱 Veritabanı tohumlama (idempotent seed) başlatılıyor...');

  if (forceReset) {
    console.log('⚠️ --force bayrağı ile tüm veriler sıfırlanıyor...');
    await prisma.starredItem.deleteMany().catch(() => {});
    await prisma.share.deleteMany().catch(() => {});
    await prisma.file.deleteMany().catch(() => {});
    await prisma.folder.deleteMany().catch(() => {});
    await prisma.user.deleteMany().catch(() => {});
  }

  const existingA = await prisma.user.findUnique({ where: { email: 'a@demo.com' } });
  const existingB = await prisma.user.findUnique({ where: { email: 'b@demo.com' } });

  if (existingA && existingB) {
    console.log('✅ Demo hesaplar (a@demo.com ve b@demo.com) zaten mevcut. Mevcut veriler korundu.');
    return;
  }

  const passwordHash = await bcrypt.hash('Demo1234', 10);

  // 1. Demo Hesap A
  const userA =
    existingA ||
    (await prisma.user.create({
      data: {
        name: 'Demo Kullanıcı A',
        email: 'a@demo.com',
        password: passwordHash,
        usedStorage: 0,
        storageQuota: 20 * 1024 * 1024, // 20 MB
      },
    }));

  // 2. Demo Hesap B
  const userB =
    existingB ||
    (await prisma.user.create({
      data: {
        name: 'Demo Kullanıcı B',
        email: 'b@demo.com',
        password: passwordHash,
        usedStorage: 0,
        storageQuota: 20 * 1024 * 1024, // 20 MB
      },
    }));

  console.log(`✅ Demo hesaplar hazır: ${userA.email} ve ${userB.email}`);

  const pdfBytes = Buffer.from(VALID_PDF_BASE64, 'base64');
  const pngBytes = Buffer.from(VALID_PNG_BASE64, 'base64');
  const webpBytes = Buffer.from(VALID_WEBP_BASE64, 'base64');
  const jpgBytes = Buffer.from(VALID_JPG_BASE64, 'base64');

  // --- A HESABI İÇERİĞİ (Yalnızca klasörü yoksa oluştur) ---
  const existingAFolders = await prisma.folder.count({ where: { userId: userA.id } });
  if (existingAFolders === 0) {
    const folderDers = await prisma.folder.create({
      data: {
        name: 'Ders Notları',
        userId: userA.id,
        color: 'blue',
      },
    });

    const folderSinav = await prisma.folder.create({
      data: {
        name: 'Ara Sınav Hazırlık',
        userId: userA.id,
        parentId: folderDers.id,
        color: 'indigo',
      },
    });

    const folderCozum = await prisma.folder.create({
      data: {
        name: 'Örnek Çözümler',
        userId: userA.id,
        parentId: folderSinav.id,
        color: 'emerald',
      },
    });

    const folderOrtak = await prisma.folder.create({
      data: {
        name: 'Ortak Proje Klasörü',
        userId: userA.id,
        color: 'amber',
      },
    });

    await prisma.file.create({
      data: {
        name: 'bto303_ders_izlencesi.pdf',
        originalName: 'bto303_ders_izlencesi.pdf',
        mimeType: 'application/pdf',
        size: pdfBytes.length,
        storagePath: `files/${userA.id}/bto303_ders_izlencesi.pdf`,
        storageProvider: 'database',
        contentBase64: VALID_PDF_BASE64,
        userId: userA.id,
        folderId: folderDers.id,
      },
    });

    await prisma.file.create({
      data: {
        name: 'sinav_plani.png',
        originalName: 'sinav_plani.png',
        mimeType: 'image/png',
        size: pngBytes.length,
        storagePath: `files/${userA.id}/sinav_plani.png`,
        storageProvider: 'database',
        contentBase64: VALID_PNG_BASE64,
        userId: userA.id,
        folderId: folderSinav.id,
      },
    });

    await prisma.file.create({
      data: {
        name: 'final_sorulari_2026.pdf',
        originalName: 'final_sorulari_2026.pdf',
        mimeType: 'application/pdf',
        size: pdfBytes.length,
        storagePath: `files/${userA.id}/final_sorulari_2026.pdf`,
        storageProvider: 'database',
        contentBase64: VALID_PDF_BASE64,
        userId: userA.id,
        folderId: folderCozum.id,
      },
    });

    await prisma.file.create({
      data: {
        name: 'proje_mimarisi.webp',
        originalName: 'proje_mimarisi.webp',
        mimeType: 'image/webp',
        size: webpBytes.length,
        storagePath: `files/${userA.id}/proje_mimarisi.webp`,
        storageProvider: 'database',
        contentBase64: VALID_WEBP_BASE64,
        userId: userA.id,
        folderId: folderOrtak.id,
      },
    });

    await prisma.file.create({
      data: {
        name: 'eski_taslak_kopya.jpg',
        originalName: 'eski_taslak_kopya.jpg',
        mimeType: 'image/jpeg',
        size: jpgBytes.length,
        storagePath: `files/${userA.id}/eski_taslak_kopya.jpg`,
        storageProvider: 'database',
        contentBase64: VALID_JPG_BASE64,
        userId: userA.id,
        isTrash: true,
        deletedAt: new Date(),
      },
    });

    const totalSizeA = pdfBytes.length * 2 + pngBytes.length + webpBytes.length + jpgBytes.length;
    await prisma.user.update({
      where: { id: userA.id },
      data: { usedStorage: totalSizeA },
    });

    await prisma.share.create({
      data: {
        ownerId: userA.id,
        targetEmail: userB.email,
        targetUserId: userB.id,
        role: 'EDITOR',
        folderId: folderOrtak.id,
      },
    });
  }

  // --- B HESABI İÇERİĞİ ---
  const existingBFolders = await prisma.folder.count({ where: { userId: userB.id } });
  if (existingBFolders === 0) {
    const folderB = await prisma.folder.create({
      data: {
        name: 'Kişisel Belgelerim',
        userId: userB.id,
        color: 'purple',
      },
    });

    await prisma.file.create({
      data: {
        name: 'b_kullanici_ozgecmis.pdf',
        originalName: 'b_kullanici_ozgecmis.pdf',
        mimeType: 'application/pdf',
        size: pdfBytes.length,
        storagePath: `files/${userB.id}/b_kullanici_ozgecmis.pdf`,
        storageProvider: 'database',
        contentBase64: VALID_PDF_BASE64,
        userId: userB.id,
        folderId: folderB.id,
      },
    });

    await prisma.user.update({
      where: { id: userB.id },
      data: { usedStorage: pdfBytes.length },
    });
  }

  console.log('✅ Demo veriler, iç içe klasörler ve paylaşımlar başarıyla oluşturuldu!');
}

main()
  .catch((e) => {
    console.error('⚠️ Tohumlama uyarısı:', e.message || e);
    // Vercel build'in kırılmaması için yalnızca --strict modunda exit(1) yap
    if (process.argv.includes('--strict')) {
      process.exit(1);
    }
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
