'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import EditProfileModal from '@/components/modals/EditProfileModal';
import DeleteAccountModal from '@/components/modals/DeleteAccountModal';
import NewFolderModal from '@/components/modals/NewFolderModal';
import UploadModal from '@/components/modals/UploadModal';
import PreviewModal from '@/components/modals/PreviewModal';
import {
  Star,
  Folder,
  FileText,
  Image as ImageIcon,
  Eye,
  Download,
} from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

export default function StarredPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [folders, setFolders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<any>(null);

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

  const fetchStarred = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/starred');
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
    fetchStarred();
  }, []);

  const totalStarred = folders.length + files.length;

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
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Star className="w-6 h-6 text-amber-500 fill-current" />
              <span>Yıldızlı Dosya ve Klasörler</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Önemli bulduğunuz ve yıldız eklediğiniz tüm öğeler tek bir ekranda toplanır.
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-semibold text-slate-400">Yıldızlı öğeler yükleniyor...</div>
            </div>
          ) : totalStarred === 0 ? (
            <div className="py-20 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-500 flex items-center justify-center mx-auto">
                <Star className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Henüz yıldızlı öğe yok
              </div>
              <p className="text-xs text-slate-400">
                Hızlıca erişmek istediğiniz dosya ve klasörlerin yanındaki yıldız simgesine tıklayarak buraya ekleyebilirsiniz.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {folders.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Yıldızlı Klasörler ({folders.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {folders.map((f) => (
                      <div
                        key={f.id}
                        onClick={() => router.push(`/?folderId=${f.id}`)}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-400 shadow-sm transition flex items-center justify-between cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <Folder className="w-5 h-5 text-blue-500 fill-current shrink-0" />
                          <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                            {f.name}
                          </span>
                        </div>
                        <Star className="w-4 h-4 text-amber-500 fill-current shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {files.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Yıldızlı Dosyalar ({files.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {files.map((file) => {
                      const isPdf = file.mimeType === 'application/pdf';
                      return (
                        <div
                          key={file.id}
                          className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-400 shadow-sm transition flex flex-col justify-between"
                        >
                          <div
                            className="flex items-center gap-2.5 overflow-hidden cursor-pointer"
                            onClick={() => setPreviewFile(file)}
                          >
                            {isPdf ? (
                              <FileText className="w-5 h-5 text-rose-500 shrink-0" />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
                            )}
                            <div className="truncate flex-1">
                              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate block">
                                {file.name}
                              </span>
                              <span className="text-[10px] text-slate-400">{formatBytes(file.size)}</span>
                            </div>
                            <Star className="w-4 h-4 text-amber-500 fill-current shrink-0" />
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewFile(file)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Önizle"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={`/api/files/${file.id}/download`}
                              download={file.name}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="İndir"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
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

      {previewFile && (
        <PreviewModal
          isOpen={Boolean(previewFile)}
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  );
}
