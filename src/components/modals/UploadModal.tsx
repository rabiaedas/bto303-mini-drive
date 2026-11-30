'use client';

import { useState, useRef } from 'react';
import { UploadCloud, X, FileCheck, AlertCircle, FileText, Image as ImageIcon } from 'lucide-react';
import { formatBytes, MAX_FILE_SIZE } from '@/lib/file-validator';

interface UploadModalProps {
  isOpen: boolean;
  folderId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function UploadModal({
  isOpen,
  folderId,
  onClose,
  onSuccess,
}: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (f: File) => {
    setError(null);

    // İstemci tarafı ön kontrol (Sunucuda da tam güvenlik kontrolü yapılır)
    if (f.size > MAX_FILE_SIZE) {
      setError(`Dosya boyutu çok büyük (${formatBytes(f.size)}). Maksimum dosya boyutu 3 MB'dir.`);
      setFile(null);
      return;
    }

    const ext = f.name.substring(f.name.lastIndexOf('.') + 1).toLowerCase();
    const allowed = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
    if (!allowed.includes(ext)) {
      setError(`Geçersiz dosya türü (.${ext}). Yalnızca JPG, PNG, WEBP ve PDF kabul edilmektedir.`);
      setFile(null);
      return;
    }

    setFile(f);
  };

  const handleUpload = async () => {
    if (!file) return;

    setError(null);
    setLoading(true);
    setProgress(15);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (folderId) {
        formData.append('folderId', folderId);
      }

      setProgress(45);

      const res = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      setProgress(85);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Dosya yükleme başarısız oldu.');
      }

      setProgress(100);
      setTimeout(() => {
        setFile(null);
        setProgress(0);
        onSuccess();
        onClose();
      }, 400);
    } catch (err: any) {
      setError(err.message);
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-base">
            <UploadCloud className="w-5 h-5 text-emerald-500" />
            <span>Dosya Yükle</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-4">
          {/* Sürükle Bırak / Seçim Alanı */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
              dragActive
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/50 dark:bg-slate-800/30'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleChange}
              className="hidden"
            />

            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Dosyayı buraya sürükleyin ya da <span className="text-blue-600">tıklayarak seçin</span>
              </div>
              <div className="text-xs text-slate-400">
                Kabul edilen türler: <span className="font-semibold text-slate-600 dark:text-slate-300">JPG, PNG, WEBP, PDF</span> (Maksimum 3 MB)
              </div>
            </div>
          </div>

          {/* Seçili Dosya Kartı */}
          {file && (
            <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5 overflow-hidden">
                {file.name.toLowerCase().endsWith('.pdf') ? (
                  <FileText className="w-5 h-5 text-rose-500 shrink-0" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
                )}
                <div className="truncate">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{file.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{formatBytes(file.size)}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* İlerleme Çubuğu */}
          {loading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Yükleniyor ve güvenliği denetleniyor...</span>
                <span>%{progress}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              İptal
            </button>
            <button
              type="button"
              disabled={loading || !file}
              onClick={handleUpload}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 flex items-center gap-1.5"
            >
              <FileCheck className="w-4 h-4" />
              <span>{loading ? 'Yükleniyor...' : 'Yükle'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
