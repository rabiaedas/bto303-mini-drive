'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import NewFolderModal from '@/components/modals/NewFolderModal';
import UploadModal from '@/components/modals/UploadModal';
import RenameModal from '@/components/modals/RenameModal';
import MoveModal from '@/components/modals/MoveModal';
import ShareModal from '@/components/modals/ShareModal';
import PublicLinkModal from '@/components/modals/PublicLinkModal';
import PreviewModal from '@/components/modals/PreviewModal';
import EditProfileModal from '@/components/modals/EditProfileModal';
import DeleteAccountModal from '@/components/modals/DeleteAccountModal';
import {
  Folder,
  FileText,
  Image as ImageIcon,
  MoreVertical,
  Download,
  Eye,
  Trash2,
  Edit2,
  FolderSymlink,
  Share2,
  Globe,
  Star,
  ChevronRight,
  FolderPlus,
  UploadCloud,
  Clock,
  HardDrive,
  ShieldAlert,
} from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

function DriveContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const folderId = searchParams.get('folderId');

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [folders, setFolders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<any[]>([{ id: null, name: 'Ana Klasör' }]);
  const [permission, setPermission] = useState<'OWNER' | 'EDITOR' | 'VIEWER'>('OWNER');
  const [currentFolder, setCurrentFolder] = useState<any>(null);

  // Filtreleme ve Arama
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'folders' | 'pdf' | 'images'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modallar
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  // Seçili işlem öğesi
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{ type: 'folder' | 'file'; id: string; name: string } | null>(null);
  const [moveTarget, setMoveTarget] = useState<{ type: 'folder' | 'file'; id: string; name: string; parentId: string | null } | null>(null);
  const [shareTarget, setShareTarget] = useState<{ type: 'folder' | 'file'; id: string; name: string } | null>(null);
  const [publicLinkTarget, setPublicLinkTarget] = useState<{ fileId: string; name: string; isPublicShared: boolean; token: string | null } | null>(null);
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

  const fetchFolderContent = async () => {
    setLoading(true);
    try {
      const param = folderId ? `?folderId=${folderId}` : '';
      const res = await fetch(`/api/folders${param}`);
      if (res.status === 401) {
        router.push('/giris');
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setFolders(data.folders || []);
        setFiles(data.files || []);
        setBreadcrumbs(data.breadcrumbs || [{ id: null, name: 'Ana Klasör' }]);
        setPermission(data.permission || 'OWNER');
        setCurrentFolder(data.currentFolder || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
    fetchFolderContent();
  }, [folderId]);

  // Yıldız Aç/Kapa
  const toggleStar = async (type: 'folder' | 'file', id: string) => {
    try {
      const body = type === 'folder' ? { folderId: id } : { fileId: id };
      const res = await fetch('/api/starred', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        if (type === 'folder') {
          setFolders((prev) =>
            prev.map((f) => (f.id === id ? { ...f, isStarred: !f.isStarred } : f))
          );
        } else {
          setFiles((prev) =>
            prev.map((f) => (f.id === id ? { ...f, isStarred: !f.isStarred } : f))
          );
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Çöpe Taşıma
  const handleDeleteItem = async (type: 'folder' | 'file', id: string) => {
    if (!confirm('Bu öğeyi çöp kutusuna taşımak istediğinize emin misiniz?')) return;
    try {
      const endpoint = type === 'folder' ? `/api/folders/${id}` : `/api/files/${id}`;
      const res = await fetch(endpoint, { method: 'DELETE' });
      if (res.ok) {
        fetchFolderContent();
        fetchUser();
      } else {
        const data = await res.json();
        alert(data.error || 'Silme işlemi başarısız.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Arama ve Filtreleme
  const filteredFolders = folders.filter((f) => {
    if (filterType === 'pdf' || filterType === 'images') return false;
    if (searchQuery && !f.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredFiles = files.filter((f) => {
    if (filterType === 'folders') return false;
    if (filterType === 'pdf' && f.mimeType !== 'application/pdf') return false;
    if (filterType === 'images' && !f.mimeType.startsWith('image/')) return false;
    if (searchQuery && !f.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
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

        {/* Ana İçerik Alanı */}
        <main
          onClick={() => setActiveMenuId(null)}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6"
        >
          {/* Yol Çubuğu (Breadcrumbs) & İşlem Butonları */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <nav className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <div key={crumb.id || 'root'} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (crumb.id) {
                          router.push(`/?folderId=${crumb.id}`);
                        } else {
                          router.push('/');
                        }
                      }}
                      className={`font-semibold hover:underline transition ${
                        isLast
                          ? 'text-slate-900 dark:text-white font-bold'
                          : 'text-slate-500 dark:text-slate-400 hover:text-blue-600'
                      }`}
                    >
                      {crumb.name}
                    </button>
                    {!isLast && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                  </div>
                );
              })}
            </nav>

            {/* İzin Rozeti ve Hızlı Butonlar */}
            <div className="flex items-center gap-2">
              {permission !== 'OWNER' && (
                <div className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{permission === 'EDITOR' ? 'Düzenleme İzni' : 'Yalnızca Görüntüleme'}</span>
                </div>
              )}

              {permission !== 'VIEWER' && (
                <>
                  <button
                    type="button"
                    onClick={() => setNewFolderOpen(true)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-1.5 shadow-sm"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-blue-500" />
                    <span>Yeni Klasör</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition flex items-center gap-1.5 shadow-sm"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Dosya Yükle</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Filtre Rozetleri (Farklılaştırıcı Özellik) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'folders', label: 'Klasörler' },
              { id: 'pdf', label: 'PDF Belgeleri' },
              { id: 'images', label: 'Görseller' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id as any)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition ${
                  filterType === f.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Yükleniyor Göstergesi */}
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-semibold text-slate-400">İçerik yükleniyor...</div>
            </div>
          ) : (
            <>
              {/* BÖLÜM 1: KLASÖRLER */}
              {filteredFolders.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Klasörler ({filteredFolders.length})
                  </h2>

                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3'
                        : 'space-y-2'
                    }
                  >
                    {filteredFolders.map((f) => (
                      <div
                        key={f.id}
                        onDoubleClick={() => router.push(`/?folderId=${f.id}`)}
                        className={`group relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500/50 hover:shadow-md transition cursor-pointer select-none ${
                          viewMode === 'grid' ? 'p-3.5 flex flex-col justify-between' : 'p-3 flex items-center justify-between'
                        }`}
                      >
                        <div
                          className="flex items-center gap-3 overflow-hidden flex-1"
                          onClick={() => router.push(`/?folderId=${f.id}`)}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              f.color === 'emerald'
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600'
                                : f.color === 'purple'
                                ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-600'
                                : f.color === 'amber'
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600'
                                : f.color === 'rose'
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600'
                                : 'bg-blue-100 dark:bg-blue-950/60 text-blue-600'
                            }`}
                          >
                            <Folder className="w-5 h-5 fill-current" />
                          </div>
                          <div className="truncate">
                            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 transition truncate block">
                              {f.name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(f.updatedAt).toLocaleDateString('tr-TR')}
                            </span>
                          </div>
                        </div>

                        {/* Eylemler ve Menü */}
                        <div className="flex items-center gap-1 shrink-0 mt-2 sm:mt-0">
                          <button
                            type="button"
                            title="Yıldızla"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleStar('folder', f.id);
                            }}
                            className={`p-1.5 rounded-lg transition ${
                              f.isStarred ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${f.isStarred ? 'fill-current' : ''}`} />
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(activeMenuId === f.id ? null : f.id);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {activeMenuId === f.id && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-8 w-44 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-20 p-1 space-y-0.5 text-xs font-semibold"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    router.push(`/?folderId=${f.id}`);
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                >
                                  <Eye className="w-3.5 h-3.5 text-blue-500" />
                                  <span>Klasörü Aç</span>
                                </button>

                                {permission !== 'VIEWER' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setRenameTarget({ type: 'folder', id: f.id, name: f.name });
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-indigo-500" />
                                      <span>Adını Değiştir</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setMoveTarget({ type: 'folder', id: f.id, name: f.name, parentId: f.parentId });
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                    >
                                      <FolderSymlink className="w-3.5 h-3.5 text-purple-500" />
                                      <span>Taşı</span>
                                    </button>
                                  </>
                                )}

                                {permission === 'OWNER' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setShareTarget({ type: 'folder', id: f.id, name: f.name });
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                    >
                                      <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                                      <span>Paylaş</span>
                                    </button>

                                    <div className="h-px bg-slate-100 dark:bg-slate-700 my-1" />

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        handleDeleteItem('folder', f.id);
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Çöpe Taşı</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* BÖLÜM 2: DOSYALAR */}
              <section className="space-y-3">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Dosyalar ({filteredFiles.length})
                </h2>

                {filteredFiles.length === 0 && filteredFolders.length === 0 ? (
                  <div className="py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-500 flex items-center justify-center mx-auto">
                      <HardDrive className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      Bu klasörde henüz dosya veya alt klasör yok
                    </div>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Yukarıdaki &quot;Dosya Yükle&quot; butonunu kullanarak JPG, PNG, WEBP veya PDF dosyalarınızı yükleyebilirsiniz.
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
                    {filteredFiles.map((file) => {
                      const isPdf = file.mimeType === 'application/pdf';
                      const isImage = file.mimeType.startsWith('image/');
                      return (
                        <div
                          key={file.id}
                          className={`group relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500/50 hover:shadow-md transition flex flex-col justify-between overflow-hidden select-none ${
                            viewMode === 'grid' ? 'p-3' : 'p-3 flex-row items-center'
                          }`}
                        >
                          {/* Küçük Resim (Thumbnail) veya PDF Önizleme Kartı */}
                          {viewMode === 'grid' && (
                            <div
                              onClick={() => setPreviewFile(file)}
                              className="w-full h-32 rounded-xl bg-slate-100 dark:bg-slate-800 mb-2.5 flex items-center justify-center overflow-hidden cursor-pointer relative"
                            >
                              {isImage ? (
                                <img
                                  src={`/api/files/${file.id}/preview`}
                                  alt={file.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="flex flex-col items-center gap-1.5 text-rose-500">
                                  <FileText className="w-10 h-10" />
                                  <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-100 dark:bg-rose-950 px-2 py-0.5 rounded">
                                    PDF
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          <div
                            className="flex items-center gap-2.5 overflow-hidden flex-1 cursor-pointer"
                            onClick={() => setPreviewFile(file)}
                          >
                            {viewMode === 'list' && (
                              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                {isImage ? (
                                  <ImageIcon className="w-4 h-4 text-blue-500" />
                                ) : (
                                  <FileText className="w-4 h-4 text-rose-500" />
                                )}
                              </div>
                            )}

                            <div className="truncate flex-1">
                              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 transition truncate block">
                                {file.name}
                              </span>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                                <span>{formatBytes(file.size)}</span>
                                <span>•</span>
                                <span>{new Date(file.createdAt).toLocaleDateString('tr-TR')}</span>
                              </div>
                            </div>
                          </div>

                          {/* Dosya Eylemleri */}
                          <div className="flex items-center gap-1 shrink-0 mt-2 sm:mt-0 justify-between">
                            <div className="flex items-center gap-0.5">
                              {/* Önizle Butonu */}
                              <button
                                type="button"
                                title="Önizle"
                                onClick={() => setPreviewFile(file)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* İndir Butonu */}
                              <a
                                href={`/api/files/${file.id}/download`}
                                download={file.name}
                                title="İndir"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>

                              {/* Yıldızla */}
                              <button
                                type="button"
                                title="Yıldızla"
                                onClick={() => toggleStar('file', file.id)}
                                className={`p-1.5 rounded-lg transition ${
                                  file.isStarred ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${file.isStarred ? 'fill-current' : ''}`} />
                              </button>
                            </div>

                            {/* Üç Nokta Menüsü */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(activeMenuId === file.id ? null : file.id);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {activeMenuId === file.id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-0 bottom-8 w-44 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-20 p-1 space-y-0.5 text-xs font-semibold"
                                >
                                  {permission !== 'VIEWER' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          setRenameTarget({ type: 'file', id: file.id, name: file.name });
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                      >
                                        <Edit2 className="w-3.5 h-3.5 text-indigo-500" />
                                        <span>Adını Değiştir</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          setMoveTarget({ type: 'file', id: file.id, name: file.name, parentId: file.folderId });
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                      >
                                        <FolderSymlink className="w-3.5 h-3.5 text-purple-500" />
                                        <span>Taşı</span>
                                      </button>
                                    </>
                                  )}

                                  {permission === 'OWNER' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          setShareTarget({ type: 'file', id: file.id, name: file.name });
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                      >
                                        <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                                        <span>Kişilerle Paylaş</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          setPublicLinkTarget({
                                            fileId: file.id,
                                            name: file.name,
                                            isPublicShared: file.isPublicShared,
                                            token: file.publicShareToken,
                                          });
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                                      >
                                        <Globe className="w-3.5 h-3.5 text-blue-500" />
                                        <span>Genel Bağlantı</span>
                                      </button>

                                      <div className="h-px bg-slate-100 dark:bg-slate-700 my-1" />

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          handleDeleteItem('file', file.id);
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Çöpe Taşı</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* MODALLAR */}
      <NewFolderModal
        isOpen={newFolderOpen}
        parentId={folderId}
        onClose={() => setNewFolderOpen(false)}
        onSuccess={() => fetchFolderContent()}
      />

      <UploadModal
        isOpen={uploadOpen}
        folderId={folderId}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => {
          fetchFolderContent();
          fetchUser();
        }}
      />

      {renameTarget && (
        <RenameModal
          isOpen={Boolean(renameTarget)}
          itemType={renameTarget.type}
          itemId={renameTarget.id}
          currentName={renameTarget.name}
          onClose={() => setRenameTarget(null)}
          onSuccess={() => fetchFolderContent()}
        />
      )}

      {moveTarget && (
        <MoveModal
          isOpen={Boolean(moveTarget)}
          itemType={moveTarget.type}
          itemId={moveTarget.id}
          itemName={moveTarget.name}
          currentParentId={moveTarget.parentId}
          onClose={() => setMoveTarget(null)}
          onSuccess={() => fetchFolderContent()}
        />
      )}

      {shareTarget && (
        <ShareModal
          isOpen={Boolean(shareTarget)}
          itemType={shareTarget.type}
          itemId={shareTarget.id}
          itemName={shareTarget.name}
          onClose={() => setShareTarget(null)}
          onSuccess={() => fetchFolderContent()}
        />
      )}

      {publicLinkTarget && (
        <PublicLinkModal
          isOpen={Boolean(publicLinkTarget)}
          fileId={publicLinkTarget.fileId}
          fileName={publicLinkTarget.name}
          isPublicShared={publicLinkTarget.isPublicShared}
          publicShareToken={publicLinkTarget.token}
          onClose={() => setPublicLinkTarget(null)}
          onSuccess={() => fetchFolderContent()}
        />
      )}

      {previewFile && (
        <PreviewModal
          isOpen={Boolean(previewFile)}
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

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

export default function DrivePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Yükleniyor...</div>}>
      <DriveContent />
    </Suspense>
  );
}
