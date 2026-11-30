import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/starred: Yıldızlı dosya ve klasörleri listeleme
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const starred = await prisma.starredItem.findMany({
      where: { userId: user.id },
      include: {
        folder: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        file: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const folders = starred
      .filter((s) => s.folder && !s.folder.isTrash)
      .map((s) => ({ ...s.folder!, isStarred: true }));

    const files = starred
      .filter((s) => s.file && !s.file.isTrash)
      .map((s) => ({ ...s.file!, isStarred: true }));

    return NextResponse.json({
      folders,
      files,
      count: folders.length + files.length,
    });
  } catch (error) {
    console.error('Yıldızlı öğeler hatası:', error);
    return NextResponse.json({ error: 'Yıldızlı öğeler getirilemedi.' }, { status: 500 });
  }
}

// POST /api/starred: Yıldız ekle / kaldır
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { folderId, fileId } = await req.json();

    if (folderId) {
      const existing = await prisma.starredItem.findFirst({
        where: { userId: user.id, folderId },
      });

      if (existing) {
        await prisma.starredItem.delete({ where: { id: existing.id } });
        return NextResponse.json({ isStarred: false, message: 'Yıldız kaldırıldı.' });
      } else {
        await prisma.starredItem.create({
          data: { userId: user.id, folderId },
        });
        return NextResponse.json({ isStarred: true, message: 'Yıldızlara eklendi.' });
      }
    }

    if (fileId) {
      const existing = await prisma.starredItem.findFirst({
        where: { userId: user.id, fileId },
      });

      if (existing) {
        await prisma.starredItem.delete({ where: { id: existing.id } });
        return NextResponse.json({ isStarred: false, message: 'Yıldız kaldırıldı.' });
      } else {
        await prisma.starredItem.create({
          data: { userId: user.id, fileId },
        });
        return NextResponse.json({ isStarred: true, message: 'Yıldızlara eklendi.' });
      }
    }

    return NextResponse.json({ error: 'folderId veya fileId zorunludur.' }, { status: 400 });
  } catch (error) {
    console.error('Yıldızlama hatası:', error);
    return NextResponse.json({ error: 'Yıldızlama işlemi başarısız.' }, { status: 500 });
  }
}
