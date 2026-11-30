import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFilePermission, checkFolderPermission } from '@/lib/permissions';
import { sanitizeFileName } from '@/lib/file-validator';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/files/[id]
export async function GET(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const perm = await checkFilePermission(user.id, user.email, id, 'VIEWER');
  if (!perm.allowed) {
    return NextResponse.json({ error: perm.error || 'Yetkiniz yok.' }, { status: 403 });
  }

  const file = await prisma.file.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      folder: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ file, permission: perm.role });
}

// PUT /api/files/[id]: Yeniden adlandırma veya taşıma
export async function PUT(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  // Düzenleme izni denetimi (EDITOR veya OWNER)
  const perm = await checkFilePermission(user.id, user.email, id, 'EDITOR');
  if (!perm.allowed) {
    return NextResponse.json({ error: perm.error || 'Bu dosyayı düzenleme izniniz yok.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, folderId } = body;

    const currentFile = await prisma.file.findUnique({
      where: { id },
    });

    if (!currentFile || currentFile.isTrash) {
      return NextResponse.json({ error: 'Dosya bulunamadı veya çöpte.' }, { status: 404 });
    }

    const updateData: { name?: string; folderId?: string | null } = {};

    // 1. İsim Değiştirme
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json({ error: 'Dosya adı boş bırakılamaz.' }, { status: 400 });
      }

      let cleanName = sanitizeFileName(name.trim());

      // Özgün dosya uzantısını koru
      const originalDot = currentFile.name.lastIndexOf('.');
      const originalExt = originalDot > 0 ? currentFile.name.substring(originalDot).toLowerCase() : '';

      if (originalExt && !cleanName.toLowerCase().endsWith(originalExt)) {
        cleanName += originalExt;
      }

      // Hedef konumda aynı isimde dosya var mı?
      const targetFolder = folderId !== undefined ? folderId : currentFile.folderId;
      const conflict = await prisma.file.findFirst({
        where: {
          userId: currentFile.userId,
          folderId: targetFolder,
          name: cleanName,
          id: { not: currentFile.id },
          isTrash: false,
        },
      });

      if (conflict) {
        return NextResponse.json(
          { error: `"${cleanName}" adında bir dosya hedef konumda zaten mevcut.` },
          { status: 400 }
        );
      }

      updateData.name = cleanName;
    }

    // 2. Klasöre Taşıma
    if (folderId !== undefined) {
      const targetFolderId = folderId === null || folderId === '' ? null : folderId;

      if (targetFolderId !== currentFile.folderId) {
        if (targetFolderId) {
          // Hedef klasöre düzenleme izni var mı?
          const targetPerm = await checkFolderPermission(user.id, user.email, targetFolderId, 'EDITOR');
          if (!targetPerm.allowed) {
            return NextResponse.json(
              { error: 'Hedef klasöre dosya taşıma (düzenleme) izniniz bulunmamaktadır.' },
              { status: 403 }
            );
          }
        }

        const checkName = updateData.name || currentFile.name;
        const conflict = await prisma.file.findFirst({
          where: {
            userId: currentFile.userId,
            folderId: targetFolderId,
            name: checkName,
            id: { not: currentFile.id },
            isTrash: false,
          },
        });

        if (conflict) {
          return NextResponse.json(
            { error: `Hedef klasörde "${checkName}" adında bir dosya zaten mevcut.` },
            { status: 400 }
          );
        }

        updateData.folderId = targetFolderId;
      }
    }

    const updated = await prisma.file.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, file: updated });
  } catch (error) {
    console.error('Dosya güncelleme hatası:', error);
    return NextResponse.json({ error: 'Dosya güncellenirken bir hata oluştu.' }, { status: 500 });
  }
}

// DELETE /api/files/[id]: Dosyayı çöp kutusuna taşıma (YALNIZCA SAHİBİ)
export async function DELETE(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  // Kural: Dosyayı yalnızca sahibi silebilir!
  const perm = await checkFilePermission(user.id, user.email, id, 'OWNER');
  if (!perm.allowed) {
    return NextResponse.json({ error: 'Dosyayı yalnızca sahibi silebilir.' }, { status: 403 });
  }

  try {
    await prisma.file.update({
      where: { id },
      data: { isTrash: true, deletedAt: new Date() },
    });

    return NextResponse.json({ success: true, message: 'Dosya çöp kutusuna taşındı.' });
  } catch (error) {
    console.error('Dosya silme hatası:', error);
    return NextResponse.json({ error: 'Dosya çöpe taşınırken hata oluştu.' }, { status: 500 });
  }
}
