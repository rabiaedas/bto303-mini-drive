# BTÖ-303 · Ara Uygulama 6 — Mini Drive

Google Drive ve OneDrive mimarisinden esinlenerek geliştirilmiş; güvenli dosya ve klasör yönetimi, akıllı yetkilendirme, kota denetimi ve anlık paylaşım özelliklerine sahip modern bir bulut depolama ortamıdır. **Next.js (App Router, TypeScript, Tailwind CSS)**, **Prisma ORM** ve **Supabase Storage** altyapısıyla geliştirilmiş olup Vercel üzerinde kesintisiz çalışacak şekilde mimarilendirilmiştir.

---

## 🚀 Canlı Demo Hesapları

Giriş sayfasında (`/giris`) giriş yapmadan görülebilecek şekilde hazır bulunan, değerlendirme için tek tıkla şifresiz oturum açılabilen demo hesaplar:

| Hesap | E-posta | Şifre | Rol & Açıklama |
| :--- | :--- | :--- | :--- |
| **Hesap A (Sahip)** | `a@demo.com` | `Demo1234` | İç içe 3 seviye klasör, dosyalar, çöpte örnek dosya ve B ile paylaşılan klasör |
| **Hesap B (Ortak)** | `b@demo.com` | `Demo1234` | Kişisel belgeleri bulunan ve A'nın paylaştığı projeyi düzenleyebilen üye |

---

## 🛠️ Modül Bazlı Özellikler (100 Puan Karşılama)

### 1. Modül 1 — Üyelik ve Depolama Alanı (14 Puan)
- **Kayıt ve Giriş:** Ad soyad, e-posta ve şifreyle kayıt; giriş ve çıkış. Aynı e-postayla ikinci kayıt sunucuda engellenir (HTTP 400), şifreler `bcrypt` ile hash'lenir, oturumlar HTTP-only güvenli JWT çerezleriyle korunur.
- **Profil ve Kota:** Üye kendi profilini ve kullandığı alanı dinamik olarak görür (ör. `4,2 MB / 20,0 MB` ve `%21`). Toplam kota 20 MB olarak sınırlandırılmıştır.
- **Kota Denetimi:** Kota doluysa yeni yükleme sunucuda ve istemcide net bir hata mesajıyla reddedilir (`Depolama kotası (20 MB) aşıldı`).
- **Profil Düzenleme:** Üye ad soyadını güncelleyebilir.
- **Hesap Silme:** Üye hesabını kalıcı olarak silebilir; ilişkili tüm klasör ve dosyalar hem veritabanından hem de bulut depolamadan kalıcı olarak temizlenir.
- **Yetki:** Üye yalnızca kendi profilini görür ve düzenler.

### 2. Modül 2 — Klasörler (14 Puan)
- **Oluşturma:** Ana klasörde ya da başka bir klasörün içinde yeni klasör açma (iç içe sınırsız seviye, demo veride 3 seviye hazır). Aynı klasörde aynı adlı ikinci klasör açılması sunucuda engellenir.
- **Listeleme ve Gezinme:** Klasörün içeriği (alt klasörler ve dosyalar) listelenir; yol çubuğu (Breadcrumbs: `Ana Klasör > Ders Notları > Ara Sınav Hazırlık > Örnek Çözümler`) ile üst klasörlere anında dönülür.
- **Yeniden Adlandırma ve Taşıma:** Klasör adı değiştirilebilir, başka klasöre taşınabilir. Klasörün kendi içine ya da kendi alt klasörüne taşınması (döngüsel taşıma) sunucu tarafında engellenir.
- **Silme:** Klasör silindiğinde alt klasörleri ve dosyaları da onunla birlikte çöp kutusuna gider (kademeli soft delete).
- **Yetki:** Klasörü yalnızca sahibi silebilir; düzenleme izni verilmiş kullanıcı (`EDITOR`) ad değiştirebilir ve taşıyabilir.

