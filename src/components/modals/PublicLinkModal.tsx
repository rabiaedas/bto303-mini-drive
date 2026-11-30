'use client';

import { useState } from 'react';
import { Globe, X, Copy, Check, AlertCircle } from 'lucide-react';

interface PublicLinkModalProps {
  isOpen: boolean;
  fileId: string;
  fileName: string;
  isPublicShared: boolean;
  publicShareToken: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PublicLinkModal({
  isOpen,
  fileId,
  fileName,
  isPublicShared,
  publicShareToken,
  onClose,
  onSuccess,
}: PublicLinkModalProps) {
  const [enabled, setEnabled] = useState(isPublicShared);
  const [token, setToken] = useState(publicShareToken);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const publicUrl = typeof window !== 'undefined' && token
    ? `${window.location.origin}/paylasim/${token}`
    : '';

  const handleToggle = async (newVal: boolean) => {
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/shares/public-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, enable: newVal }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'İşlem başarısız.');

      setEnabled(data.isPublicShared);
      setToken(data.token);
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-base">
            <Globe className="w-5 h-5 text-emerald-500" />
            <span>Bağlantıyla Paylaş (Genel Link)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Dosya: <span className="font-semibold text-slate-800 dark:text-slate-200">{fileName}</span>
          </div>

          {/* Açma / Kapama Anahtarı */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Bağlantı Erişimini Aç
              </div>
              <div className="text-[11px] text-slate-400">
                Bağlantıya sahip herkes giriş yapmadan dosyayı görüntüleyebilir.
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleToggle(!enabled)}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Paylaşım Linki Inputu */}
          {enabled && token && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Genel Paylaşım Bağlantısı:
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 select-all"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1 shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            >
              Tamam
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
