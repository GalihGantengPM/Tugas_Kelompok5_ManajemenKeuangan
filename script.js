// TAMBAHAN: Proteksi Sesi Login & Logout
const SESSION_KEY = 'tugas_fin_user';

if (!localStorage.getItem(SESSION_KEY)) {
  window.location.href = 'login.html';
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = 'login.html';
}

// TAMBAHAN: Logika Dark Mode (Mengatur data-theme di html)
function initTheme() {
  const currentTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) btn.innerHTML = currentTheme === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
}

function toggleTheme() {
  const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) btn.innerHTML = theme === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  renderDashboard();
}

// HELPER STORAGE & FORMAT (Sama seperti kode asli)
const K = { TRX: 'Manajemen_transaksi', TBG: 'Manajemen_tabungan', CLS: 'Manajemen_tutup_buku' };
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const KAT = {
  masuk: ['Gaji / Uang Saku', 'Bonus / THR', 'Freelance / Proyek', 'Rollover Bulan Lalu', 'Pemasukan Lainnya'],
  keluar: ['Makan & Minum', 'Transportasi', 'Kos & Tagihan', 'Belanja Kebutuhan', 'Hiburan & Nongkrong', 'Kesehatan', 'Pengeluaran Lainnya']
};

let gBatang = null, gDonat = null, sisaClosing = 0;

const rp = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

function toast(msg, tipe = 'info') {
  const w = document.getElementById('toast-container');
  if (!w) return;
  const t = document.createElement('div');
  t.className = `toast-item toast-${tipe} fade-in`;
  t.innerHTML = `<i class="fa-solid fa-circle-info"></i><span>${msg}</span>`;
  w.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
}

function getStore() {
  const defT = [{ id: 'trx-1', tipe: 'masuk', kategori: 'Gaji / Uang Saku', nominal: 3000000, tanggal: '2026-12-01', keterangan: 'Uang saku bulanan' }];
  const defG = [{ id: 'tbg-1', nama: 'Dana Darurat', target: 5000000, terkumpul: 1000000 }];
  return {
    transaksi: JSON.parse(localStorage.getItem(K.TRX)) || defT,
    tabungan: JSON.parse(localStorage.getItem(K.TBG)) || defG,
    tutupBuku: JSON.parse(localStorage.getItem(K.CLS)) || []
  };
}

function setStore(d) {
  if (d.transaksi) localStorage.setItem(K.TRX, JSON.stringify(d.transaksi));
  if (d.tabungan) localStorage.setItem(K.TBG, JSON.stringify(d.tabungan));
  if (d.tutupBuku) localStorage.setItem(K.CLS, JSON.stringify(d.tutupBuku));
}

