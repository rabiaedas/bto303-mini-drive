import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFolderPermission } from '@/lib/permissions';

// GET /api/folders?folderId=xxx
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');

  try {
    let currentFolder = null;
    let breadcrumbs: Array<{ id: string | null; name: string }> = [{ id: null, name: 'Ana Klasör' }];
    let userPermission: 'OWNER' | 'EDITOR' | 'VIEWER' = 'OWNER';

    if (folderId) {
      // Klasör yetki kontrolü
      const perm = await checkFolderPermission(user.id, user.email, folderId, 'VIEWER');
      if (!perm.allowed) {
        return NextResponse.json({ error: perm.error || 'Bu klasörü görüntüleme yetkiniz yok.' }, { status: 403 });
      }
      userPermission = perm.role || 'VIEWER';

      currentFolder = await prisma.folder.findUnique({
        where: { id: folderId },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });

      if (!currentFolder || currentFolder.isTrash) {
        return NextResponse.json({ error: 'Klasör bulunamadı veya çöpte.' }, { status: 404 });
      }

      // Yol çubuğu (Breadcrumbs) oluşturma - köke kadar git
      const pathList: Array<{ id: string; name: string }> = [];
      let tempParentId = currentFolder.parentId;

      while (tempParentId) {
        const p = await prisma.folder.findUnique({
          where: { id: tempParentId },
          select: { id: true, name: true, parentId: true },
        });
        if (p) {
          pathList.unshift({ id: p.id, name: p.name });
          tempParentId = p.parentId;
        } else {
          break;
        }
      }

      pathList.push({ id: currentFolder.id, name: currentFolder.name });
      breadcrumbs = [{ id: null, name: 'Ana Klasör' }, ...pathList];
    }

    // Klasörün sahibi veya erişim sağlanan kullanıcının alt klasörlerini getir
    const targetUserId = currentFolder ? currentFolder.userId : user.id;

    // Alt klasörler
    const folders = await prisma.folder.findMany({
      where: {
        userId: targetUserId,
        parentId: folderId || null,
        isTrash: false,
      },
      include: {
        starredItems: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Dosyalar
    const files = await prisma.file.findMany({
      where: {
        userId: targetUserId,
        folderId: folderId || null,
        isTrash: false,
      },
      include: {
        starredItems: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Yıldızlı bilgisini boolean olarak dönüştür
    const formattedFolders = folders.map((f) => ({
      ...f,
      isStarred: f.starredItems.length > 0,
      starredItems: undefined,
    }));

    const formattedFiles = files.map((f) => ({
      ...f,
      isStarred: f.starredItems.length > 0,
      starredItems: undefined,
    }));

    return NextResponse.json({
      currentFolder,
      breadcrumbs,
      permission: userPermission,
      folders: formattedFolders,
      files: formattedFiles,
    });
  } catch (error) {
    console.error('Klasör listeleme hatası:', error);
    return NextResponse.json({ error: 'Klasör içeriği getirilemedi.' }, { status: 500 });
  }
}

// POST /api/folders: Yeni klasör oluşturma
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { name, parentId, color } = await req.json();

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Klasör adı boş olamaz.' }, { status: 400 });
    }

    const cleanName = name.trim();
    if (cleanName.length > 60) {
      return NextResponse.json({ error: 'Klasör adı en fazla 60 karakter olabilir.' }, { status: 400 });
    }

    let targetUserId = user.id;

    // Eğer bir alt klasörde oluşturuluyorsa, izin kontrolü yap
    if (parentId) {
      const perm = await checkFolderPermission(user.id, user.email, parentId, 'EDITOR');
      if (!perm.allowed) {
        return NextResponse.json({ error: perm.error || 'Bu klasör içine yeni klasör ekleme izniniz yok.' }, { status: 403 });
      }

      const parentFolder = await prisma.folder.findUnique({
        where: { id: parentId },
        select: { userId: true, isTrash: true },
      });

      if (!parentFolder || parentFolder.isTrash) {
        return NextResponse.json({ error: 'Hedef klasör bulunamadı veya çöpte.' }, { status: 404 });
      }
      targetUserId = parentFolder.userId;
    }

    // Aynı klasörde aynı adlı ikinci klasör engellenir (Kural: Modül 2)
    const existing = await prisma.folder.findFirst({
      where: {
        userId: targetUserId,
        parentId: parentId || null,
        name: cleanName,
        isTrash: false,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `"${cleanName}" adında bir klasör bu konumda zaten mevcut.` },
        { status: 400 }
      );
    }

    const newFolder = await prisma.folder.create({
      data: {
        name: cleanName,
        userId: targetUserId,
        parentId: parentId || null,
        color: color || 'blue',
      },
    });

    return NextResponse.json({ success: true, folder: newFolder }, { status: 201 });
  } catch (error) {
    console.error('Klasör oluşturma hatası:', error);
    return NextResponse.json({ error: 'Klasör oluşturulurken bir hata oluştu.' }, { status: 500 });
  }
}
