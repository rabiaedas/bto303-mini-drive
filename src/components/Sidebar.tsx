'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  HardDrive,
  FolderPlus,
  UploadCloud,
  Folder,
  Users,
  Star,
  Trash2,
  Info,
  LogOut,
  User,
  PieChart,
  Plus,
  ChevronDown,
  Edit2,
  AlertTriangle,
} from 'lucide-react';
import { formatBytes } from '@/lib/file-validator';

interface SidebarProps {
  user: {
    id: string;
    name: string;
    email: string;
    usedStorage: number;
    storageQuota: number;
  } | null;
  onNewFolder: () => void;
  onUpload: () => void;
  onEditProfile: () => void;
  onDeleteAccount: () => void;
}

export default function Sidebar({
  user,
  onNewFolder,
  onUpload,
  onEditProfile,
  onDeleteAccount,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const used = user?.usedStorage || 0;
  const quota = user?.storageQuota || 20 * 1024 * 1024;
  const percent = Math.min(100, Math.round((used / quota) * 100));

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/giris');
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const navItems = [
    { name: 'Dosyalarım', href: '/', icon: Folder },
    { name: 'Benimle Paylaşılanlar', href: '/paylasilanlar', icon: Users },
    { name: 'Yıldızlılar', href: '/yildizlilar', icon: Star },
    { name: 'Çöp Kutusu', href: '/cop-kutusu', icon: Trash2 },
    { name: 'Hakkında', href: '/hakkinda', icon: Info },
  ];

  return (
    <aside className="w-64 h-screen flex flex-col justify-between p-4 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0">
      <div className="space-y-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">Mini Drive</span>
            <span className="block text-[10px] font-semibold text-blue-600 dark:text-blue-400 -mt-1 tracking-wider uppercase">
              Bulut Depolama
            </span>
          </div>
        </Link>

        {/* "+ Yeni" Açılır Butonu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Yeni Oluştur</span>
            </div>
            <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {dropdownOpen && (
            <div className="absolute left-0 right-0 mt-2 p-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-30 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  onNewFolder();
                }}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 transition"
              >
                <FolderPlus className="w-4 h-4 text-blue-500" />
                <span>Yeni Klasör</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  onUpload();
                }}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 transition"
              >
                <UploadCloud className="w-4 h-4 text-emerald-500" />
                <span>Dosya Yükle</span>
              </button>
            </div>
          )}
        </div>

        {/* Menü Linkleri */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Alt Bölüm: Kota Göstergesi ve Kullanıcı Profili */}
      <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        {/* Depolama Alanı İlerleme Çubuğu (Modül 1) */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            <span className="flex items-center gap-1.5">
              <PieChart className="w-3.5 h-3.5 text-blue-500" />
              <span>Depolama</span>
            </span>
            <span>%{percent}</span>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                percent >= 90
                  ? 'bg-rose-500'
                  : percent >= 75
                  ? 'bg-amber-500'
                  : 'bg-blue-600'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex justify-between">
            <span>{formatBytes(used)}</span>
            <span>/ {formatBytes(quota)}</span>
          </div>
        </div>

        {/* Kullanıcı Profili Kartı */}
        {user && (
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="truncate">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Profili Düzenle"
                  onClick={onEditProfile}
                  className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Hesabı Sil"
                  onClick={onDeleteAccount}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Çıkış Yap"
                  onClick={handleLogout}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
