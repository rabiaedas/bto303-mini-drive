import { prisma } from './prisma';

export type RequiredPermission = 'VIEWER' | 'EDITOR' | 'OWNER';

/**
 * Kullanıcının belirtilen klasör üzerindeki yetkisini denetler.
 * Klasör paylaşımı miras alma (inheritance) kuralı ile alt klasörlere de geçer.
 */
export async function checkFolderPermission(
  userId: string,
  userEmail: string,
  folderId: string,
  required: RequiredPermission
): Promise<{ allowed: boolean; role: 'OWNER' | 'EDITOR' | 'VIEWER' | null; error?: string }> {
  const folder = await prisma.folder.findUnique({
    where: { id: folderId },
    select: { id: true, userId: true, parentId: true, isTrash: true },
  });

  if (!folder) {
    return { allowed: false, role: null, error: 'Klasör bulunamadı' };
  }

  // 1. Sahip kontrolü
  if (folder.userId === userId) {
    return { allowed: true, role: 'OWNER' };
  }

  // Sahip olma zorunluysa (Silme ve Paylaşım Yönetimi) başkası yapamaz
  if (required === 'OWNER') {
    return { allowed: false, role: null, error: 'Bu işlem yalnızca klasörün sahibine aittir.' };
  }

  // 2. Doğrudan veya üst klasörlerden devralınan paylaşım kontrolü
  let currentFolderId: string | null = folder.id;

  while (currentFolderId) {
    const share = await prisma.share.findFirst({
      where: {
        folderId: currentFolderId,
        OR: [{ targetUserId: userId }, { targetEmail: userEmail }],
      },
      select: { role: true },
    });

    if (share) {
      if (share.role === 'EDITOR') {
        return { allowed: true, role: 'EDITOR' };
      }
      if (share.role === 'VIEWER') {
        if (required === 'VIEWER') {
          return { allowed: true, role: 'VIEWER' };
        } else {
          return {
            allowed: false,
            role: 'VIEWER',
            error: 'Bu işlem için düzenleme (EDITOR) yetkisine sahip olmalısınız.',
          };
        }
      }
    }

    // Üst klasöre geç
    const parentFolder: { parentId: string | null } | null = await prisma.folder.findUnique({
      where: { id: currentFolderId },
      select: { parentId: true },
    });
    currentFolderId = parentFolder?.parentId || null;
  }

  return { allowed: false, role: null, error: 'Bu klasöre erişim yetkiniz bulunmamaktadır.' };
}

/**
 * Kullanıcının belirtilen dosya üzerindeki yetkisini denetler.
 */
export async function checkFilePermission(
  userId: string,
  userEmail: string,
  fileId: string,
  required: RequiredPermission
): Promise<{ allowed: boolean; role: 'OWNER' | 'EDITOR' | 'VIEWER' | null; error?: string }> {
  const file = await prisma.file.findUnique({
    where: { id: fileId },
    select: { id: true, userId: true, folderId: true, isTrash: true, isPublicShared: true },
  });

  if (!file) {
    return { allowed: false, role: null, error: 'Dosya bulunamadı' };
  }

  // Sahip kontrolü
  if (file.userId === userId) {
    return { allowed: true, role: 'OWNER' };
  }

  if (required === 'OWNER') {
    return { allowed: false, role: null, error: 'Bu işlem yalnızca dosyanın sahibine aittir.' };
  }

  // Doğrudan dosya paylaşımı kontrolü
  const fileShare = await prisma.share.findFirst({
    where: {
      fileId: file.id,
      OR: [{ targetUserId: userId }, { targetEmail: userEmail }],
    },
    select: { role: true },
  });

  if (fileShare) {
    if (fileShare.role === 'EDITOR') {
      return { allowed: true, role: 'EDITOR' };
    }
    if (fileShare.role === 'VIEWER') {
      if (required === 'VIEWER') {
        return { allowed: true, role: 'VIEWER' };
      } else {
        return { allowed: false, role: 'VIEWER', error: 'Düzenleme yetkiniz yok.' };
      }
    }
  }

  // Bulunduğu klasörden devralınan izin kontrolü
  if (file.folderId) {
    return checkFolderPermission(userId, userEmail, file.folderId, required);
  }

  return { allowed: false, role: null, error: 'Bu dosyaya erişim yetkiniz bulunmamaktadır.' };
}