// RENDER UTAMA
function renderDashboard() {
  const store = getStore();
  const bulan = +document.getElementById('filter-bulan').value;
  const tahun = +document.getElementById('filter-tahun').value;
  const tipeFilter = document.getElementById('filter-tipe-transaksi').value;

  document.getElementById('chart-year-label').textContent = tahun;

  const trxBulan = store.transaksi.filter(t => {
    const d = new Date(t.tanggal);
    return d.getMonth() === bulan && d.getFullYear() === tahun;
  });

  const masuk = trxBulan.filter(t => t.tipe === 'masuk');
  const keluar = trxBulan.filter(t => t.tipe === 'keluar');
  const totMasuk = masuk.reduce((s, t) => s + +t.nominal, 0);
  const totKeluar = keluar.reduce((s, t) => s + +t.nominal, 0);
  const sisa = totMasuk - totKeluar;

  document.getElementById('stat-pemasukan').textContent = rp(totMasuk);
  document.getElementById('stat-pemasukan-count').textContent = `${masuk.length} transaksi`;
  document.getElementById('stat-pengeluaran').textContent = rp(totKeluar);
  document.getElementById('stat-pengeluaran-count').textContent = `${keluar.length} transaksi`;
  
  const elSisa = document.getElementById('stat-sisa');
  elSisa.textContent = rp(sisa);
  elSisa.className = `stat-value ${sisa >= 0 ? 'text-indigo' : 'text-rose'}`;
  document.getElementById('stat-rasio').textContent = `Rasio hemat: ${totMasuk > 0 ? Math.max(0, Math.round((sisa / totMasuk) * 100)) : 0}%`;

  const isClosed = store.tutupBuku.find(c => c.bulan === bulan && c.tahun === tahun);
  
  // Banner
  const banner = document.getElementById('closing-status-banner');
  if (isClosed) banner.innerHTML = `<div class="banner-locked"><strong>Buku Periode ${BULAN[bulan]} ${tahun} Terkunci</strong></div>`;
  else if (sisa > 0) banner.innerHTML = `<div class="banner-surplus"><span>Sisa Saldo ${rp(sisa)}</span><button onclick="bukaModalClosing()" class="btn-banner-white">Tutup Buku</button></div>`;
  else banner.innerHTML = '';

  // Tabel
  let list = [...trxBulan];
  if (tipeFilter !== 'semua') list = list.filter(t => t.tipe === tipeFilter);
  list.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

  document.getElementById('tabel-transaksi-body').innerHTML = list.length ? list.map(t => `
    <tr>
      <td class="trx-date">${t.tanggal}</td>
      <td><span class="trx-badge ${t.tipe === 'masuk' ? 'trx-badge-masuk' : 'trx-badge-keluar'}">${t.kategori}</span><p class="trx-desc">${t.keterangan}</p></td>
      <td class="text-right trx-amount ${t.tipe === 'masuk' ? 'text-emerald' : 'text-rose'}">${t.tipe === 'masuk' ? '+' : '-'} ${rp(t.nominal)}</td>
      <td class="text-center">${isClosed ? '<i class="fa-solid fa-lock"></i>' : `<button onclick="hapusTransaksi('${t.id}')" class="btn-icon-delete"><i class="fa-regular fa-trash-can"></i></button>`}</td>
    </tr>`).join('') : `<tr><td colspan="4" class="empty-state">Belum ada transaksi.</td></tr>`;

  // Dynamic Chart Text Color untuk Dark Mode
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#94a3b8' : '#64748b';

  // Chart Tren
  const mBln = Array(12).fill(0), kBln = Array(12).fill(0);
  store.transaksi.forEach(t => {
    const d = new Date(t.tanggal);
    if (d.getFullYear() === tahun) (t.tipe === 'masuk' ? mBln : kBln)[d.getMonth()] += +t.nominal;
  });
  if (gBatang) gBatang.destroy();
  gBatang = new Chart(document.getElementById('barChartTren'), {
    type: 'bar',
    data: { labels: BULAN.map(b => b.slice(0,3)), datasets: [{ label: 'Masuk', data: mBln, backgroundColor: '#10b981' }, { label: 'Keluar', data: kBln, backgroundColor: '#f43f5e' }] },
    options: { 
      responsive: true, 
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: textColor } },
        y: { ticks: { color: textColor } }
      },
      plugins: { legend: { labels: { color: textColor } } }
    }
  });

  // Chart Donat
  const pKategori = {};
  keluar.forEach(t => pKategori[t.kategori] = (pKategori[t.kategori] || 0) + +t.nominal);
  const lKat = Object.keys(pKategori);
  const cvs = document.getElementById('doughnutChartKategori'), msg = document.getElementById('empty-doughnut-msg');
  if (gDonat) gDonat.destroy();
  if (!lKat.length) { cvs.classList.add('hidden'); msg.classList.remove('hidden'); }
  else {
    cvs.classList.remove('hidden'); msg.classList.add('hidden');
    gDonat = new Chart(cvs, {
      type: 'doughnut',
      data: { labels: lKat, datasets: [{ data: Object.values(pKategori), backgroundColor: ['#6366f1', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6'] }] },
      options: { 
        responsive: true, 
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: textColor } } }
      }
    });
  }

  // Sidebar Tabungan & Log
  const totTbg = store.tabungan.reduce((s, g) => s + +g.terkumpul, 0);
  document.getElementById('total-tabungan-badge').textContent = `Total: ${rp(totTbg)}`;
  document.getElementById('daftar-tabungan-container').innerHTML = store.tabungan.map(g => `
    <div class="goal-item-card">
      <div class="goal-item-top"><span class="goal-item-name">${g.nama}</span><button onclick="hapusKantongTabungan('${g.id}')" class="btn-icon-delete"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="progress-track"><div class="progress-fill" style="width:${g.target ? Math.min(100, Math.round((g.terkumpul/g.target)*100)) : 0}%;background:#4f46e5;"></div></div>
      <div class="goal-item-bottom"><span>${rp(g.terkumpul)}</span><span>Target: ${rp(g.target)}</span></div>
    </div>`).join('') || '<p class="empty-state">Belum ada tabungan.</p>';

  document.getElementById('riwayat-closing-container').innerHTML = store.tutupBuku.map(c => `
    <div class="closing-log-item"><div class="closing-log-top"><span>${BULAN[c.bulan]} ${c.tahun}</span><span class="text-emerald">${rp(c.sisaSaldo)}</span></div></div>`
  ).join('') || '<p class="empty-state">Belum ada riwayat tutup buku.</p>';
}

