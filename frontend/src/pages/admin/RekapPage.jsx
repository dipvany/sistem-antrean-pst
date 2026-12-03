import { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, LoaderCircle, QrCode, Search } from "lucide-react";
import Navbar from "../../components/Navbar.jsx";
import QrModal from "../../components/QrModal.jsx";
import { api, getApiError } from "../../services/api.js";

const purposeOptions = ["Permintaan Data Statistik", "Konsultasi Statistik", "Rekomendasi Kegiatan Statistik", "Perpustakaan / Baca di Tempat", "Lainnya"];
const columns = [
  ["Nomor Antrean", "nomor_antrean"], ["Nama", "nama"], ["Email", "email"], ["No. HP", "no_hp"],
  ["Pendidikan", "pendidikan_tertinggi"], ["Pekerjaan", "pekerjaan_utama"], ["Asal Instansi", "asal_instansi"],
  ["Tanggal Kedatangan", "tanggal_kedatangan"], ["Tujuan", "tujuan_kedatangan"],
  ["Detail Keperluan", "detail_keperluan"], ["Status", "status_antrean"], ["Waktu Daftar", "waktu_daftar"],
];
const escapeSpreadsheetText = (value) => {
  if (typeof value !== "string") return value ?? "";
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
};

function formatArrivalDate(value) {
  let datePart;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    datePart = [
      value.getUTCFullYear(),
      String(value.getUTCMonth() + 1).padStart(2, "0"),
      String(value.getUTCDate()).padStart(2, "0"),
    ].join("-");
  } else if (typeof value === "string") {
    datePart = /^(\d{4}-\d{2}-\d{2})/.exec(value)?.[1];
  }

  if (!datePart) return "—";
  const [year, month, day] = datePart.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) || date.getFullYear() !== year
    || date.getMonth() !== month - 1 || date.getDate() !== day
    ? "—"
    : date.toLocaleDateString("id-ID");
}

