import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deleteFromStorage } from '@/lib/storage';

// GET /api/trash: Çöp kutusundaki öğeleri listeleme
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    // Yalnızca kullanıcının kendi çöpteki klasörleri
    const folders = await prisma.folder.findMany({
      where: {
        userId: user.id,
        isTrash: true,
      },
      include: {
        parent: { select: { id: true, name: true, isTrash: true } },
      },
      orderBy: { deletedAt: 'desc' },
    });

    // Yalnızca kullanıcının kendi çöpteki dosyaları
    const files = await prisma.file.findMany({
      where: {
        userId: user.id,
        isTrash: true,
      },
      include: {
        folder: { select: { id: true, name: true, isTrash: true } },
      },
      orderBy: { deletedAt: 'desc' },
    });

    return NextResponse.json({
      folders,
      files,
      totalCount: folders.length + files.length,
    });
  } catch (error) {
    console.error('Çöp kutusu listeleme hatası:', error);
    return NextResponse.json({ error: 'Çöp kutusu getirilemedi.' }, { status: 500 });
  }
}

// DELETE /api/trash: Çöp kutusunu tamamen boşaltma veya belirli bir öğeyi kalıcı silme
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const itemType = searchParams.get('type'); // 'file' | 'folder' | 'all'
    const itemId = searchParams.get('id');

    if (itemType === 'file' && itemId) {
      // 1. Tekil Dosyayı Kalıcı Sil
      const file = await prisma.file.findFirst({
        where: { id: itemId, userId: user.id, isTrash: true },
      });

      if (!file) {
        return NextResponse.json({ error: 'Çöpte silinecek dosya bulunamadı.' }, { status: 404 });
      }

      // Depodan sil
      await deleteFromStorage(file.storagePath, file.storageProvider);

      // Veritabanından sil ve kotayı güncelle
      await prisma.$transaction([
        prisma.file.delete({ where: { id: file.id } }),
        prisma.user.update({
          where: { id: user.id },
          data: { usedStorage: { decrement: file.size } },
        }),
      ]);

      return NextResponse.json({ success: true, message: 'Dosya kalıcı olarak silindi ve kota güncellendi.' });
    } else if (itemType === 'folder' && itemId) {
      // 2. Tekil Klasörü Kalıcı Sil (Altındaki tüm dosya ve alt klasörleri de topla)
      const folder = await prisma.folder.findFirst({
        where: { id: itemId, userId: user.id, isTrash: true },
      });

      if (!folder) {
        return NextResponse.json({ error: 'Çöpte silinecek klasör bulunamadı.' }, { status: 404 });
      }

      // Klasörün altındaki tüm klasör ID'lerini topla
      async function collectSubFolderIds(fId: string): Promise<string[]> {
        const subs = await prisma.folder.findMany({ where: { parentId: fId }, select: { id: true } });
        let ids = [fId];
        for (const sub of subs) {
          ids = ids.concat(await collectSubFolderIds(sub.id));
        }
        return ids;
      }

      const allFolderIds = await collectSubFolderIds(folder.id);

      // Bu klasörlerdeki dosyaları bul
      const filesToDelete = await prisma.file.findMany({
        where: { folderId: { in: allFolderIds }, userId: user.id },
        select: { id: true, size: true, storagePath: true, storageProvider: true },
      });

      // Depodan sil
      for (const f of filesToDelete) {
        await deleteFromStorage(f.storagePath, f.storageProvider);
      }

      const totalFreedSize = filesToDelete.reduce((sum, f) => sum + f.size, 0);

      // Veritabanından sil ve kotayı güncelle
      await prisma.$transaction([
        prisma.file.deleteMany({ where: { id: { in: filesToDelete.map((f) => f.id) } } }),
        prisma.folder.deleteMany({ where: { id: { in: allFolderIds } } }),
        prisma.user.update({
          where: { id: user.id },
          data: { usedStorage: { decrement: totalFreedSize } },
        }),
      ]);

      return NextResponse.json({
        success: true,
        message: 'Klasör ve içeriği kalıcı olarak silindi, depolama alanı güncellendi.',
      });
    } else {
      // 3. Çöpü Tamamen Boşalt (Empty All Trash)
      const trashedFiles = await prisma.file.findMany({
        where: { userId: user.id, isTrash: true },
        select: { id: true, size: true, storagePath: true, storageProvider: true },
      });

      // Tüm dosyaları depodan sil
      for (const f of trashedFiles) {
        await deleteFromStorage(f.storagePath, f.storageProvider);
      }

      const totalFreedSize = trashedFiles.reduce((sum, f) => sum + f.size, 0);

      // Veritabanından çöpteki tüm dosya ve klasörleri sil
      await prisma.$transaction([
        prisma.file.deleteMany({ where: { userId: user.id, isTrash: true } }),
        prisma.folder.deleteMany({ where: { userId: user.id, isTrash: true } }),
        prisma.user.update({
          where: { id: user.id },
          data: { usedStorage: { decrement: totalFreedSize } },
        }),
      ]);

      return NextResponse.json({
        success: true,
        message: `Çöp kutusu tamamen boşaltıldı. Toplam ${trashedFiles.length} dosya kalıcı olarak silindi.`,
      });
    }
  } catch (error) {
    console.error('Kalıcı silme hatası:', error);
    return NextResponse.json({ error: 'Kalıcı silme sırasında bir hata oluştu.' }, { status: 500 });
  }
}
