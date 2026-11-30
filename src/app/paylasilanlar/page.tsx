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
  Users,
  Folder,
  FileText,
  Image as ImageIcon,
  Eye,
  Download,
  ShieldCheck,
  Edit3,
} from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

export default function SharedWithMePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [shares, setShares] = useState<any[]>([]);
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

  const fetchShares = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shares/shared-with-me');
      if (res.status === 401) {
        router.push('/giris');
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setShares(data.shares || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
    fetchShares();
  }, []);

  const filteredShares = shares.filter((s) => {
    const name = s.folder ? s.folder.name : s.file?.name;
    if (searchQuery && !name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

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
              <Users className="w-6 h-6 text-purple-500" />
              <span>Benimle Paylaşılanlar</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Diğer kullanıcıların sizinle paylaştığı klasörler ve dosyalar. İzin türünüze göre görüntüleyebilir veya düzenleyebilirsiniz.
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-semibold text-slate-400">Paylaşımlar yükleniyor...</div>
            </div>
          ) : filteredShares.length === 0 ? (
            <div className="py-20 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-purple-50 dark:bg-purple-950/50 text-purple-500 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Sizinle paylaşılan bir dosya veya klasör yok
              </div>
              <p className="text-xs text-slate-400">
                Diğer kullanıcılar sizin e-posta adresinizle bir klasör veya dosya paylaştığında burada görünecektir.
              </p>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3'
                  : 'space-y-2'
              }
            >
              {filteredShares.map((share) => {
                const isFolder = Boolean(share.folder);
                const item = share.folder || share.file;
                const isPdf = share.file?.mimeType === 'application/pdf';
                const isImage = share.file?.mimeType?.startsWith('image/');

                return (
                  <div
                    key={share.id}
                    onClick={() => {
                      if (isFolder) {
                        router.push(`/?folderId=${item.id}`);
                      } else {
                        setPreviewFile(item);
                      }
                    }}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-400 dark:hover:border-purple-500/50 shadow-sm transition flex flex-col justify-between cursor-pointer group"
                  >
                    <div>
                      {/* Üst Bilgi: İzin Rozeti ve Paylaşan */}
                      <div className="flex items-center justify-between mb-2.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            share.role === 'EDITOR'
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {share.role === 'EDITOR' ? (
                            <>
                              <Edit3 className="w-3 h-3" />
                              <span>Düzenleyici</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              <span>Görüntüleyici</span>
                            </>
                          )}
                        </span>

                        <span className="text-[10px] text-slate-400 truncate max-w-[100px]">
                          {share.owner?.name || share.owner?.email}
                        </span>
                      </div>

                      {/* İkon ve Başlık */}
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isFolder
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600'
                              : isPdf
                              ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600'
                              : 'bg-blue-100 dark:bg-blue-950/60 text-blue-600'
                          }`}
                        >
                          {isFolder ? (
                            <Folder className="w-5 h-5 fill-current" />
                          ) : isPdf ? (
                            <FileText className="w-5 h-5" />
                          ) : (
                            <ImageIcon className="w-5 h-5" />
                          )}
                        </div>

                        <div className="truncate flex-1">
                          <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-purple-600 transition truncate block">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {isFolder
                              ? 'Klasör'
                              : `${formatBytes(item.size)} · ${new Date(item.createdAt).toLocaleDateString('tr-TR')}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Alt Kısım: Aksiyonlar */}
                    {!isFolder && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewFile(item);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Önizle"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={`/api/files/${item.id}/download`}
                          download={item.name}
                          onClick={(e) => e.stopPropagation()}
                          className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="İndir"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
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