export default function RekapPage() {
  const [filters, setFilters] = useState({ tanggal_awal: "", tanggal_akhir: "", tujuan_kedatangan: "", q: "" });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState("");
  const [qrOpen, setQrOpen] = useState(false);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/rekap", { params: { ...appliedFilters, page, limit: 20 } });
      setResult(data.data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => { loadPage(); }, [loadPage]);

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const exportData = async (bookType) => {
    setExporting(bookType);
    setError("");
    try {
      const first = await api.get("/admin/rekap", { params: { ...appliedFilters, page: 1, limit: 100 } });
      const { kunjungan, pagination } = first.data.data;
      const allRows = [...kunjungan];
      for (let currentPage = 2; currentPage <= pagination.totalPages; currentPage += 1) {
        const { data } = await api.get("/admin/rekap", { params: { ...appliedFilters, page: currentPage, limit: 100 } });
        allRows.push(...data.data.kunjungan);
      }
      const rows = allRows.map((entry) => Object.fromEntries(
        columns.map(([label, key]) => [label, escapeSpreadsheetText(entry[key])]),
      ));
      const date = new Date().toISOString().slice(0, 10);
      const XLSX = await import("@e965/xlsx");
      const sheet = XLSX.utils.json_to_sheet(rows, { header: columns.map(([label]) => label) });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Rekap Pengunjung");
      const extension = bookType === "xlsx" ? "xlsx" : "csv";
      XLSX.writeFile(workbook, `rekap-pengunjung-${date}.${extension}`, { bookType });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setExporting("");
    }
  };

  const entries = result?.kunjungan ?? [];
  const pagination = result?.pagination;

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar admin />
      <main className="admin-main px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-bps">Data kunjungan</p>
            <h1 className="mt-2 text-3xl font-black text-slate-950">Rekap pengunjung</h1>
            <p className="mt-2 text-sm text-slate-500">Filter dan unduh data kunjungan Pelayanan Statistik Terpadu.</p>
          </div>
          <button onClick={() => setQrOpen(true)} className="button-secondary"><QrCode size={17} /> QR buku tamu</button>
        </div>

        <form onSubmit={applyFilters} className="mt-7 grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_1.4fr_auto] lg:items-end">
          <label>
            <span className="field-label">Tanggal awal</span>
            <input className="field-input" type="date" value={filters.tanggal_awal} onChange={(event) => setFilters({ ...filters, tanggal_awal: event.target.value })} />
          </label>
          <label>
            <span className="field-label">Tanggal akhir</span>
            <input className="field-input" type="date" value={filters.tanggal_akhir} onChange={(event) => setFilters({ ...filters, tanggal_akhir: event.target.value })} />
          </label>
          <label>
            <span className="field-label">Tujuan kedatangan</span>
            <select className="field-input" value={filters.tujuan_kedatangan} onChange={(event) => setFilters({ ...filters, tujuan_kedatangan: event.target.value })}>
              <option value="">Semua tujuan</option>
              {purposeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label>
            <span className="field-label">Cari nama / instansi</span>
            <input className="field-input" value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} placeholder="Ketik kata kunci..." />
          </label>
          <button className="button-primary" type="submit"><Search size={16} /> Terapkan</button>
        </form>

        {error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-extrabold text-slate-900">Daftar kunjungan</h2>
              <p className="mt-1 text-sm text-slate-500">{pagination ? `${pagination.total} data ditemukan` : "Memuat data..."}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => exportData("csv")} disabled={Boolean(exporting)} className="button-secondary !px-3 !py-2 text-xs">
                {exporting === "csv" ? <LoaderCircle className="animate-spin" size={15} /> : <Download size={15} />} Export CSV
              </button>
              <button onClick={() => exportData("xlsx")} disabled={Boolean(exporting)} className="button-primary !px-3 !py-2 text-xs">
                {exporting === "xlsx" ? <LoaderCircle className="animate-spin" size={15} /> : <FileSpreadsheet size={15} />} Export Excel
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Tanggal</th><th className="px-5 py-3">Pengunjung</th><th className="px-5 py-3">Instansi</th><th className="px-5 py-3">Tujuan</th><th className="px-5 py-3">Detail keperluan</th><th className="px-5 py-3">Pendidikan / Pekerjaan</th><th className="px-5 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatArrivalDate(item.tanggal_kedatangan)}</td>
                    <td className="px-5 py-4"><p className="font-bold text-slate-800">{item.nama}</p><p className="mt-1 text-xs text-slate-500">{item.nomor_antrean} · {item.email}</p></td>
                    <td className="px-5 py-4 text-slate-600">{item.asal_instansi}</td>
                    <td className="max-w-56 px-5 py-4 text-slate-600">{item.tujuan_kedatangan}</td>
                    <td className="max-w-64 whitespace-pre-wrap px-5 py-4 text-slate-600">{item.detail_keperluan || "—"}</td>
                    <td className="px-5 py-4 text-slate-600"><p>{item.pendidikan_tertinggi}</p><p className="mt-1 text-xs text-slate-500">{item.pekerjaan_utama}</p></td>
                    <td className="px-5 py-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize text-slate-600">{item.status_antrean}</span></td>
                  </tr>
                ))}
                {!loading && entries.length === 0 && <tr><td colSpan="7" className="px-5 py-12 text-center text-slate-500">Tidak ada data yang sesuai dengan filter.</td></tr>}
                {loading && <tr><td colSpan="7" className="px-5 py-12 text-center text-slate-500"><span className="inline-flex items-center gap-2"><LoaderCircle size={17} className="animate-spin" /> Memuat rekap...</span></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm sm:px-6">
            <p className="text-slate-500">Halaman {pagination?.page ?? 1} dari {pagination?.totalPages ?? 1}</p>
            <div className="flex gap-2">
              <button className="button-secondary !px-3 !py-2 text-xs" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Sebelumnya</button>
              <button className="button-secondary !px-3 !py-2 text-xs" disabled={!pagination || page >= pagination.totalPages || loading} onClick={() => setPage((current) => current + 1)}>Berikutnya</button>
            </div>
          </div>
        </section>
        </div>
      </main>
      <QrModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}
