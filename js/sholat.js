/* =====================================================================
 * sholat.js — Waktu sholat (perhitungan astronomis, kriteria Kemenag RI:
 * Subuh 20°, Isya 18°, Ashar bayangan 1×, ihtiyat ±2 menit) + pengingat
 * di dalam aplikasi untuk pengguna yang mengisi agama Islam. Tanpa server.
 * ===================================================================== */
var Sholat = (function () {
  'use strict';
  var NAMA = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
  var R = Math.PI / 180, sin = function (d) { return Math.sin(d * R); }, cos = function (d) { return Math.cos(d * R); }, tan = function (d) { return Math.tan(d * R); };
  var asin = function (x) { return Math.asin(x) / R; }, acos = function (x) { return Math.acos(Math.max(-1, Math.min(1, x))) / R; }, atan2 = function (y, x) { return Math.atan2(y, x) / R; }, acot = function (x) { return Math.atan(1 / x) / R; };
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function matahari(jd) {
    var D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360), L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    var e = 23.439 - 0.00000036 * D, RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    return { dek: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  /* Hasil: { Subuh:'04:21', Terbit, Dzuhur, Ashar, Maghrib, Isya, _t:{nama:Date}, _lat, _lng } (jam lokal perangkat) */
  function hitung(tanggal, lat, lng) {
    lat = Number(lat) || -5.1477; lng = Number(lng) || 119.4327; tanggal = tanggal || new Date();
    var y = tanggal.getFullYear(), m = tanggal.getMonth() + 1, d = tanggal.getDate(), jd = julian(y, m, d) - lng / 360 + 0.5;  // ±tengah hari lokal
    var s = matahari(jd), dzuhur = 12 - lng / 15 - s.eqt;
    var T = function (sudut) { return acos((-sin(sudut) - sin(s.dek) * sin(lat)) / (cos(s.dek) * cos(lat))) / 15; };
    var asr = acos((sin(acot(1 + tan(Math.abs(lat - s.dek)))) - sin(s.dek) * sin(lat)) / (cos(s.dek) * cos(lat))) / 15;
    var utc = { Subuh: dzuhur - T(20) + 2 / 60, Terbit: dzuhur - T(0.833) - 2 / 60, Dzuhur: dzuhur + 3 / 60, Ashar: dzuhur + asr + 2 / 60, Maghrib: dzuhur + T(0.833) + 2 / 60, Isya: dzuhur + T(18) + 2 / 60 };
    var out = { _t: {}, _lat: lat, _lng: lng }, dasar = Date.UTC(y, m - 1, d);
    Object.keys(utc).forEach(function (k) {
      var ms = dasar + Math.ceil(utc[k] * 60) * 60000, t = new Date(ms);
      out._t[k] = t; out[k] = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
    });
    return out;
  }
  function teksSisa(ms) { var m = Math.max(0, Math.round(ms / 60000)), j = Math.floor(m / 60); return (j ? j + ' jam ' : '') + (m % 60) + ' menit'; }
  function berikut(j) {
    var now = Date.now();
    for (var i = 0; i < NAMA.length; i++) { var t = j._t[NAMA[i]]; if (t && t.getTime() > now) return { nama: NAMA[i], jam: j[NAMA[i]], t: t.getTime(), sisa: teksSisa(t.getTime() - now) }; }
    var besok = new Date(); besok.setDate(besok.getDate() + 1); var jb = hitung(besok, j._lat, j._lng);
    return { nama: 'Subuh', jam: jb.Subuh, t: jb._t.Subuh.getTime(), sisa: teksSisa(jb._t.Subuh.getTime() - now) };
  }
  function pengaturan() { var c = {}; try { c = JSON.parse(localStorage.getItem('gp_sholat') || '{}'); } catch (e) { } return Object.assign({ aktif: true, menit: 10, mati: [] }, c); }
  function simpan(c) { try { localStorage.setItem('gp_sholat', JSON.stringify(c)); } catch (e) { } }

  /* ---------- Pengingat di dalam aplikasi ---------- */
  var sudah = {};
  function bunyi() {
    try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var ac = new A(), t0 = ac.currentTime;
      [523.25, 659.25, 783.99].forEach(function (f, i) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + i * .35); g.gain.linearRampToValueAtTime(.15, t0 + i * .35 + .05); g.gain.linearRampToValueAtTime(0, t0 + i * .35 + .6); o.connect(g); g.connect(ac.destination); o.start(t0 + i * .35); o.stop(t0 + i * .35 + .65); });
      setTimeout(function () { ac.close(); }, 2000); } catch (e) { }
  }
  function banner(judul, isi, bolehIstirahat) {
    var lama = document.querySelector('.banner-sholat'); if (lama) lama.remove();
    var b = document.createElement('div'); b.className = 'banner-sholat'; b.setAttribute('role', 'status');
    b.innerHTML = ic('bulan') + '<div class="tumbuh"><b>' + esc(judul) + '</b><div class="mini" style="opacity:.9">' + esc(isi) + '</div></div>' +
      (bolehIstirahat ? '<button type="button" class="btn btn-kecil" style="background:#fff;color:var(--ungu-tua)" data-ist>Istirahat</button>' : '') + '<button type="button" class="hdr-tombol" style="background:rgba(255,255,255,.2);color:#fff" aria-label="Tutup" data-x>' + ic('tutup', 's') + '</button>';
    document.body.appendChild(b);
    b.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) b.remove();
      if (e.target.closest('[data-ist]')) T('akun.istirahat', {}).then(function () { UI.toast('Istirahat sholat: tugas baru dijeda sementara.', 'ok'); b.remove(); if (Router.kini) Router.segarkanDiam(); }, UI.galat);
    });
    setTimeout(function () { if (b.isConnected) b.remove(); }, 120000);
  }
  function cek() {
    var me = Sesi.me; if (!me || me.agama !== 'Islam' || !Sesi.fitur('sholat')) return;
    var c = pengaturan(); if (!c.aktif) return;
    var w = Sesi.wilayah(), j = hitung(new Date(), me.lat || w.lat, me.lng || w.lng), now = Date.now(), hari = new Date().toDateString();
    NAMA.forEach(function (n) {
      if (c.mati.indexOf(n) > -1) return; var t = j._t[n].getTime();
      var k1 = hari + n + 'pra', k2 = hari + n + 'tepat', menit = Number(c.menit) || 0;
      if (menit && now >= t - menit * 60000 && now < t - menit * 60000 + 90000 && !sudah[k1]) { sudah[k1] = 1; banner(menit + ' menit lagi ' + n, 'Azan ' + n + ' pukul ' + j[n] + ' (' + w.nama + ')', false); }
      if (now >= t && now < t + 120000 && !sudah[k2]) { sudah[k2] = 1; bunyi(); banner('Waktunya sholat ' + n, 'Pukul ' + j[n] + '. Semoga lancar ibadahnya.', /kurir|helper|mitra/.test(me.peran)); }
    });
  }
  return {
    NAMA: NAMA, hitung: hitung, berikut: berikut, pengaturan: pengaturan, simpan: simpan,
    mulai: function () { setInterval(function () { if (!document.hidden) cek(); }, 30000); setTimeout(cek, 4000); }
  };
})();
