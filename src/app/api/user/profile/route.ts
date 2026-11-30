import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  // Kullanılan alanı dosyalardan hesaplayarak doğrula
  const files = await prisma.file.findMany({
    where: { userId: user.id },
    select: { size: true },
  });
  const recalculatedUsed = files.reduce((acc, f) => acc + f.size, 0);

  if (recalculatedUsed !== user.usedStorage) {
    await prisma.user.update({
      where: { id: user.id },
      data: { usedStorage: recalculatedUsed },
    });
  }

  const folderCount = await prisma.folder.count({ where: { userId: user.id, isTrash: false } });
  const fileCount = await prisma.file.count({ where: { userId: user.id, isTrash: false } });
  const trashCount = (await prisma.folder.count({ where: { userId: user.id, isTrash: true } })) +
    (await prisma.file.count({ where: { userId: user.id, isTrash: true } }));

  return NextResponse.json({
    user: {
      ...user,
      usedStorage: recalculatedUsed,
      stats: {
        folderCount,
        fileCount,
        trashCount,
      },
    },
  });
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { name } = await req.json();
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Ad soyad en az 2 karakter olmalıdır.' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: name.trim() },
      select: {
        id: true,
        name: true,
        email: true,
        usedStorage: true,
        storageQuota: true,
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    console.error('Profil güncelleme hatası:', error);
    return NextResponse.json({ error: 'Profil güncellenemedi.' }, { status: 500 });
  }
}
