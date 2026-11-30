'use client';

import { useState, useEffect } from 'react';
import { FolderSymlink, X, Folder, AlertCircle, Check } from 'lucide-react';

interface MoveModalProps {
  isOpen: boolean;
  itemType: 'folder' | 'file';
  itemId: string;
  itemName: string;
  currentParentId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface FolderOption {
  id: string;
  name: string;
  parentId: string | null;
}

export default function MoveModal({
  isOpen,
  itemType,
  itemId,
  itemName,
  currentParentId,
  onClose,
  onSuccess,
}: MoveModalProps) {
  const [folders, setFolders] = useState<FolderOption[]>([]);
  const [selectedParentId, setSelectedParentId] = useState<string | null>(currentParentId);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchAvailableFolders();
    }
  }, [isOpen]);

  const fetchAvailableFolders = async () => {
    setFetching(true);
    try {
      // Kök klasörden başlayarak tüm klasörleri al
      const res = await fetch('/api/folders');
      const data = await res.json();
      if (res.ok) {
        // Eğer klasör taşınıyorsa kendisini listeden çıkar
        let list: FolderOption[] = data.folders || [];
        if (itemType === 'folder') {
          list = list.filter((f) => f.id !== itemId);
        }
        setFolders(list);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetching(false);
    }
  };

  if (!isOpen) return null;

  const handleMove = async () => {
    setError(null);
    setLoading(true);

    try {
      const endpoint = itemType === 'folder' ? `/api/folders/${itemId}` : `/api/files/${itemId}`;
      const body = itemType === 'folder' ? { parentId: selectedParentId } : { folderId: selectedParentId };

      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Taşıma işlemi başarısız.');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-base">
            <FolderSymlink className="w-5 h-5 text-indigo-500" />
            <span>Taşı: {itemName}</span>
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

        <div className="mt-4 space-y-3">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Hedef Konumu Seçiniz:
          </label>

          {fetching ? (
            <div className="py-6 text-center text-xs text-slate-400">Klasörler yükleniyor...</div>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-xl p-2 bg-slate-50 dark:bg-slate-800/40">
              {/* Ana Klasör Seçeneği */}
              <button
                type="button"
                onClick={() => setSelectedParentId(null)}
                className={`w-full px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between transition ${
                  selectedParentId === null
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Folder className="w-4 h-4" />
                  <span>Ana Klasör (Kök Dizin)</span>
                </div>
                {selectedParentId === null && <Check className="w-4 h-4" />}
              </button>

              {/* Alt Klasörler */}
              {folders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedParentId(f.id)}
                  className={`w-full px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between transition ${
                    selectedParentId === f.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Folder className="w-4 h-4 text-blue-500" />
                    <span>{f.name}</span>
                  </div>
                  {selectedParentId === f.id && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              İptal
            </button>
            <button
              type="button"
              disabled={loading || selectedParentId === currentParentId}
              onClick={handleMove}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
            >
              {loading ? 'Taşınıyor...' : 'Buraya Taşı'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
