import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFilePermission } from '@/lib/permissions';

// POST /api/shares/public-link
// body: { fileId: string, enable: boolean }
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { fileId, enable } = await req.json();

    if (!fileId) {
      return NextResponse.json({ error: 'Dosya kimliği belirtilmedi.' }, { status: 400 });
    }

    // Yalnızca dosya sahibi genel bağlantıyı açıp kapatabilir
    const perm = await checkFilePermission(user.id, user.email, fileId, 'OWNER');
    if (!perm.allowed) {
      return NextResponse.json({ error: 'Genel bağlantı ayarını yalnızca dosya sahibi değiştirebilir.' }, { status: 403 });
    }

    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file || file.isTrash) {
      return NextResponse.json({ error: 'Dosya bulunamadı veya çöpte.' }, { status: 404 });
    }

    let token = file.publicShareToken;
    if (enable && !token) {
      token = `share_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
    }

    const updated = await prisma.file.update({
      where: { id: fileId },
      data: {
        isPublicShared: Boolean(enable),
        publicShareToken: enable ? token : file.publicShareToken,
      },
    });

    return NextResponse.json({
      success: true,
      isPublicShared: updated.isPublicShared,
      token: updated.publicShareToken,
      message: enable
        ? 'Bağlantıyla paylaşım açıldı. Bağlantıya sahip herkes dosyayı görüntüleyebilir.'
        : 'Bağlantıyla paylaşım kapatıldı.',
    });
  } catch (error) {
    console.error('Genel bağlantı paylaşım hatası:', error);
    return NextResponse.json({ error: 'Bağlantı paylaşımı güncellenemedi.' }, { status: 500 });
  }
}
