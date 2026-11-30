'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import EditProfileModal from '@/components/modals/EditProfileModal';
import DeleteAccountModal from '@/components/modals/DeleteAccountModal';
import NewFolderModal from '@/components/modals/NewFolderModal';
import UploadModal from '@/components/modals/UploadModal';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  Folder,
  FileText,
  Image as ImageIcon,
  CheckCircle,
} from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

export default function TrashPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [folders, setFolders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/user/profile');
      if (res.status === 401) {
        router.push('/giris');
        return;
      }
      const data = await res.json();
      if (res.ok) setUser(data.user);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTrash = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/trash');
      if (res.status === 401) {
        router.push('/giris');
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setFolders(data.folders || []);
        setFiles(data.files || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
    fetchTrash();
  }, []);

  const handleRestore = async (type: 'folder' | 'file', id: string) => {
    try {
      const res = await fetch('/api/trash/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id }),
      });
      const data = await res.json();
      if (res.ok) {
        fetchTrash();
        fetchUser();
      } else {
        alert(data.error || 'Geri yükleme başarısız.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePermanentDelete = async (type: 'folder' | 'file', id: string) => {
    if (!confirm('Bu öğeyi kalıcı olarak silmek istediğinize emin misiniz? Depodan ve veritabanından tamamen silinecektir.')) {
      return;
    }

    try {
      const res = await fetch(`/api/trash?type=${type}&id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        fetchTrash();
        fetchUser();
      } else {
        alert(data.error || 'Kalıcı silme başarısız.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleEmptyTrash = async () => {
    if (!confirm('Çöp kutusundaki tüm öğeleri kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
      return;
    }

    try {
      const res = await fetch('/api/trash', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        fetchTrash();
        fetchUser();
      } else {
        alert(data.error || 'Çöp boşaltılamadı.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const totalItems = folders.length + files.length;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar
        user={user}
        onNewFolder={() => setNewFolderOpen(true)}
        onUpload={() => setUploadOpen(true)}
        onEditProfile={() => setEditProfileOpen(true)}
        onDeleteAccount={() => setDeleteAccountOpen(true)}
      />

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
                <Trash2 className="w-6 h-6 text-rose-500" />
                <span>Çöp Kutusu</span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Silinen klasör ve dosyalar burada listelenir. Öğeleri özgün konumuna geri yükleyebilir veya kalıcı olarak silebilirsiniz.
              </p>
            </div>

            {totalItems > 0 && (
              <button
                type="button"
                onClick={handleEmptyTrash}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Çöpü Boşalt ({totalItems})</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-semibold text-slate-400">Çöp kutusu yükleniyor...</div>
            </div>
          ) : totalItems === 0 ? (
            <div className="py-20 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Çöp kutunuz tertemiz!
              </div>
              <p className="text-xs text-slate-400">Silinmiş hiçbir dosya veya klasör bulunmuyor.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Çöpteki Klasörler */}
              {folders.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Silinen Klasörler ({folders.length})
                  </h3>
                  <div className="space-y-2">
                    {folders.map((f) => (
                      <div
                        key={f.id}
                        className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shadow-sm"
                      >
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                            <Folder className="w-5 h-5" />
                          </div>
                          <div className="truncate">
                            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate block">
                              {f.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Silinme: {new Date(f.deletedAt).toLocaleString('tr-TR')}
                              {f.parent ? ` · Konum: ${f.parent.name}` : ' · Konum: Ana Klasör'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRestore('folder', f.id)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-blue-500" />
                            <span>Geri Yükle</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePermanentDelete('folder', f.id)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                            title="Kalıcı Olarak Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Çöpteki Dosyalar */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Silinen Dosyalar ({files.length})
                  </h3>
                  <div className="space-y-2">
                    {files.map((file) => {
                      const isPdf = file.mimeType === 'application/pdf';
                      return (
                        <div
                          key={file.id}
                          className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shadow-sm"
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                              {isPdf ? (
                                <FileText className="w-5 h-5 text-rose-500" />
                              ) : (
                                <ImageIcon className="w-5 h-5 text-blue-500" />
                              )}
                            </div>
                            <div className="truncate">
                              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate block">
                                {file.name}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {formatBytes(file.size)} · Silinme:{' '}
                                {new Date(file.deletedAt).toLocaleString('tr-TR')}
                                {file.folder ? ` · Konum: ${file.folder.name}` : ' · Konum: Ana Klasör'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRestore('file', file.id)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-blue-500" />
                              <span>Geri Yükle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePermanentDelete('file', file.id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                              title="Kalıcı Olarak Sil"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <NewFolderModal
        isOpen={newFolderOpen}
        parentId={null}
        onClose={() => setNewFolderOpen(false)}
        onSuccess={() => {}}
      />

      <UploadModal
        isOpen={uploadOpen}
        folderId={null}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => fetchUser()}
      />

      {editProfileOpen && user && (
        <EditProfileModal
          isOpen={editProfileOpen}
          currentName={user.name}
          onClose={() => setEditProfileOpen(false)}
          onSuccess={() => fetchUser()}
        />
      )}

      <DeleteAccountModal
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
      />
    </div>
  );
}
