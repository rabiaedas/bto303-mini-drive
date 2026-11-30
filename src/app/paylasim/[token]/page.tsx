import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { HardDrive, Download, FileText, Image as ImageIcon, Globe, ArrowLeft, AlertCircle } from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function PublicSharePage({ params }: PageProps) {
  const { token } = await params;

  const file = await prisma.file.findFirst({
    where: {
      publicShareToken: token,
      isPublicShared: true,
      isTrash: false,
    },
    include: {
      user: { select: { name: true } },
    },
  });

  if (!file) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Bağlantı Geçersiz veya Kapatılmış</h1>
          <p className="text-xs text-slate-500">
            Bu dosyanın genel paylaşım bağlantısı dosya sahibi tarafından kapatılmış ya da dosya silinmiş olabilir.
          </p>
          <Link
            href="/giris"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Mini Drive&apos;a Git</span>
          </Link>
        </div>
      </main>
    );
  }

  const isPdf = file.mimeType === 'application/pdf';
  const isImage = file.mimeType.startsWith('image/');
  const downloadUrl = `/api/files/${file.id}/download`;
  const previewUrl = `/api/files/${file.id}/preview`;

  return (
    <main className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* Üst Bar */}
      <header className="h-16 px-4 sm:px-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
            <HardDrive className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">Mini Drive</span>
            <span className="text-[10px] block text-emerald-600 font-semibold flex items-center gap-1">
              <Globe className="w-3 h-3" />
              <span>Genel Paylaşım Bağlantısı</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={downloadUrl}
            download={file.name}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Dosyayı İndir</span>
          </a>
        </div>
      </header>

      {/* Önizleme Alanı */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 max-w-5xl mx-auto w-full">
        <div className="w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col h-[75vh]">
          {/* Dosya Bilgi Şeridi */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/40 shrink-0">
            <div className="flex items-center gap-3 overflow-hidden">
              {isPdf ? (
                <FileText className="w-6 h-6 text-rose-500 shrink-0" />
              ) : (
                <ImageIcon className="w-6 h-6 text-blue-500 shrink-0" />
              )}
              <div className="truncate">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{file.name}</div>
                <div className="text-[11px] text-slate-400">
                  {formatBytes(file.size)} · Paylaşan: <span className="font-semibold">{file.user.name}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Gövde */}
          <div className="flex-1 bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
            {isImage ? (
              <img
                src={previewUrl}
                alt={file.name}
                className="max-w-full max-h-full object-contain rounded-xl shadow-md"
              />
            ) : isPdf ? (
              <iframe
                src={`${previewUrl}#toolbar=1`}
                title={file.name}
                className="w-full h-full rounded-xl bg-white"
              />
            ) : (
              <div className="text-center space-y-3">
                <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                <div className="text-sm font-semibold">Bu dosya türü için canlı önizleme desteklenmiyor.</div>
                <a
                  href={downloadUrl}
                  download={file.name}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white"
                >
                  <Download className="w-4 h-4" />
                  <span>Dosyayı İndir</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
