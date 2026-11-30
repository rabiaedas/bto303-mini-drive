'use client';

import { useState, useEffect } from 'react';
import { Share2, X, UserPlus, Trash2, Shield, AlertCircle, CheckCircle } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  itemType: 'folder' | 'file';
  itemId: string;
  itemName: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ExistingShare {
  id: string;
  targetEmail: string;
  role: 'VIEWER' | 'EDITOR';
  targetUser?: { id: string; name: string; email: string };
}

export default function ShareModal({
  isOpen,
  itemType,
  itemId,
  itemName,
  onClose,
  onSuccess,
}: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'VIEWER' | 'EDITOR'>('VIEWER');
  const [shares, setShares] = useState<ExistingShare[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchShares();
    }
  }, [isOpen]);

  const fetchShares = async () => {
    setFetching(true);
    try {
      const param = itemType === 'folder' ? `folderId=${itemId}` : `fileId=${itemId}`;
      const res = await fetch(`/api/shares?${param}`);
      const data = await res.json();
      if (res.ok) {
        setShares(data.shares || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetching(false);
    }
  };

  if (!isOpen) return null;

  const handleAddShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const body = {
        [itemType === 'folder' ? 'folderId' : 'fileId']: itemId,
        targetEmail: email.trim(),
        role,
      };

      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Paylaşım yapılamadı.');
      }

      setSuccessMsg(data.message || 'Paylaşım eklendi.');
      setEmail('');
      fetchShares();
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (shareId: string, newRole: 'VIEWER' | 'EDITOR') => {
    setError(null);
    try {
      const res = await fetch(`/api/shares/${shareId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'İzin güncellenemedi.');
      fetchShares();
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRemoveShare = async (shareId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/shares/${shareId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Paylaşım kaldırılamadı.');
      fetchShares();
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-base">
            <Share2 className="w-5 h-5 text-blue-500" />
            <span>Paylaş: {itemName}</span>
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

        {successMsg && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Yeni Kişi Ekle Formu */}
        <form onSubmit={handleAddShare} className="mt-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              placeholder="Paylaşılacak e-posta (ör. b@demo.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'VIEWER' | 'EDITOR')}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="VIEWER">Görüntüleyici</option>
              <option value="EDITOR">Düzenleyici</option>
            </select>
            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Ekleniyor...' : 'Ekle'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            * Görüntüleyici sadece görür ve indirir. Düzenleyici ek olarak yükleme, ad değiştirme ve taşıma yapabilir.
          </p>
        </form>

        {/* Mevcut Paylaşılanlar Listesi */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
            Erişimi Olan Kullanıcılar ({shares.length})
          </div>

          {fetching ? (
            <div className="py-4 text-center text-xs text-slate-400">Yükleniyor...</div>
          ) : shares.length === 0 ? (
            <div className="py-4 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
              Bu öğe henüz kimseyle paylaşılmamış.
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-2">
              {shares.map((s) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between"
                >
                  <div className="overflow-hidden">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {s.targetUser ? s.targetUser.name : s.targetEmail}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{s.targetEmail}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* İzin Değiştirme */}
                    <select
                      value={s.role}
                      onChange={(e) => handleUpdateRole(s.id, e.target.value as 'VIEWER' | 'EDITOR')}
                      className="px-2 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      <option value="VIEWER">Görüntüleyici</option>
                      <option value="EDITOR">Düzenleyici</option>
                    </select>

                    {/* Paylaşımı Kaldırma */}
                    <button
                      type="button"
                      title="Erişimi Kaldır"
                      onClick={() => handleRemoveShare(s.id)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
