import { NextResponse } from 'next/server';
import { getCurrentUser, removeAuthCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deleteFromStorage } from '@/lib/storage';

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    // 1. Kullanıcının tüm dosyalarını bul ve depolamadan sil
    const userFiles = await prisma.file.findMany({
      where: { userId: user.id },
      select: { storagePath: true, storageProvider: true },
    });

    for (const f of userFiles) {
      await deleteFromStorage(f.storagePath, f.storageProvider);
    }

    // 2. Kullanıcıyı ve ilişkili tüm kayıtları sil (Cascade)
    await prisma.user.delete({
      where: { id: user.id },
    });

    // 3. Oturum çerezini temizle
    await removeAuthCookie();

    return NextResponse.json({ success: true, message: 'Hesabınız ve tüm verileriniz başarıyla silindi.' });
  } catch (error) {
    console.error('Hesap silme hatası:', error);
    return NextResponse.json({ error: 'Hesap silinirken bir hata oluştu.' }, { status: 500 });
  }
}
