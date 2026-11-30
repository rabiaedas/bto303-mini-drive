'use client';

import { X, Download, FileText, Image as ImageIcon } from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

interface PreviewModalProps {
  isOpen: boolean;
  file: {
    id: string;
    name: string;
    mimeType: string;
    size: number;
    createdAt?: string;
  } | null;
  onClose: () => void;
}

export default function PreviewModal({ isOpen, file, onClose }: PreviewModalProps) {
  if (!isOpen || !file) return null;

  const isPdf = file.mimeType === 'application/pdf';
  const isImage = file.mimeType.startsWith('image/');
  const previewUrl = `/api/files/${file.id}/preview`;
  const downloadUrl = `/api/files/${file.id}/download`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-4xl h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Başlık Çubuğu */}
        <div className="h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3 overflow-hidden">
            {isPdf ? (
              <FileText className="w-5 h-5 text-rose-500 shrink-0" />
            ) : (
              <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
            )}
            <div className="truncate">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{file.name}</div>
              <div className="text-[11px] text-slate-400">
                {file.mimeType} · {formatBytes(file.size)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={downloadUrl}
              download={file.name}
              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>İndir</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Önizleme Gövdesi */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-950/50 overflow-hidden flex items-center justify-center p-2 sm:p-4">
          {isImage ? (
            <div className="w-full h-full flex items-center justify-center overflow-auto">
              <img
                src={previewUrl}
                alt={file.name}
                className="max-w-full max-h-full object-contain rounded-xl shadow-lg"
              />
            </div>
          ) : isPdf ? (
            <iframe
              src={`${previewUrl}#toolbar=1`}
              title={file.name}
              className="w-full h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
            />
          ) : (
            <div className="text-center p-6 space-y-3">
              <FileText className="w-12 h-12 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Bu dosya türü için canlı önizleme desteklenmiyor.
              </div>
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
  );
}
