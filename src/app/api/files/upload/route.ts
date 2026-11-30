import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFolderPermission } from '@/lib/permissions';
import {
  sanitizeFileName,
  detectRealMimeType,
  generateUniqueFileName,
  MAX_FILE_SIZE,
  MAX_USER_QUOTA,
  formatBytes,
} from '@/lib/file-validator';
import { uploadToStorage } from '@/lib/storage';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim. Lütfen giriş yapınız.' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folderId = (formData.get('folderId') as string) || null;

    if (!file) {
      return NextResponse.json({ error: 'Yüklenecek bir dosya seçilmedi.' }, { status: 400 });
    }

    // 1. Boyut Sınırı Denetimi (En fazla 3 MB)
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: `Dosya boyutu çok büyük (${formatBytes(file.size)}). İzin verilen maksimum dosya boyutu 3 MB'dir.`,
        },
        { status: 400 }
      );
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: 'Boş dosya yüklenemez.' }, { status: 400 });
    }

    // 2. Yetki Denetimi: Hedef klasöre yükleme izni var mı?
    let targetOwnerId = user.id;

    if (folderId) {
      const perm = await checkFolderPermission(user.id, user.email, folderId, 'EDITOR');
      if (!perm.allowed) {
        return NextResponse.json(
          { error: perm.error || 'Bu klasöre dosya yükleme (düzenleme) izniniz bulunmamaktadır.' },
          { status: 403 }
        );
      }

      const targetFolder = await prisma.folder.findUnique({
        where: { id: folderId },
        select: { userId: true, isTrash: true },
      });

      if (!targetFolder || targetFolder.isTrash) {
        return NextResponse.json({ error: 'Hedef klasör bulunamadı veya çöpte.' }, { status: 404 });
      }

      targetOwnerId = targetFolder.userId;
    }

    // 3. Kullanıcı Kota Denetimi (Toplam 20 MB)
    // Kota hedef klasörün sahibinden düşer (kendi alanı veya paylaşılan klasör sahibi)
    const owner = await prisma.user.findUnique({
      where: { id: targetOwnerId },
      select: { usedStorage: true, storageQuota: true },
    });

    if (!owner) {
      return NextResponse.json({ error: 'Alan sahibi kullanıcı bulunamadı.' }, { status: 404 });
    }

    if (owner.usedStorage + file.size > (owner.storageQuota || MAX_USER_QUOTA)) {
      return NextResponse.json(
        {
          error: `Depolama kotası (${formatBytes(owner.storageQuota)}) aşıldı! Mevcut kullanım: ${formatBytes(owner.usedStorage)}, yüklenmek istenen: ${formatBytes(file.size)}.`,
        },
        { status: 400 }
      );
    }

    // 4. Dosya İçeriğini Oku ve Magic Bytes ile Gerçek Türünü Doğrula (Güvenli Dosya İşleme)
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detectedType = detectRealMimeType(buffer);
    if (!detectedType) {
      return NextResponse.json(
        {
          error:
            'Güvenlik uyarısı: Dosya içeriği geçersiz! Yalnızca gerçek JPG, PNG, WEBP ve PDF dosyaları yüklenebilir. Uzantısı değiştirilmiş sahte dosyalar engellenir.',
        },
        { status: 400 }
      );
    }

    // 5. Dosya Adını Temizle (Path traversal & XSS koruması)
    const rawCleanName = sanitizeFileName(file.name);

    // Uzantı uyuşmazlığı kontrolü (ör. .jpg adıyla gelen pdf)
    const dotIndex = rawCleanName.lastIndexOf('.');
    let baseFileName = rawCleanName;
    if (dotIndex > 0) {
      const declaredExt = rawCleanName.substring(dotIndex + 1).toLowerCase();
      // Eğer uzantı ve gerçek tür uyuşmuyorsa gerçek türe göre uzantıyı düzelt
      if (
        (detectedType.ext === 'pdf' && declaredExt !== 'pdf') ||
        (detectedType.ext === 'png' && declaredExt !== 'png') ||
        (detectedType.ext === 'webp' && declaredExt !== 'webp') ||
        (detectedType.ext === 'jpg' && !['jpg', 'jpeg'].includes(declaredExt))
      ) {
        baseFileName = rawCleanName.substring(0, dotIndex) + '.' + detectedType.ext;
      }
    } else {
      baseFileName = `${rawCleanName}.${detectedType.ext}`;
    }

    // 6. Aynı klasörde aynı adlı dosya varsa güvenli benzersiz isim oluştur: dosya (1).png
    const existingFilesInFolder = await prisma.file.findMany({
      where: {
        userId: targetOwnerId,
        folderId: folderId || null,
        isTrash: false,
      },
      select: { name: true },
    });

    const uniqueName = generateUniqueFileName(
      baseFileName,
      existingFilesInFolder.map((f) => f.name)
    );

    // 7. Bulut Depolamaya Yükle
    const fileId = `fl_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const storagePath = `files/${targetOwnerId}/${fileId}-${uniqueName}`;

    const uploadRes = await uploadToStorage(storagePath, buffer, detectedType.mime);

    // 8. Veritabanına Kaydet ve Kullanılan Alanı Güncelle (Tutarlılık Kuralı)
    const newFile = await prisma.$transaction(async (tx) => {
      const created = await tx.file.create({
        data: {
          id: fileId,
          name: uniqueName,
          originalName: file.name,
          mimeType: detectedType.mime,
          size: file.size,
          storagePath: uploadRes.storagePath,
          storageProvider: uploadRes.storageProvider,
          contentBase64: uploadRes.contentBase64 || null,
          userId: targetOwnerId,
          folderId: folderId || null,
        },
      });

      await tx.user.update({
        where: { id: targetOwnerId },
        data: { usedStorage: { increment: file.size } },
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Dosya başarıyla yüklendi.',
        file: newFile,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Dosya yükleme hatası:', error);
    return NextResponse.json({ error: 'Dosya yüklenirken sunucu hatası oluştu.' }, { status: 500 });
  }
}
