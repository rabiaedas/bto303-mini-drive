import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFilePermission, checkFolderPermission } from '@/lib/permissions';

// GET /api/shares?folderId=xxx veya ?fileId=xxx (Yalnızca sahip görebilir)
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');
  const fileId = searchParams.get('fileId');

  if (!folderId && !fileId) {
    return NextResponse.json({ error: 'folderId veya fileId belirtilmelidir.' }, { status: 400 });
  }

  try {
    // Paylaşım listesini yalnızca SAHİP görebilir ve yönetebilir
    if (folderId) {
      const perm = await checkFolderPermission(user.id, user.email, folderId, 'OWNER');
      if (!perm.allowed) {
        return NextResponse.json({ error: 'Paylaşım listesini yalnızca klasörün sahibi yönetebilir.' }, { status: 403 });
      }

      const shares = await prisma.share.findMany({
        where: { folderId },
        include: {
          targetUser: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      });

      return NextResponse.json({ shares });
    }

    if (fileId) {
      const perm = await checkFilePermission(user.id, user.email, fileId, 'OWNER');
      if (!perm.allowed) {
        return NextResponse.json({ error: 'Paylaşım listesini yalnızca dosyanın sahibi yönetebilir.' }, { status: 403 });
      }

      const shares = await prisma.share.findMany({
        where: { fileId },
        include: {
          targetUser: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      });

      return NextResponse.json({ shares });
    }
  } catch (error) {
    console.error('Paylaşım listeleme hatası:', error);
    return NextResponse.json({ error: 'Paylaşımlar getirilemedi.' }, { status: 500 });
  }
}

// POST /api/shares: Yeni paylaşım oluştur
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { folderId, fileId, targetEmail, role } = await req.json();

    if (!targetEmail || typeof targetEmail !== 'string' || !targetEmail.includes('@')) {
      return NextResponse.json({ error: 'Lütfen geçerli bir hedef e-posta adresi giriniz.' }, { status: 400 });
    }

    const cleanEmail = targetEmail.trim().toLowerCase();

    // Kullanıcı kendi kendisiyle paylaşamaz
    if (cleanEmail === user.email.toLowerCase()) {
      return NextResponse.json({ error: 'Kendi hesabınızla paylaşım yapamazsınız.' }, { status: 400 });
    }

    const validRole = role === 'EDITOR' ? 'EDITOR' : 'VIEWER';

    // Hedef kullanıcı kayıtlı mı kontrol et (varsa id bağla)
    const targetUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, name: true, email: true },
    });

    if (folderId) {
      // Yalnızca klasörün sahibi paylaşabilir
      const perm = await checkFolderPermission(user.id, user.email, folderId, 'OWNER');
      if (!perm.allowed) {
        return NextResponse.json({ error: 'Paylaşım izni yalnızca klasörün sahibine aittir.' }, { status: 403 });
      }

      // Zaten paylaşılmış mı?
      const existing = await prisma.share.findFirst({
        where: {
          folderId,
          targetEmail: cleanEmail,
        },
      });

      if (existing) {
        // İzni güncelle
        const updated = await prisma.share.update({
          where: { id: existing.id },
          data: { role: validRole },
        });
        return NextResponse.json({ success: true, message: 'Kullanıcının erişim izni güncellendi.', share: updated });
      }

      const newShare = await prisma.share.create({
        data: {
          ownerId: user.id,
          folderId,
          targetEmail: cleanEmail,
          targetUserId: targetUser?.id || null,
          role: validRole,
        },
      });

      return NextResponse.json({ success: true, message: 'Klasör başarıyla paylaşıldı.', share: newShare }, { status: 201 });
    }

    if (fileId) {
      // Yalnızca dosyanın sahibi paylaşabilir
      const perm = await checkFilePermission(user.id, user.email, fileId, 'OWNER');
      if (!perm.allowed) {
        return NextResponse.json({ error: 'Paylaşım izni yalnızca dosyanın sahibine aittir.' }, { status: 403 });
      }

      const existing = await prisma.share.findFirst({
        where: {
          fileId,
          targetEmail: cleanEmail,
        },
      });

      if (existing) {
        const updated = await prisma.share.update({
          where: { id: existing.id },
          data: { role: validRole },
        });
        return NextResponse.json({ success: true, message: 'Kullanıcının erişim izni güncellendi.', share: updated });
      }

      const newShare = await prisma.share.create({
        data: {
          ownerId: user.id,
          fileId,
          targetEmail: cleanEmail,
          targetUserId: targetUser?.id || null,
          role: validRole,
        },
      });

      return NextResponse.json({ success: true, message: 'Dosya başarıyla paylaşıldı.', share: newShare }, { status: 201 });
    }

    return NextResponse.json({ error: 'Klasör veya dosya belirtilmedi.' }, { status: 400 });
  } catch (error) {
    console.error('Paylaşım oluşturma hatası:', error);
    return NextResponse.json({ error: 'Paylaşım oluşturulurken hata oluştu.' }, { status: 500 });
  }
}
