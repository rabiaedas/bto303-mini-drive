import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/shares/shared-with-me
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
  }

  try {
    // Kullanıcının ID veya e-posta adresiyle eşleşen paylaşımları bul
    const shares = await prisma.share.findMany({
      where: {
        OR: [{ targetUserId: user.id }, { targetEmail: user.email.toLowerCase() }],
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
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

    // Çöpte olmayan aktif öğeleri filtrele
    const validShares = shares.filter((s) => {
      if (s.folder && !s.folder.isTrash) return true;
      if (s.file && !s.file.isTrash) return true;
      return false;
    });

    return NextResponse.json({
      shares: validShares,
      count: validShares.length,
    });
  } catch (error) {
    console.error('Paylaşılanları listeleme hatası:', error);
    return NextResponse.json({ error: 'Paylaşılan öğeler getirilemedi.' }, { status: 500 });
  }
}
