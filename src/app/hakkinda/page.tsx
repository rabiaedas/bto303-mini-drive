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
  Info,
  Server,
  ShieldCheck,
  CheckCircle2,
  HardDrive,
  FolderTree,
  FileCheck2,
  Trash2,
  Share2,
  Sparkles,
  UserCheck,
} from 'lucide-react';

export default function AboutPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    fetch('/api/user/profile')
      .then((res) => {
        if (res.status === 401) router.push('/giris');
        return res.json();
      })
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch(console.error);
  }, []);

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

        <main className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8 max-w-5xl mx-auto">
          {/* Başlık */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 text-xs font-bold">
              <Info className="w-3.5 h-3.5" />
              <span>BTÖ-303 Ara Uygulama 6 — Mini Drive</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Hakkında ve Mimari Kararlar
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Bu uygulama; Google Drive ve OneDrive temel mimarilerinden esinlenerek Vercel üzerinde kesintisiz çalışacak biçimde geliştirilmiş tam yığın (full-stack) bir bulut dosya ve klasör yönetim sistemidir.
            </p>
          </div>

          {/* ZORUNLU DEĞERLENDİRME KRİTERİ: Depolama Servisi Seçimi (2 Cümle) */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-purple-500/10 border-2 border-blue-500/30 dark:border-blue-500/20 shadow-xl space-y-3">
            <div className="flex items-center gap-2.5 text-blue-900 dark:text-blue-300 font-extrabold text-sm sm:text-base">
              <Server className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>Depolama Servisi Tercihi ve Gerekçesi</span>
            </div>
            <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-blue-200/60 dark:border-blue-900/60 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed font-medium">
              &quot;Depolama servisi olarak Supabase Storage tercih edilmiştir. Çünkü hem PostgreSQL veritabanı ile kusursuz bir mimari entegrasyon sunmakta hem de özel (private) depolama alanı ve süreli imzalı URL (signed URL) mekanizmalarıyla dosya güvenliğini en üst düzeyde sağlamaktadır.&quot;
            </div>
          </div>

          {/* Geliştirici ve Demo Bilgileri */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <UserCheck className="w-4 h-4 text-emerald-500" />
                <span>Öğrenci Bilgileri</span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Rabia Eda Sağırlı
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Öğrenci No: 24053035009
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-purple-500" />
                <span>Demo Değerlendirme Hesapları</span>
              </div>
              <div className="text-xs space-y-1 font-mono text-slate-700 dark:text-slate-300">
                <div>Hesap A: <span className="font-bold">a@demo.com</span> (Şifre: Demo1234)</div>
                <div>Hesap B: <span className="font-bold">b@demo.com</span> (Şifre: Demo1234)</div>
              </div>
            </div>
          </div>

          {/* Farklılaştırıcı Özellikler (10 Puan) */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-base">
              <Sparkles className="w-5 h-5" />
              <span>Farklılaştırıcı Özellikler ve Tasarım Kararları</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>1. Izgara / Liste Görünümü</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Kullanıcı tek tıkla dosyaları kart/thumbnail şeklinde veya ayrıntılı tablo halinde listeleyebilir.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>2. Anlık Arama ve Tür Filtreleme</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Üst arama çubuğu ve filtre rozetleri (Tümü, Klasörler, PDF, Görseller) ile anında dosya bulma.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>3. Yıldızlı / Favori Dosyalar</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Dosya ve klasörleri tek tıkla yıldızlayarak &quot;Yıldızlılar&quot; menüsünden anında erişebilme.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>4. Bağlantıyla Paylaşma (Genel Link)</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Token bazlı güvenli bağlantı oluşturarak oturum açmamış kullanıcılarla da dosya paylaşabilme.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>5. Klasör Renklendirme</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Google Drive benzeri 6 farklı renk seçeneği ile klasörleri görsel olarak etiketleme ve düzenleme.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>6. Karanlık / Aydınlık Mod</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Gözü yormayan modern koyu tema ve kalıcı localStorage tema hafızası.
                </p>
              </div>
            </div>
          </div>

          {/* 5 Modül ve Değerlendirme Özeti */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Modül ve Güvenlik Uyumluluğu</span>
            </h2>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex items-start gap-2.5">
                <HardDrive className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Modül 1 — Üyelik & Kota: </span>
                  <span className="text-slate-500">
                    Bcrypt şifreleme, JWT HTTP-only çerez oturumu, 20 MB kota denetimi ve hesap silmede depodan kalıcı temizleme.
                  </span>
                </div>
              </div>

              <div className="py-2.5 flex items-start gap-2.5">
                <FolderTree className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Modül 2 — Klasörler: </span>
                  <span className="text-slate-500">
                    İç içe sınırsız seviye, aynı ad çakışma koruması, döngüsel taşıma kontrolü, yol çubuğu (breadcrumbs).
                  </span>
                </div>
              </div>

              <div className="py-2.5 flex items-start gap-2.5">
                <FileCheck2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Modül 3 — Dosyalar & Güvenlik: </span>
                  <span className="text-slate-500">
                    Gerçek dosya içeriği (magic bytes: JPG, PNG, WEBP, PDF) doğrulaması, 3 MB boyut sınırı, dosya adı temizleme, modal önizleme ve indirme.
                  </span>
                </div>
              </div>

              <div className="py-2.5 flex items-start gap-2.5">
                <Trash2 className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Modül 4 — Çöp Kutusu: </span>
                  <span className="text-slate-500">
                    Silinen klasör ve dosyalar çöpte saklanır; geri yüklemede özgün klasör silinmişse Ana Klasöre döner. Kalıcı silmede kota anında geri kazanılır.
                  </span>
                </div>
              </div>

              <div className="py-2.5 flex items-start gap-2.5">
                <Share2 className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Modül 5 — Paylaşım: </span>
                  <span className="text-slate-500">
                    Görüntüleyici ve Düzenleyici rolleri, klasörden alt öğelere izin mirası, anlık erişim kaldırma ve yetkisiz URL engellemesi.
                  </span>
                </div>
              </div>
            </div>
          </div>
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
        onSuccess={() => {}}
      />

      {editProfileOpen && user && (
        <EditProfileModal
          isOpen={editProfileOpen}
          currentName={user.name}
          onClose={() => setEditProfileOpen(false)}
          onSuccess={() => {}}
        />
      )}

      <DeleteAccountModal
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
      />
    </div>
  );
}
