'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HardDrive, Lock, Mail, User, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = isRegister ? { name, email, password } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'İşlem başarısız oldu.');
      }

      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: 'Demo1234' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Demo girişi başarısız.');
      }
      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-slate-100 via-sky-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Sol Taraf: Tanıtım ve Demo Hesaplar Kartı */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 text-sm font-semibold border border-blue-200 dark:border-blue-800">
              <HardDrive className="w-4 h-4" />
              <span>BTÖ-303 · Ara Uygulama 6</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Mini Drive <span className="text-blue-600 dark:text-blue-400">Bulut Depolama</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
              Google Drive ve OneDrive mimarisinden esinlenmiş; güvenli dosya ve klasör yönetimi, akıllı yetkilendirme ve anlık paylaşım platformu.
            </p>
          </div>

          {/* Sınav ve Değerlendirme İçin Zorunlu Demo Hesaplar Paneli */}
          <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-blue-200 dark:border-blue-800/80 shadow-xl shadow-blue-500/5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3 text-slate-900 dark:text-white font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Değerlendirme Demo Hesapları (Her Zaman Aktif)</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Aşağıdaki butonlara tıklayarak şifre yazmadan tek dokunuşla hızlı demo oturumu açabilirsiniz:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Demo Hesap A */}
              <div className="p-3.5 rounded-xl border border-blue-100 dark:border-slate-800 bg-blue-50/50 dark:bg-slate-800/50 flex flex-col justify-between space-y-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-blue-900 dark:text-blue-300">Hesap A (Sahip)</span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      Örnek Verili
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 font-mono">
                    a@demo.com
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-400">
                    Şifre: <span className="font-mono font-semibold">Demo1234</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemoLogin('a@demo.com')}
                  className="w-full mt-2 py-1.5 px-3 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-95 text-white transition flex items-center justify-center gap-1 shadow-sm"
                >
                  <span>A Hesabıyla Gir</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Demo Hesap B */}
              <div className="p-3.5 rounded-xl border border-purple-100 dark:border-slate-800 bg-purple-50/50 dark:bg-slate-800/50 flex flex-col justify-between space-y-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-purple-900 dark:text-purple-300">Hesap B (Paylaşılan)</span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                      Ortak Üye
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 font-mono">
                    b@demo.com
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-400">
                    Şifre: <span className="font-mono font-semibold">Demo1234</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemoLogin('b@demo.com')}
                  className="w-full mt-2 py-1.5 px-3 text-xs font-semibold rounded-lg bg-purple-600 hover:bg-purple-700 active:scale-95 text-white transition flex items-center justify-center gap-1 shadow-sm"
                >
                  <span>B Hesabıyla Gir</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>A hesabında iç içe 3 seviye klasör, dosyalar ve B ile paylaşılan klasör mevcuttur.</span>
            </div>
          </div>
        </div>

        {/* Sağ Taraf: Giriş ve Kayıt Formu */}
        <div className="lg:col-span-6">
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl shadow-slate-900/10">
            {/* Tab Seçici */}
            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setError(null);
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  !isRegister
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setError(null);
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  isRegister
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Yeni Kayıt
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Ad Soyad
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Ör. Zeynep Kaya"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  E-posta Adresi
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="ornek@alanadi.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Şifre
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">En az 6 karakter olmalıdır.</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 text-sm font-bold rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white shadow-lg shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <span>İşlem yapılıyor...</span>
                ) : (
                  <>
                    <span>{isRegister ? 'Üye Ol ve Başla' : 'Giriş Yap'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Kullanıcı başına 20 MB kota · Dosya başına en fazla 3 MB · JPG, PNG, WEBP, PDF
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