// MODAL & HANDLERS
const tutupModal = id => document.getElementById(id).classList.add('hidden');

function bukaModalTransaksi() {
  document.getElementById('trx-tanggal').valueAsDate = new Date();
  document.getElementById('trx-nominal').value = '';
  document.getElementById('trx-keterangan').value = '';
  updateOpsiKategori();
  document.getElementById('modal-transaksi').classList.remove('hidden');
}

function updateOpsiKategori() {
  const tipe = document.querySelector('input[name="trx-tipe"]:checked').value;
  document.getElementById('trx-kategori').innerHTML = KAT[tipe].map(k => `<option value="${k}">${k}</option>`).join('');
}

document.getElementById('form-transaksi').onsubmit = function(e) {
  e.preventDefault();
  const store = getStore();
  store.transaksi.push({
    id: 'trx-' + Date.now(),
    tipe: document.querySelector('input[name="trx-tipe"]:checked').value,
    kategori: document.getElementById('trx-kategori').value,
    nominal: +document.getElementById('trx-nominal').value,
    tanggal: document.getElementById('trx-tanggal').value,
    keterangan: document.getElementById('trx-keterangan').value.trim()
  });
  setStore(store); tutupModal('modal-transaksi'); toast('Transaksi disimpan', 'success'); renderDashboard();
};

function hapusTransaksi(id) {
  const s = getStore(); s.transaksi = s.transaksi.filter(t => t.id !== id);
  setStore(s); toast('Transaksi dihapus', 'info'); renderDashboard();
}

function bukaModalTabungan() {
  document.getElementById('goal-nama').value = ''; document.getElementById('goal-target').value = '';
  document.getElementById('modal-tabungan').classList.remove('hidden');
}

document.getElementById('form-tabungan').onsubmit = function(e) {
  e.preventDefault();
  const s = getStore();
  s.tabungan.push({ id: 'tbg-' + Date.now(), nama: document.getElementById('goal-nama').value.trim(), target: +document.getElementById('goal-target').value, terkumpul: +document.getElementById('goal-awal').value || 0 });
  setStore(s); tutupModal('modal-tabungan'); toast('Tabungan dibuat', 'success'); renderDashboard();
};

function hapusKantongTabungan(id) {
  const s = getStore(); s.tabungan = s.tabungan.filter(g => g.id !== id); setStore(s); renderDashboard();
}

