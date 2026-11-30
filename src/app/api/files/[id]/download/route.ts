import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkFilePermission } from '@/lib/permissions';
import { getFileBuffer } from '@/lib/storage';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();

  const file = await prisma.file.findUnique({
    where: { id },
  });

  if (!file || file.isTrash) {
    return NextResponse.json({ error: 'Dosya bulunamadı veya çöpte.' }, { status: 404 });
  }

  // Genel paylaşımlı (Public link) veya oturum açmış kullanıcı kontrolü
  let allowed = false;
  if (file.isPublicShared) {
    allowed = true;
  } else if (user) {
    const perm = await checkFilePermission(user.id, user.email, id, 'VIEWER');
    allowed = perm.allowed;
  }

  if (!allowed) {
    return NextResponse.json({ error: 'Bu dosyayı indirme yetkiniz bulunmamaktadır.' }, { status: 403 });
  }

  // Depolamadan dosyayı al
  const buffer = await getFileBuffer(file.storagePath, file.storageProvider, file.contentBase64);
  if (!buffer) {
    return NextResponse.json({ error: 'Dosya içeriği depodan okunamadı.' }, { status: 404 });
  }

  const encodedFileName = encodeURIComponent(file.name);

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': file.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${file.name}"; filename*=UTF-8''${encodedFileName}`,
      'Content-Length': buffer.length.toString(),
      'Cache-Control': 'private, no-cache, no-store, must-revalidate',
    },
  });
}
