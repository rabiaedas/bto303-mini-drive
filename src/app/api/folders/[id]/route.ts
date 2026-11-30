import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFolderPermission } from '@/lib/permissions';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * Döngüsel taşıma kontrolü:
 * targetParentId, sourceFolderId'nin kendisi veya alt klasörü mü?
 */
async function isDescendantFolder(sourceFolderId: string, targetParentId: string): Promise<boolean> {
  if (sourceFolderId === targetParentId) return true;

  let currentId: string | null = targetParentId;
  while (currentId) {
    if (currentId === sourceFolderId) return true;
    const parentFolder: { parentId: string | null } | null = await prisma.folder.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });
    currentId = parentFolder?.parentId || null;
  }
  return false;
}

// GET /api/folders/[id]
export async function GET(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const perm = await checkFolderPermission(user.id, user.email, id, 'VIEWER');
  if (!perm.allowed) {
    return NextResponse.json({ error: perm.error || 'Yetkiniz yok.' }, { status: 403 });
  }

  const folder = await prisma.folder.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ folder, permission: perm.role });
}

// PUT /api/folders/[id]: Yeniden adlandırma, renk değiştirme veya taşıma
export async function PUT(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  // Düzenleme yetkisi kontrolü (EDITOR veya OWNER)
  const perm = await checkFolderPermission(user.id, user.email, id, 'EDITOR');
  if (!perm.allowed) {
    return NextResponse.json({ error: perm.error || 'Bu klasörü düzenleme yetkiniz yok.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, color, parentId } = body;

    const currentFolder = await prisma.folder.findUnique({
      where: { id },
    });

    if (!currentFolder || currentFolder.isTrash) {
      return NextResponse.json({ error: 'Klasör bulunamadı veya çöpte.' }, { status: 404 });
    }

    const updateData: { name?: string; color?: string; parentId?: string | null } = {};

    // 1. İsim güncelleme
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json({ error: 'Klasör adı boş bırakılamaz.' }, { status: 400 });
      }
      const cleanName = name.trim();
      if (cleanName.length > 60) {
        return NextResponse.json({ error: 'Klasör adı en fazla 60 karakter olabilir.' }, { status: 400 });
      }

      // Aynı konumda aynı isim çakışması kontrolü
      const targetParent = parentId !== undefined ? parentId : currentFolder.parentId;
      const conflict = await prisma.folder.findFirst({
        where: {
          userId: currentFolder.userId,
          parentId: targetParent,
          name: cleanName,
          id: { not: currentFolder.id },
          isTrash: false,
        },
      });

      if (conflict) {
        return NextResponse.json({ error: `"${cleanName}" adında bir klasör hedef konumda zaten mevcut.` }, { status: 400 });
      }

      updateData.name = cleanName;
    }

    // 2. Renk güncelleme
    if (color !== undefined) {
      updateData.color = color;
    }

    // 3. Taşıma işlemi (parentId değişimi)
    if (parentId !== undefined) {
      const targetParentId = parentId === null || parentId === '' ? null : parentId;

      if (targetParentId !== currentFolder.parentId) {
        // Döngüsel referans kontrolü: Klasör kendi içine veya alt klasörüne taşınamaz
        if (targetParentId) {
          const isInvalid = await isDescendantFolder(currentFolder.id, targetParentId);
          if (isInvalid) {
            return NextResponse.json(
              { error: 'Bir klasör kendi içine veya kendi alt klasörüne taşınamaz.' },
              { status: 400 }
            );
          }

          // Hedef klasör iznini de kontrol et
          const targetPerm = await checkFolderPermission(user.id, user.email, targetParentId, 'EDITOR');
          if (!targetPerm.allowed) {
            return NextResponse.json({ error: 'Hedef klasöre taşıma izniniz bulunmamaktadır.' }, { status: 403 });
          }
        }

        // Hedef konumda aynı isimde klasör var mı?
        const checkName = updateData.name || currentFolder.name;
        const conflict = await prisma.folder.findFirst({
          where: {
            userId: currentFolder.userId,
            parentId: targetParentId,
            name: checkName,
            id: { not: currentFolder.id },
            isTrash: false,
          },
        });

        if (conflict) {
          return NextResponse.json({ error: `Hedef konumda "${checkName}" isimli bir klasör zaten mevcut.` }, { status: 400 });
        }

        updateData.parentId = targetParentId;
      }
    }

    const updated = await prisma.folder.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, folder: updated });
  } catch (error) {
    console.error('Klasör güncelleme hatası:', error);
    return NextResponse.json({ error: 'Klasör güncellenirken bir hata oluştu.' }, { status: 500 });
  }
}

// DELETE /api/folders/[id]: Klasörü ve altındakileri çöpe taşıma (YALNIZCA SAHİBİ)
export async function DELETE(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  // Kural: Klasörü yalnızca sahibi silebilir!
  const perm = await checkFolderPermission(user.id, user.email, id, 'OWNER');
  if (!perm.allowed) {
    return NextResponse.json({ error: 'Klasörü yalnızca sahibi silebilir.' }, { status: 403 });
  }

  try {
    const now = new Date();

    // Rekürsif olarak tüm alt klasör id'lerini topla
    async function collectDescendantFolderIds(folderId: string): Promise<string[]> {
      const subs = await prisma.folder.findMany({
        where: { parentId: folderId },
        select: { id: true },
      });
      let ids = [folderId];
      for (const sub of subs) {
        const descendantIds = await collectDescendantFolderIds(sub.id);
        ids = ids.concat(descendantIds);
      }
      return ids;
    }

    const allFolderIds = await collectDescendantFolderIds(id);

    // Tüm bu klasörlerdeki dosyaları çöpe taşı
    await prisma.file.updateMany({
      where: { folderId: { in: allFolderIds }, isTrash: false },
      data: { isTrash: true, deletedAt: now },
    });

    // Tüm bu klasörleri çöpe taşı
    await prisma.folder.updateMany({
      where: { id: { in: allFolderIds }, isTrash: false },
      data: { isTrash: true, deletedAt: now },
    });

    return NextResponse.json({ success: true, message: 'Klasör ve içeriği çöp kutusuna taşındı.' });
  } catch (error) {
    console.error('Klasör silme hatası:', error);
    return NextResponse.json({ error: 'Klasör çöpe taşınırken bir hata oluştu.' }, { status: 500 });
  }
}