// LOGIKA TUTUP BUKU
function bukaModalClosing() {
  const store = getStore();
  const bln = +document.getElementById('filter-bulan').value, thn = +document.getElementById('filter-tahun').value;
  const trx = store.transaksi.filter(t => { const d = new Date(t.tanggal); return d.getMonth() === bln && d.getFullYear() === thn; });
  const sisa = trx.reduce((acc, t) => acc + (t.tipe === 'masuk' ? +t.nominal : -t.nominal), 0);
  if (sisa <= 0) return;

  sisaClosing = sisa;
  document.getElementById('closing-modal-periode').textContent = `${BULAN[bln]} ${thn}`;
  document.getElementById('closing-modal-nominal').textContent = rp(sisa);
  document.getElementById('closing-split-goals-list').innerHTML = store.tabungan.map(g => `
    <div class="split-goal-row"><span>${g.nama}</span>
      <div class="split-input-group">
        <input type="number" id="split-goal-${g.id}" data-tabungan-id="${g.id}" min="0" value="0" oninput="hitungUlangSplitAlokasi()" class="closing-alloc-input rp-input">
        <button type="button" onclick="isikanSisaKeInput('split-goal-${g.id}')" class="btn-plus-sisa">+ Sisa</button>
      </div>
    </div>`).join('');

  document.getElementById('closing-rollover-input').value = '0';
  hitungUlangSplitAlokasi();
  document.getElementById('modal-closing').classList.remove('hidden');
}

function hitungUlangSplitAlokasi() {
  let teralokasi = 0;
  document.querySelectorAll('.closing-alloc-input').forEach(i => teralokasi += +i.value || 0);
  const sisa = sisaClosing - teralokasi;
  document.getElementById('closing-total-allocated').textContent = rp(teralokasi);
  document.getElementById('closing-unallocated-amount').textContent = rp(sisa);
  document.getElementById('btn-submit-closing').disabled = (sisa !== 0);
}

function isikanSisaKeInput(id) {
  let lain = 0;
  document.querySelectorAll('.closing-alloc-input').forEach(i => { if (i.id !== id) lain += +i.value || 0; });
  document.getElementById(id).value = Math.max(0, sisaClosing - lain);
  hitungUlangSplitAlokasi();
}

function bagiRataAlokasi() {
  const inputs = document.querySelectorAll('.closing-alloc-input');
  const bg = Math.floor(sisaClosing / inputs.length);
  inputs.forEach((i, idx) => i.value = idx === 0 ? bg + (sisaClosing % inputs.length) : bg);
  hitungUlangSplitAlokasi();
}

function resetSemuaAlokasi() {
  document.querySelectorAll('.closing-alloc-input').forEach(i => i.value = '0');
  hitungUlangSplitAlokasi();
}

document.getElementById('form-closing').onsubmit = function(e) {
  e.preventDefault();
  const store = getStore();
  const bln = +document.getElementById('filter-bulan').value, thn = +document.getElementById('filter-tahun').value;

  document.querySelectorAll('#closing-split-goals-list input').forEach(inp => {
    const tbg = store.tabungan.find(g => g.id === inp.dataset.tabunganId);
    if (tbg) tbg.terkumpul += +inp.value || 0;
  });

  const roll = +document.getElementById('closing-rollover-input').value || 0;
  if (roll > 0) {
    let blnDepan = bln + 1, thnDepan = thn;
    if (blnDepan > 11) { blnDepan = 0; thnDepan += 1; }
    const strBln = String(blnDepan + 1).padStart(2, '0');

    store.transaksi.push({
      id: 'roll-' + Date.now(), 
      tipe: 'masuk', 
      kategori: 'Rollover Bulan Lalu', 
      nominal: roll,
      tanggal: `${thnDepan}-${strBln}-01`, 
      keterangan: `Rollover dari ${BULAN[bln]} ${thn}`
    });
  }

  store.tutupBuku.push({ bulan: bln, tahun: thn, sisaSaldo: sisaClosing });
  setStore(store); tutupModal('modal-closing'); toast('Tutup buku berhasil', 'success'); renderDashboard();
};

window.onload = function() {
  initTheme();
  const now = new Date();
  document.getElementById('filter-bulan').value = String(now.getMonth());
  document.getElementById('filter-tahun').value = String(now.getFullYear());
  renderDashboard();
};