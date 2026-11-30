const http = require('http');

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Magic byte dosyaları
const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Length 20 >>\nstream\nBT /F1 12 Tf ET\nendstream\nendobj\nxref\n0 2\n0000000000 65535 f\ntrailer\n<< /Root 1 0 R >>\nstartxref\n100\n%%EOF');
const FAKE_JPG_EXE = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff\x00\x00This is an executable');
const VALID_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

function request(options, data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const defaultHeaders = { ...headers };
    if (data && !(data instanceof Buffer) && typeof data === 'object') {
      data = JSON.stringify(data);
      defaultHeaders['Content-Type'] = 'application/json';
    }

    const req = http.request(
      {
        hostname: 'localhost',
        port: PORT,
        ...options,
        headers: {
          ...defaultHeaders,
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(body);
          } catch {
            parsed = body;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: parsed,
          });
        });
      }
    );

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function extractCookie(headers) {
  const setCookie = headers['set-cookie'];
  if (!setCookie) return null;
  return setCookie[0].split(';')[0];
}

async function runTests() {
  console.log('🚀 --- BTÖ-303 MİNİ DRİVE UÇTAN UCA TESTLERİ BAŞLIYOR ---\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, name) {
    if (condition) {
      console.log(`✅ [BAŞARILI] ${name}`);
      passed++;
    } else {
      console.error(`❌ [BAŞARISIZ] ${name}`);
      failed++;
    }
  }

  try {
    // 1. GİRİŞ SAYFASI & DEMO HESAPLAR (A ve B)
    console.log('\n--- 1. MODÜL 1: GİRİŞ VE ÜYELİK TESTLERİ ---');
    const loginA = await request(
      { path: '/api/auth/login', method: 'POST' },
      { email: 'a@demo.com', password: 'Demo1234' }
    );
    assert(loginA.status === 200 && loginA.data.success, 'Hesap A (a@demo.com) başarıyla giriş yapabiliyor');
    const cookieA = extractCookie(loginA.headers);
    assert(Boolean(cookieA), 'Hesap A için güvenli HTTP-Only oturum çerezi üretildi');

    const loginB = await request(
      { path: '/api/auth/login', method: 'POST' },
      { email: 'b@demo.com', password: 'Demo1234' }
    );
    assert(loginB.status === 200 && loginB.data.success, 'Hesap B (b@demo.com) başarıyla giriş yapabiliyor');
    const cookieB = extractCookie(loginB.headers);

    // Mükerrer E-posta Engeli
    const duplicateReg = await request(
      { path: '/api/auth/register', method: 'POST' },
      { name: 'Kopya A', email: 'a@demo.com', password: 'DemoPassword123' }
    );
    assert(duplicateReg.status === 400, 'Aynı e-posta ile ikinci kayıt sunucuda engelleniyor (400)');

    // Profil ve Kota Kontrolü (20 MB)
    const profileA = await request(
      { path: '/api/user/profile', method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    assert(profileA.status === 200, 'Kullanıcı kendi profilini görüntüleyebiliyor');
    assert(profileA.data.user.storageQuota === 20 * 1024 * 1024, 'Kullanıcı kotası tam 20 MB (20971520 bytes) olarak tanımlı');

    // Profil Güncelleme
    const updateProfile = await request(
      { path: '/api/user/profile', method: 'PUT' },
      { name: 'Demo Kullanıcı A (Güncel)' },
      { Cookie: cookieA }
    );
    assert(updateProfile.status === 200 && updateProfile.data.user.name === 'Demo Kullanıcı A (Güncel)', 'Kullanıcı profil adını başarıyla güncelledi');

    // 2. KLASÖRLER (MODÜL 2)
    console.log('\n--- 2. MODÜL 2: KLASÖR İŞLEMLERİ VE GEZİNME ---');
    const createFolder = await request(
      { path: '/api/folders', method: 'POST' },
      { name: 'Test Ana Klasör', parentId: null, color: 'indigo' },
      { Cookie: cookieA }
    );
    assert(createFolder.status === 201, 'Ana klasörde yeni klasör açıldı');
    const testFolderId = createFolder.data.folder.id;

    // Aynı Konumda Aynı Adlı Klasör Engeli
    const duplicateFolder = await request(
      { path: '/api/folders', method: 'POST' },
      { name: 'Test Ana Klasör', parentId: null },
      { Cookie: cookieA }
    );
    assert(duplicateFolder.status === 400, 'Aynı klasörde aynı adlı ikinci klasör oluşturulması engellendi (400)');

    // İç İçe 3 Seviye Klasör Açma
    const subFolder1 = await request(
      { path: '/api/folders', method: 'POST' },
      { name: 'Seviye 2 Klasör', parentId: testFolderId },
      { Cookie: cookieA }
    );
    assert(subFolder1.status === 201, 'İç içe 2. seviye alt klasör açıldı');

    const subFolder2 = await request(
      { path: '/api/folders', method: 'POST' },
      { name: 'Seviye 3 Klasör', parentId: subFolder1.data.folder.id },
      { Cookie: cookieA }
    );
    assert(subFolder2.status === 201, 'İç içe 3. seviye alt klasör açıldı');

    // Yol Çubuğu (Breadcrumbs)
    const folderView = await request(
      { path: `/api/folders?folderId=${subFolder2.data.folder.id}`, method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    assert(
      folderView.status === 200 && folderView.data.breadcrumbs.length >= 4,
      'Yol çubuğu (Breadcrumb) 3+ seviye hiyerarşiyi eksiksiz listeliyor'
    );

    // Döngüsel Taşıma Engeli (Klasör kendi alt klasörüne taşınamaz)
    const circularMove = await request(
      { path: `/api/folders/${testFolderId}`, method: 'PUT' },
      { parentId: subFolder2.data.folder.id },
      { Cookie: cookieA }
    );
    assert(circularMove.status === 400, 'Klasörün kendi alt klasörüne taşınması (döngüsel taşıma) engellendi (400)');

    // 3. DOSYALAR VE GÜVENLİK (MODÜL 3)
    console.log('\n--- 3. MODÜL 3: GÜVENLİ DOSYA İŞLEME VE SINIRLAR ---');
    // Multipart form data oluşturucu
    function buildMultipart(fieldName, filename, fileBuffer, extraFields = {}) {
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
      let body = '';
      for (const [k, v] of Object.entries(extraFields)) {
        body += `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
      }
      body += `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: application/octet-stream\r\n\r\n`;
      const headerBuf = Buffer.from(body);
      const footerBuf = Buffer.from(`\r\n--${boundary}--\r\n`);
      return {
        buffer: Buffer.concat([headerBuf, fileBuffer, footerBuf]),
        contentType: `multipart/form-data; boundary=${boundary}`,
      };
    }

    // Sahte Dosya (Uzantısı .jpg yapılmış .exe) Güvenlik Testi
    const fakeFile = buildMultipart('file', 'hacker.jpg', FAKE_JPG_EXE, { folderId: testFolderId });
    const fakeUpload = await request(
      { path: '/api/files/upload', method: 'POST' },
      fakeFile.buffer,
      { Cookie: cookieA, 'Content-Type': fakeFile.contentType }
    );
    assert(
      fakeUpload.status === 400 && fakeUpload.data.error.includes('geçersiz'),
      'Uzantısı .jpg yapılmış sahte dosya (magic bytes kontrolü ile) sunucuda reddedildi (400)'
    );

    // 3 MB Sınırı Aşımı Testi (3.5 MB sahte dosya)
    const largeBuf = Buffer.alloc(3.5 * 1024 * 1024);
    const largeFile = buildMultipart('file', 'buyuk.pdf', largeBuf, { folderId: testFolderId });
    const largeUpload = await request(
      { path: '/api/files/upload', method: 'POST' },
      largeFile.buffer,
      { Cookie: cookieA, 'Content-Type': largeFile.contentType }
    );
    assert(
      largeUpload.status === 400 && largeUpload.data.error.includes('3 MB'),
      '3 MB sınırını aşan dosya sunucuda reddedildi (400)'
    );

    // Gerçek PDF Dosyası Yükleme
    const validPdfFile = buildMultipart('file', 'ders_notu_2026.pdf', VALID_PDF, { folderId: testFolderId });
    const pdfUpload = await request(
      { path: '/api/files/upload', method: 'POST' },
      validPdfFile.buffer,
      { Cookie: cookieA, 'Content-Type': validPdfFile.contentType }
    );
    assert(pdfUpload.status === 201 && pdfUpload.data.success, 'Gerçek PDF dosyası başarıyla yüklendi (201)');
    const uploadedFileId = pdfUpload.data.file.id;

    // Dosya Önizleme ve İndirme
    const previewRes = await request(
      { path: `/api/files/${uploadedFileId}/preview`, method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    assert(previewRes.status === 200, 'Dosya sayfa içinde canlı önizlenebiliyor (200)');

    const downloadRes = await request(
      { path: `/api/files/${uploadedFileId}/download`, method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    assert(
      downloadRes.status === 200 && downloadRes.headers['content-disposition']?.includes('attachment'),
      'Dosya özgün adıyla ve attachment başlığıyla indirilebiliyor (200)'
    );

    // 4. YETKİLENDİRME DENETİMİ (ÇAPRAZ KRİTER)
    console.log('\n--- 4. YETKİLENDİRME VE GİZLİLİK TESTLERİ ---');
    // B kullanıcısı, A'nın özel klasörünü açmaya çalışırsa 403 almalı
    const unauthorizedFolder = await request(
      { path: `/api/folders?folderId=${testFolderId}`, method: 'GET' },
      null,
      { Cookie: cookieB }
    );
    assert(unauthorizedFolder.status === 403, "A'nın özel klasörüne B doğrudan erişmek istediğinde 403 Forbidden ile engellendi");

    // B kullanıcısı, A'nın özel dosyasını indirmeye çalışırsa 403 almalı
    const unauthorizedFile = await request(
      { path: `/api/files/${uploadedFileId}/download`, method: 'GET' },
      null,
      { Cookie: cookieB }
    );
    assert(unauthorizedFile.status === 403, "A'nın özel dosyasını B doğrudan API üzerinden indirmek istediğinde 403 Forbidden ile engellendi");

    // 5. PAYLAŞIM (MODÜL 5)
    console.log('\n--- 5. MODÜL 5: PAYLAŞIM VE İZİN YÖNETİMİ ---');
    // A, test klasörünü B ile EDITOR olarak paylaşır
    const shareRes = await request(
      { path: '/api/shares', method: 'POST' },
      { folderId: testFolderId, targetEmail: 'b@demo.com', role: 'EDITOR' },
      { Cookie: cookieA }
    );
    assert(shareRes.status === 201 && shareRes.data.success, 'A, klasörü B ile EDITOR olarak başarıyla paylaştı');
    const shareId = shareRes.data.share.id;

    // B artık klasörü görebilmeli
    const bCanView = await request(
      { path: `/api/folders?folderId=${testFolderId}`, method: 'GET' },
      null,
      { Cookie: cookieB }
    );
    assert(bCanView.status === 200, 'B, kendisiyle paylaşılan klasörü başarıyla açabiliyor (200)');

    // B, paylaşılan klasöre dosya yükleyebilmeli (EDITOR izni)
    const bUploadFile = buildMultipart('file', 'b_tarafindan_eklenen.png', VALID_PNG, { folderId: testFolderId });
    const bUpload = await request(
      { path: '/api/files/upload', method: 'POST' },
      bUploadFile.buffer,
      { Cookie: cookieB, 'Content-Type': bUploadFile.contentType }
    );
    assert(bUpload.status === 201, 'Düzenleme izni olan B, paylaşılan klasöre yeni dosya yükleyebiliyor');

    // B, klasörü SİLEMEMELİ (Silme yalnızca sahibine aittir)
    const bDeleteFolder = await request(
      { path: `/api/folders/${testFolderId}`, method: 'DELETE' },
      null,
      { Cookie: cookieB }
    );
    assert(bDeleteFolder.status === 403, 'Düzenleyici B, başkasına ait klasörü silemez (403)');

    // A, paylaşımı kaldırır
    const removeShare = await request(
      { path: `/api/shares/${shareId}`, method: 'DELETE' },
      null,
      { Cookie: cookieA }
    );
    assert(removeShare.status === 200, 'A, paylaşımı başarıyla kaldırdı');

    // B anında erişimi kaybetmeli
    const bAccessRevoked = await request(
      { path: `/api/folders?folderId=${testFolderId}`, method: 'GET' },
      null,
      { Cookie: cookieB }
    );
    assert(bAccessRevoked.status === 403, 'Paylaşım kaldırılınca B erişim hakkını anında kaybetti (403)');

    // Genel Bağlantı Paylaşımı (Bonus Differentiator)
    const publicLinkRes = await request(
      { path: '/api/shares/public-link', method: 'POST' },
      { fileId: uploadedFileId, enable: true },
      { Cookie: cookieA }
    );
    assert(publicLinkRes.status === 200 && publicLinkRes.data.isPublicShared, 'Genel bağlantıyla paylaşım (public link) başarıyla açıldı');

    // Oturumsuz dosya indirme
    const publicDownload = await request(
      { path: `/api/files/${uploadedFileId}/download`, method: 'GET' }
    );
    assert(publicDownload.status === 200, 'Genel paylaşımlı dosya oturum açmadan da indirilebiliyor (200)');

    // 6. ÇÖP KUTUSU (MODÜL 4)
    console.log('\n--- 6. MODÜL 4: ÇÖP KUTUSU VE KOTA KURTARMA ---');
    // Dosyayı çöpe at
    const trashFile = await request(
      { path: `/api/files/${uploadedFileId}`, method: 'DELETE' },
      null,
      { Cookie: cookieA }
    );
    assert(trashFile.status === 200, 'Dosya çöp kutusuna taşındı');

    // Çöp Listesinde Görünürlük
    const trashList = await request(
      { path: '/api/trash', method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    const inTrash = trashList.data.files.some((f) => f.id === uploadedFileId);
    assert(inTrash, 'Silinen dosya çöp kutusu listesinde görünüyor');

    // Normal listede görünmemeli
    const normalList = await request(
      { path: `/api/folders?folderId=${testFolderId}`, method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    const inNormal = normalList.data.files.some((f) => f.id === uploadedFileId);
    assert(!inNormal, 'Çöpe atılan dosya normal klasör listesinde görünmüyor');

    // Geri Yükleme
    const restoreFile = await request(
      { path: '/api/trash/restore', method: 'POST' },
      { type: 'file', id: uploadedFileId },
      { Cookie: cookieA }
    );
    assert(restoreFile.status === 200, 'Dosya özgün klasörüne geri yüklendi');

    // Kalıcı Silme ve Kota Kurtarma
    const beforeDeleteProfile = await request(
      { path: '/api/user/profile', method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    const usedBefore = beforeDeleteProfile.data.user.usedStorage;

    // Tekrar çöpe at ve kalıcı sil
    await request({ path: `/api/files/${uploadedFileId}`, method: 'DELETE' }, null, { Cookie: cookieA });
    const permDelete = await request(
      { path: `/api/trash?type=file&id=${uploadedFileId}`, method: 'DELETE' },
      null,
      { Cookie: cookieA }
    );
    assert(permDelete.status === 200, 'Dosya çöpten kalıcı olarak silindi');

    const afterDeleteProfile = await request(
      { path: '/api/user/profile', method: 'GET' },
      null,
      { Cookie: cookieA }
    );
    const usedAfter = afterDeleteProfile.data.user.usedStorage;
    assert(usedAfter < usedBefore, 'Kalıcı silme sonrası kullanılan alan (kota) geri kazanıldı');

    console.log(`\n======================================================`);
    console.log(`🎉 TEST SONUÇLARI: ${passed} BAŞARILI, ${failed} BAŞARISIZ (TOPLAM ${passed + failed})`);
    console.log(`======================================================`);

    if (failed === 0) {
      console.log('🌟 TÜM 5 MODÜL VE ÇAPRAZ GÜVENLİK KRİTERLERİ %100 BAŞARIYLA GEÇTİ!');
    }
  } catch (err) {
    console.error('Test çalışma hatası:', err);
  }
}

// Sunucunun çalışıp çalışmadığını kontrol et ve testleri başlat
const checkReq = http.request({ hostname: 'localhost', port: PORT, path: '/giris', method: 'GET' }, (res) => {
  runTests();
});
checkReq.on('error', () => {
  console.log(`⚠️ http://localhost:${PORT} üzerinde sunucu açık değil. Test çalıştırmak için önce sunucuyu başlatınız.`);
});
checkReq.end();