### 3. Modül 3 — Dosyalar ve Güvenli İşleme (14 Puan)
- **Yükleme:** Seçili klasöre dosya seçerek ya da modern sürükle-bırak (drag & drop) alanı ile yükleme, görsel ilerleme çubuğu.
- **Sınırlar ve Hata Mesajları:** Kabul edilen türler yalnızca `jpg`, `png`, `webp` ve `pdf`; dosya başına en fazla 3 MB; kullanıcı başına toplam 20 MB kota.
- **Güvenli Dosya İşleme:** Dosya türü uzantıya göre değil, ikili içerik imzasına (**Magic Bytes**) göre doğrulanır (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `52 49 46 46` WEBP, `%PDF` PDF). Adı `.jpg` yapılmış sahte `.exe` veya scriptler sunucuda anında reddedilir. Dosya adındaki yol karakterleri (`../`, `..\`) ve tehlikeli karakterler temizlenir. Aynı klasörde aynı adlı dosya varsa güvenli benzersiz isim (`dosya (1).png`) atanır.
- **Listeleme ve Önizleme:** Ad, tür, boyut ve yükleme tarihi görünür; görseller listede küçük resim (thumbnail) olarak, görsel ve PDF'ler sayfa içinde tam ekran modal ile önizlenir.
- **İndirme:** Dosya özgün adıyla (`Content-Disposition: attachment; filename="..."`) güvenli yetki kontrolünden geçerek indirilir.
- **Yetki:** Dosyaya yalnızca sahibi ve yetkili kullanıcılar erişebilir. Başkasının klasörüne yükleme izni olmadan dosya eklenemez.

### 4. Modül 4 — Çöp Kutusu (14 Puan)
- **Çöpe Taşıma:** Silinen dosya ya da klasör `isTrash: true` olarak işaretlenir ve normal listelerde görünmez.
- **Çöp Listesi:** Silinen öğeler silinme tarihi ve özgün klasör bilgisiyle `/cop-kutusu` sayfasında listelenir.
- **Geri Yükleme:** Öğe özgün klasörüne döner; özgün klasör silinmişse güvenle Ana Klasöre aktarılır.
- **Kalıcı Silme & Kota Kurtarma:** Çöpten tekil silme ya da &quot;Çöpü Boşalt&quot; yapıldığında öğeler depodan ve veritabanından tamamen silinir; kullanılan alan (kota) anında güncellenerek geri kazanılır.
- **Yetki:** Çöp kutusu yalnızca kullanıcının kendi öğelerini gösterir.

### 5. Modül 5 — Paylaşım (14 Puan)
- **Paylaşma:** Sahibi bir klasörü ya da dosyayı başka bir kullanıcıyla e-posta ile paylaşır ve izin türünü seçer: `Görüntüleyici (VIEWER)` ya da `Düzenleyici (EDITOR)`. Klasör paylaşılınca içindeki tüm alt klasör ve dosyalara otomatik miras kalır.
- **Benimle Paylaşılanlar:** Kullanıcı kendisiyle paylaşılan öğeleri `/paylasilanlar` ekranında ayrı bir ekranda görür ve tıklandığında içeriğini açar.
- **İzin Değiştirme:** Sahibi bir paylaşımın izin türünü günceller.
- **Paylaşımı Kaldırma:** Sahibi paylaşımı kaldırdığında diğer kullanıcı erişimi anında kaybeder.
- **Yetki Kuralları:** Görüntüleyici yalnızca görür ve indirir. Düzenleyici ek olarak yükleme, yeniden adlandırma ve taşıma yapabilir; silme ve paylaşım yönetimi yalnızca sahibine aittir. Yetkisi olmayan kullanıcı doğrudan adres açsa dahi 403 Forbidden alır.

---

## 🌟 Farklılaştırıcı Özellikler (10 Puan)

1. **Izgara (Grid) / Liste (List) Görünümü:** Tek tıkla dosyaları zengin kartlar veya detaylı satırlar halinde görüntüleyebilme.
2. **Anlık Arama ve Tür Filtreleme:** Arama çubuğu ile ada göre canlı filtreleme; &quot;Tümü, Klasörler, PDF Belgeleri, Görseller&quot; hap filtreleri.
3. **Yıldızlı / Favori Dosyalar (`/yildizlilar`):** Önemli dosya ve klasörleri tek tıkla yıldızlayarak ayrı bir ekrandan hızlıca erişebilme.
4. **Bağlantıyla Paylaşma (Genel Link):** Token bazlı herkese açık bağlantı oluşturma; bağlantıya sahip herkes oturum açmadan dosyayı önizleyebilir veya indirebilir. Sahibi istediği an bağlantıyı kapatabilir.
5. **Klasör Renklendirme:** Google Drive tarzı 6 farklı renk seçeneğiyle klasörleri görsel olarak etiketleyebilme.
6. **Karanlık / Aydınlık Mod:** Gözü yormayan modern koyu tema ve kalıcı `localStorage` tema tercihi.
7. **Hakkında Sayfası (`/hakkinda`):** Giriş sonrası menüden erişilebilen, depolama servisi seçimini 2 net cümleyle açıklayan ve sınav kriterlerini listeleyen sayfa.

---

## 🔒 Güvenlik ve Depolama Mimarisi (10 Puan)

- **Seçilen Depolama Servisi:**
  > *&quot;Depolama servisi olarak Supabase Storage tercih edilmiştir. Çünkü hem PostgreSQL veritabanı ile kusursuz bir mimari entegrasyon sunmakta hem de özel (private) depolama alanı ve süreli imzalı URL (signed URL) mekanizmalarıyla dosya güvenliğini en üst düzeyde sağlamaktadır.&quot;*
- **Yetki Sunucuda Denetlenir:** Depolama alanı doğrudan herkese açık değildir; tüm dosya ve önizleme istekleri sunucu tarafındaki yetki kontrolünden (`src/lib/permissions.ts`) geçirilerek veya yetkilendirilmiş süreli URL ile sunulur.
- **Gizli Anahtarlar:** Tüm veritabanı ve depolama anahtarları ortam değişkenlerinde (`.env.local` / Vercel Environment Variables) saklanır, kod içine yazılmaz.

---

## 🧪 Uçtan Uca Testler

Tüm 5 modül ve güvenlik kuralları otomatik test paketiyle (`node test-e2e.js`) doğrulanmıştır:

```bash
# Testleri çalıştırmak için
node test-e2e.js
```
Sonuç: **34/34 Test Başarılı (%100 Başarı Oranı)**.

---

## 🚀 Yerel Kurulum ve Çalıştırma

```bash
# 1. Bağımlılıkları yükleyin
npm install

# 2. SQLite veritabanını hazırlayın ve tohumlayın
npm run db:sqlite:generate
npm run db:sqlite:push
node prisma/seed.js

# 3. Geliştirme sunucusunu başlatın
npm run dev
```

Tarayıcınızda `http://localhost:3000` adresine gidin. Giriş sayfasındaki demo hesap butonlarıyla tek tıkla oturum açabilirsiniz.

---

## ☁️ Vercel Dağıtımı

1. Projeyi GitHub reponuza push edin:
   ```bash
   git add .
   git commit -m "feat: complete Mini Drive with all 5 modules and security rules"
   git push origin main
   ```
2. Vercel panonuzda yeni proje oluşturun ve reponuzu bağlayın.
3. Vercel Environment Variables bölümüne aşağıdaki değişkenleri ekleyin:
   - `DATABASE_URL`: Supabase veya Neon PostgreSQL bağlantı adresiniz
   - `JWT_SECRET`: Güçlü rastgele gizli anahtar
   - `SUPABASE_URL`: Supabase proje adresiniz
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase Service Role anahtarınız
   - `SUPABASE_STORAGE_BUCKET`: `mini-drive`
4. Dağıtımı tamamlayın. Vercel adresinizi gizli sekmede açarak demo hesaplarla hemen test edebilirsiniz.
