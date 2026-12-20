
const $ = id => document.getElementById(id);

let vouchers = JSON.parse(
    localStorage.getItem('netvoucher_data') || '[]'
);

// Menyimpan data voucher
function save() {
    localStorage.setItem(
        'netvoucher_data',
        JSON.stringify(vouchers)
    );

    render();
}

// Menentukan status voucher
function status(v) {
    if (v.used) return 'Digunakan';

    if (Date.now() > v.expires) {
        return 'Kedaluwarsa';
    }

    return 'Tersedia';
}

// Membuat kode voucher otomatis
function makeCode() {
    return 'NV-' +
        Math.random().toString(36).slice(2, 6).toUpperCase() +
        '-' +
        Math.random().toString(36).slice(2, 6).toUpperCase();
}

// Menampilkan data voucher
function render() {
    const counts = {
        Tersedia: 0,
        Digunakan: 0,
        Kedaluwarsa: 0
    };

    vouchers.forEach(v => {
        counts[status(v)]++;
    });

    $('total').textContent = vouchers.length;
    $('available').textContent = counts.Tersedia;
    $('used').textContent = counts.Digunakan;
    $('expired').textContent = counts.Kedaluwarsa;

    const q = $('search').value.toLowerCase();
    const f = $('filter').value;

    const list = vouchers.filter(v =>
        v.code.toLowerCase().includes(q) &&
        (f === 'all' || status(v) === f)
    );

    $('rows').innerHTML = list.map(v => {
        const s = status(v);

        const cls = s === 'Tersedia'
            ? 'available'
            : s === 'Digunakan'
                ? 'used'
                : 'expired';

        return `
        <tr>
            <td class="code">${v.code}</td>
            <td>${v.quota}</td>
            <td>${v.duration} hari</td>
            <td>${v.speed}</td>
            <td><span class="tag ${cls}">${s}</span></td>
            <td>
                <div class="actions">
                    <button class="mini"
                        onclick="copyCode('${v.code}')">
                        Salin
                    </button>

                    ${!v.used && s !== 'Kedaluwarsa'
                        ? `<button class="mini"
                            onclick="markUsed('${v.code}')">
                            Pakai
                           </button>`
                        : ''}

                    <button class="mini danger"
                        onclick="removeVoucher('${v.code}')">
                        Hapus
                    </button>
                </div>
            </td>
        </tr>`;
    }).join('');

    $('empty').style.display =
        list.length ? 'none' : 'block';
}

// Membuat voucher baru
$('voucherForm').addEventListener('submit', e => {
    e.preventDefault();

    const n = Number($('quantity').value);

    if (!Number.isInteger(n) || n < 1 || n > 50) {
        alert('Jumlah voucher harus 1 sampai 50.');
        return;
    }

    for (let i = 0; i < n; i++) {
        const now = Date.now();
        const duration = Number($('duration').value);

        vouchers.unshift({
            code: makeCode(),
            quota: $('quota').value,
            duration: duration,
            speed: $('speed').value,
            created: now,
            expires: now + duration * 86400000,
            used: false
        });
    }

    save();
});

// Menyalin kode voucher
function copyCode(code) {
    navigator.clipboard.writeText(code)
        .then(() => alert('Kode berhasil disalin: ' + code))
        .catch(() => alert('Kode voucher: ' + code));
}

// Mengubah status menjadi digunakan
function markUsed(code) {
    const v = vouchers.find(x => x.code === code);

    if (v) {
        v.used = true;
        save();
    }
}

// Menghapus voucher
function removeVoucher(code) {
    if (confirm('Hapus voucher ' + code + '?')) {
        vouchers = vouchers.filter(x => x.code !== code);
        save();
    }
}

// Pencarian dan filter
$('search').addEventListener('input', render);
$('filter').addEventListener('change', render);

// Mengunduh data voucher ke CSV
$('export').addEventListener('click', () => {
    if (!vouchers.length) {
        alert('Belum ada data voucher.');
        return;
    }

    const lines = [
        ['Kode', 'Kuota', 'Masa Aktif', 'Kecepatan', 'Status'],
        ...vouchers.map(v => [
            v.code,
            v.quota,
            v.duration + ' hari',
            v.speed,
            status(v)
        ])
    ];

    const csv = lines.map(row =>
        row.map(x => '"' + String(x).replaceAll('"', '""') + '"')
            .join(',')
    ).join('\n');

    const a = document.createElement('a');

    a.href = URL.createObjectURL(
        new Blob([csv], { type: 'text/csv' })
    );

    a.download = 'data-voucher-netvoucher.csv';
    a.click();

    URL.revokeObjectURL(a.href);
});

// Menampilkan data saat aplikasi dibuka
render();
