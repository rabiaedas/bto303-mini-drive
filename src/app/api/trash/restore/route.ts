import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST /api/trash/restore
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { type, id } = await req.json();

    if (!type || !id) {
      return NextResponse.json({ error: 'Öğe türü ve kimliği zorunludur.' }, { status: 400 });
    }

    if (type === 'file') {
      const file = await prisma.file.findFirst({
        where: { id, userId: user.id, isTrash: true },
      });

      if (!file) {
        return NextResponse.json({ error: 'Geri yüklenecek dosya bulunamadı.' }, { status: 404 });
      }

      // Kural: Özgün klasör silinmiş veya çöpte ise Ana klasöre (null) geçer
      let targetFolderId = file.folderId;
      if (targetFolderId) {
        const parentFolder = await prisma.folder.findUnique({
          where: { id: targetFolderId },
        });

        if (!parentFolder || parentFolder.isTrash) {
          targetFolderId = null; // Ana klasöre taşı
        }
      }

      // İsim çakışması kontrolü
      const conflict = await prisma.file.findFirst({
        where: {
          userId: user.id,
          folderId: targetFolderId,
          name: file.name,
          isTrash: false,
        },
      });

      let restoreName = file.name;
      if (conflict) {
        const dotIndex = file.name.lastIndexOf('.');
        const namePart = dotIndex > 0 ? file.name.substring(0, dotIndex) : file.name;
        const extPart = dotIndex > 0 ? file.name.substring(dotIndex) : '';
        restoreName = `${namePart} (Geri Yüklenen)${extPart}`;
      }

      const restored = await prisma.file.update({
        where: { id: file.id },
        data: {
          isTrash: false,
          deletedAt: null,
          folderId: targetFolderId,
          name: restoreName,
        },
      });

      return NextResponse.json({
        success: true,
        message: targetFolderId ? 'Dosya özgün klasörüne geri yüklendi.' : 'Özgün klasör bulunamadığı için dosya Ana Klasöre geri yüklendi.',
        file: restored,
      });
    } else if (type === 'folder') {
      const folder = await prisma.folder.findFirst({
        where: { id, userId: user.id, isTrash: true },
      });

      if (!folder) {
        return NextResponse.json({ error: 'Geri yüklenecek klasör bulunamadı.' }, { status: 404 });
      }

      // Kural: Özgün üst klasör çöpte ise Ana klasöre geçer
      let targetParentId = folder.parentId;
      if (targetParentId) {
        const parentFolder = await prisma.folder.findUnique({
          where: { id: targetParentId },
        });

        if (!parentFolder || parentFolder.isTrash) {
          targetParentId = null;
        }
      }

      // Klasörün altındaki tüm alt klasör ve dosyaları da geri yükle
      async function collectDescendantFolderIds(fId: string): Promise<string[]> {
        const subs = await prisma.folder.findMany({ where: { parentId: fId }, select: { id: true } });
        let ids = [fId];
        for (const sub of subs) {
          ids = ids.concat(await collectDescendantFolderIds(sub.id));
        }
        return ids;
      }

      const allFolderIds = await collectDescendantFolderIds(folder.id);

      await prisma.$transaction([
        prisma.folder.updateMany({
          where: { id: { in: allFolderIds } },
          data: { isTrash: false, deletedAt: null },
        }),
        prisma.folder.update({
          where: { id: folder.id },
          data: { parentId: targetParentId },
        }),
        prisma.file.updateMany({
          where: { folderId: { in: allFolderIds }, isTrash: true },
          data: { isTrash: false, deletedAt: null },
        }),
      ]);

      return NextResponse.json({
        success: true,
        message: targetParentId ? 'Klasör ve içeriği özgün yerine geri yüklendi.' : 'Özgün üst klasör bulunamadığı için klasör Ana Klasöre geri yüklendi.',
      });
    } else {
      return NextResponse.json({ error: 'Geçersiz öğe türü.' }, { status: 400 });
    }
  } catch (error) {
    console.error('Geri yükleme hatası:', error);
    return NextResponse.json({ error: 'Geri yükleme sırasında bir hata oluştu.' }, { status: 500 });
  }
}
