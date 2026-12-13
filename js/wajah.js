/* =====================================================================
 * wajah.js — Verifikasi wajah harian (Rider/Driver, Helper, Mitra).
 * Deteksi & templat wajah berjalan di perangkat dengan @vladmandic/face-api
 * (dimuat hanya saat dibutuhkan). Yang dikirim ke server: deretan 128 angka
 * (templat) + foto selfie terkompres untuk arsip tertutup admin. Pencocokan
 * dilakukan di server (jarak < 0,5). Cek kehidupan: kedip ATAU tengok kiri/kanan.
 *  Wajah.ambil({judul}) → Promise<{deskriptor:number[128], foto:dataURL, hidup:true}|null>
 * Mode demo: tersedia "Simulasi wajah" (cocok dengan data contoh).
 * ===================================================================== */
var Wajah = (function () {
  'use strict';
  var VER = '1.7.15', CDN = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@' + VER + '/dist/face-api.js', MODEL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@' + VER + '/model/';
  var siap = null;
  function muatModel() {
    if (siap) return siap;
    siap = muatSkrip(CDN).then(function () {
      var f = window.faceapi; if (!f) throw new Error('Pengenal wajah gagal dimuat.');
      return Promise.all([f.nets.tinyFaceDetector.loadFromUri(MODEL), f.nets.faceLandmark68TinyNet.loadFromUri(MODEL), f.nets.faceRecognitionNet.loadFromUri(MODEL)]).then(function () { return f; });
    }).catch(function (e) { siap = null; throw e; });
    return siap;
  }
  function simulasi() {                    // sama dengan templat contoh di data demo
    var v = []; for (var i = 0; i < 128; i++) v.push(Math.round(Math.sin(i * 1.7) * 1e4) / 1e5 + (Math.random() - .5) * 0.004);
    var c = document.createElement('canvas'); c.width = 240; c.height = 320; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 320);
    gr.addColorStop(0, '#3DD6B5'); gr.addColorStop(1, '#7B6FD6'); g.fillStyle = gr; g.fillRect(0, 0, 240, 320);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(120, 130, 58, 0, 7); g.fill(); g.beginPath(); g.ellipse(120, 300, 95, 80, 0, 0, 7); g.fill();
    g.fillStyle = '#2D3142'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('SIMULASI', 120, 30);
    return { deskriptor: v, foto: c.toDataURL('image/jpeg', .7), hidup: true, simulasi: true };
  }
  function jarak(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function ear(m) { return (jarak(m[1], m[5]) + jarak(m[2], m[4])) / (2 * jarak(m[0], m[3]) || 1); }
  function ukurPose(pts) {
    var kiri = pts.slice(36, 42), kanan = pts.slice(42, 48), hidung = pts[30];
    var ck = { x: (kiri[0].x + kiri[3].x) / 2, y: (kiri[0].y + kiri[3].y) / 2 }, cn = { x: (kanan[0].x + kanan[3].x) / 2, y: (kanan[0].y + kanan[3].y) / 2 };
    var mid = (ck.x + cn.x) / 2, mata = jarak(ck, cn) || 1;
    return { mata: (ear(kiri) + ear(kanan)) / 2, toleh: (hidung.x - mid) / mata };
  }
  function rataRata(arr) { var n = arr.length, out = new Array(128).fill(0); arr.forEach(function (d) { for (var i = 0; i < 128; i++) out[i] += d[i] / n; }); return out.map(function (x) { return Math.round(x * 1e5) / 1e5; }); }
  function fotoDari(video) {
    var w = video.videoWidth || 480, h = video.videoHeight || 640, sk = Math.min(1, 480 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * sk); c.height = Math.round(h * sk); c.getContext('2d').drawImage(video, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72);
  }

  function ambil(o) {
    o = o || {};
    return new Promise(function (selesai) {
      var hasil = null, aliran = null, jalan = true, timer = null;
      var s = UI.sheet('<h2>' + esc(o.judul || 'Verifikasi wajah') + '</h2>' +
        '<div class="wajah-kotak"><video playsinline muted autoplay></video><div class="bingkai"></div><div class="status" data-status>Menyiapkan kamera…</div></div>' +
        '<div class="kolom" style="gap:6px"><div class="bar mint"><i data-prog style="width:0%"></i></div><p class="mini abu" data-petunjuk>Lepas masker/kacamata gelap, cari tempat terang, wajah di dalam lingkaran.</p></div>' +
        (DEMO ? '<div class="peringatan info">' + ic('info', 's') + '<span>Mode demo: kamera asli opsional. Tekan <b>Simulasi wajah</b> untuk lanjut tanpa kamera.</span></div><button type="button" class="btn btn-utama" data-sim>' + ic('wajah', 's') + ' Simulasi wajah (demo)</button>' : '') +
        '<div class="grid2"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button type="button" class="btn btn-garis" data-ulang hidden>Coba lagi</button></div>',
        { fokus: false, wajib: true, saatTutup: function () { jalan = false; clearTimeout(timer); if (aliran) aliran.getTracks().forEach(function (t) { t.stop(); }); selesai(hasil); } });
      var video = s.el.querySelector('video'), st = s.el.querySelector('[data-status]'), prog = s.el.querySelector('[data-prog]'), ulang = s.el.querySelector('[data-ulang]');
      var tulis = function (t, p) { st.textContent = t; if (p != null) prog.style.width = Math.round(p) + '%'; };
      var sim = s.el.querySelector('[data-sim]'); if (sim) sim.onclick = function () { hasil = simulasi(); s.tutup(hasil); };
      ulang.onclick = function () { hasil = 'ULANG'; s.tutup(hasil); };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { tulis('Kamera tidak tersedia di browser ini. Buka lewat HTTPS di Chrome/Safari.'); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } }, audio: false }).then(function (ms) {
        if (!jalan) { ms.getTracks().forEach(function (t) { t.stop(); }); return; }
        aliran = ms; video.srcObject = ms; tulis('Memuat pengenal wajah (sekali saja, ±7 MB)…', 5);
        return muatModel().then(function (f) {
          if (!jalan) return;
          var opsiDeteksi = new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: .5 });
          var sampel = [], dasarMata = 0, nDasar = 0, hidup = false, tahap = 'awal', mulai = Date.now(), kedipTurun = false, sisi = 0;
          tulis('Arahkan wajah ke kamera', 12);
          var putaran = function () {
            if (!jalan) return;
            if (Date.now() - mulai > 45000) { tulis('Wajah belum terbaca. Pindah ke tempat lebih terang lalu coba lagi.'); ulang.hidden = false; return; }
            f.detectSingleFace(video, opsiDeteksi).withFaceLandmarks(true).withFaceDescriptor().then(function (d) {
              if (!jalan) return;
              if (!d) { tulis(tahap === 'hidup' ? 'Wajah keluar bingkai — kembali ke tengah' : 'Posisikan wajah di dalam lingkaran'); timer = setTimeout(putaran, 220); return; }
              var pose = ukurPose(d.landmarks.positions), lurus = Math.abs(pose.toleh) < .12, kotak = d.detection.box, kecil = kotak.width < (video.videoWidth || 480) * .28;
              if (kecil) { tulis('Dekatkan wajah ke kamera'); timer = setTimeout(putaran, 220); return; }
              if (tahap === 'awal') {
                if (lurus && pose.mata > .2) { sampel.push(Array.prototype.slice.call(d.descriptor)); dasarMata += pose.mata; nDasar++; }
                tulis('Tahan sebentar… ' + sampel.length + '/3', 12 + sampel.length * 14);
                if (sampel.length >= 3) { tahap = 'hidup'; tulis('Kedipkan mata ATAU tengok pelan ke kiri/kanan', 60); }
              } else if (tahap === 'hidup') {
                var rata = dasarMata / Math.max(1, nDasar);
                if (pose.mata < rata * .68) kedipTurun = true;
                if (kedipTurun && pose.mata > rata * .85) hidup = true;
                if (Math.abs(pose.toleh) > .22) { sisi = pose.toleh > 0 ? 1 : -1; hidup = true; }
                if (hidup) { tahap = 'akhir'; tulis('Bagus! Kembali menghadap kamera', 85); }
              } else if (tahap === 'akhir') {
                if (lurus && pose.mata > .2) {
                  sampel.push(Array.prototype.slice.call(d.descriptor));
                  hasil = { deskriptor: rataRata(sampel.slice(-4)), foto: fotoDari(video), hidup: true, sisi: sisi };
                  tulis('Selesai ✓', 100); setTimeout(function () { s.tutup(hasil); }, 350); return;
                }
              }
              timer = setTimeout(putaran, 160);
            }).catch(function () { timer = setTimeout(putaran, 400); });
          };
          var tunggu = function () { if (video.readyState >= 2) putaran(); else timer = setTimeout(tunggu, 150); }; tunggu();
        }, function () { tulis('Pengenal wajah gagal dimuat. Periksa internet lalu coba lagi.'); ulang.hidden = false; });
      }).catch(function (e) {
        tulis(e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser untuk situs ini.' : 'Kamera tidak bisa dibuka (' + ((e && e.name) || 'galat') + ').');
        ulang.hidden = false;
      });
    });
  }
  return {
    ambil: function (o) {
      return new Promise(function (ok) { (function sekali() { ambil(o || {}).then(function (h) { if (h === 'ULANG') setTimeout(sekali, 60); else ok(h); }); })(); });
    },
    simulasi: simulasi
  };
})();
