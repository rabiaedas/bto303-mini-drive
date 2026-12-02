import { PrismaClient } from '@prisma/client';

/**
 * Supabase Transaction Pooler (port 6543) ve SSL bağlantısı için
 * DATABASE_URL parametresini güvenli hale getirir.
 */
function resolveDatabaseUrl(): string | undefined {
  let url = process.env.DATABASE_URL;
  if (!url) return undefined;

  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    const params: string[] = [];
    if (url.includes(':6543/') && !url.includes('pgbouncer=true')) {
      params.push('pgbouncer=true');
    }
    if (!url.includes('sslmode=')) {
      params.push('sslmode=require');
    }
    if (params.length > 0) {
      url += (url.includes('?') ? '&' : '?') + params.join('&');
    }
  }

  return url;
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

const databaseUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    ...(databaseUrl ? { datasources: { db: { url: databaseUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
