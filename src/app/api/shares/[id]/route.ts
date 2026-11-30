import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// PUT /api/shares/[id]: İzin türünü güncelleme (VIEWER <-> EDITOR)
export async function PUT(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const { role } = await req.json();
    if (!['VIEWER', 'EDITOR'].includes(role)) {
      return NextResponse.json({ error: 'Geçersiz izin türü. VIEWER veya EDITOR olmalıdır.' }, { status: 400 });
    }

    const share = await prisma.share.findUnique({
      where: { id },
    });

    if (!share) {
      return NextResponse.json({ error: 'Paylaşım kaydı bulunamadı.' }, { status: 404 });
    }

    // Yalnızca paylaşımı oluşturan sahip değiştirebilir!
    if (share.ownerId !== user.id) {
      return NextResponse.json({ error: 'İzin türünü yalnızca öğenin sahibi değiştirebilir.' }, { status: 403 });
    }

    const updated = await prisma.share.update({
      where: { id },
      data: { role },
      include: {
        targetUser: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ success: true, message: 'İzin başarıyla güncellendi.', share: updated });
  } catch (error) {
    console.error('İzin güncelleme hatası:', error);
    return NextResponse.json({ error: 'İzin güncellenirken hata oluştu.' }, { status: 500 });
  }
}

// DELETE /api/shares/[id]: Paylaşımı kaldırma
export async function DELETE(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    const share = await prisma.share.findUnique({
      where: { id },
    });

    if (!share) {
      return NextResponse.json({ error: 'Paylaşım kaydı bulunamadı.' }, { status: 404 });
    }

    // Yalnızca sahip kaldırabilir
    if (share.ownerId !== user.id) {
      return NextResponse.json({ error: 'Paylaşımı yalnızca öğenin sahibi kaldırabilir.' }, { status: 403 });
    }

    await prisma.share.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Paylaşım kaldırıldı. Kullanıcı erişimi kaybetti.' });
  } catch (error) {
    console.error('Paylaşım kaldırma hatası:', error);
    return NextResponse.json({ error: 'Paylaşım kaldırılırken hata oluştu.' }, { status: 500 });
  }
}
