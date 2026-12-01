import { useState } from "react";
import { ArrowRight, ClipboardList, Clock3, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { api, getApiError } from "../services/api.js";

const educationOptions = ["SD/Sederajat", "SMP/Sederajat", "SMA/SMK/Sederajat", "D1/D2/D3", "D4/S1", "S2", "S3"];
const occupationOptions = ["Pelajar/Mahasiswa", "PNS/TNI/Polri", "Pegawai BUMN/BUMD", "Pegawai Swasta", "Wiraswasta", "Peneliti/Dosen", "Lainnya"];
const purposeOptions = ["Permintaan Data Statistik", "Konsultasi Statistik", "Rekomendasi Kegiatan Statistik", "Perpustakaan / Baca di Tempat", "Lainnya"];
const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function SelectField({ label, name, value, onChange, options, required = true }) {
  return (
    <label className="block">
      <span className="field-label">{label}{required && <span className="text-rose-500"> *</span>}</span>
      <select className="field-input" name={name} value={value} onChange={onChange} required>
        <option value="" disabled>Pilih {label.toLowerCase()}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default function GuestFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nama: "", email: "", no_hp: "", pendidikan_tertinggi: "", pekerjaan_utama: "",
    asal_instansi: "", tanggal_kedatangan: localDate(), tujuan_kedatangan: "", detail_keperluan: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/kunjungan", form);
      navigate(`/antrean/${data.data.kode_unik}`);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-12">
        <section className="flex flex-col justify-center">
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-bps">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Pelayanan Statistik Terpadu
          </div>
          <h1 className="max-w-xl text-3xl font-black leading-tight text-slate-950 sm:text-4xl">
            Selamat datang di <span className="text-bps">PST BPS Pesawaran</span>
          </h1>
          <p className="mt-4 max-w-lg leading-7 text-slate-600">
            Silakan isi buku tamu untuk mendapatkan nomor antrean layanan. Petugas kami siap membantu kebutuhan data statistik Anda.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <span className="rounded-xl bg-blue-50 p-2.5 text-bps"><ClipboardList size={20} /></span>
              <div><p className="font-bold text-slate-800">Mudah dan cepat</p><p className="mt-1 text-sm text-slate-500">Isi data kunjungan, antrean Anda langsung tercatat.</p></div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600"><Clock3 size={20} /></span>
              <div><p className="font-bold text-slate-800">Pantau antrean</p><p className="mt-1 text-sm text-slate-500">Lihat pembaruan status layanan secara langsung.</p></div>
            </div>
            <div className="hidden items-start gap-3 rounded-2xl bg-white p-4 shadow-sm lg:flex">
              <span className="rounded-xl bg-violet-50 p-2.5 text-violet-600"><ShieldCheck size={20} /></span>
              <div><p className="font-bold text-slate-800">Data terlindungi</p><p className="mt-1 text-sm text-slate-500">Informasi digunakan untuk keperluan pelayanan PST.</p></div>
            </div>
          </div>
          <Link to="/admin/login" className="mt-8 w-fit text-xs font-medium text-slate-400 hover:text-bps">Masuk sebagai petugas</Link>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-card sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-bps">Buku Tamu Digital</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">Data kunjungan</h2>
            <p className="mt-1 text-sm text-slate-500">Lengkapi formulir berikut untuk mengambil nomor antrean.</p>
          </div>
          {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="field-label">Nama lengkap <span className="text-rose-500">*</span></span>
              <input className="field-input" name="nama" autoComplete="name" value={form.nama} onChange={handleChange} placeholder="Nama sesuai identitas" maxLength={150} required />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Email <span className="text-rose-500">*</span></span>
                <input className="field-input" type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} placeholder="nama@email.com" maxLength={254} required />
              </label>
              <label className="block">
                <span className="field-label">No. HP <span className="text-rose-500">*</span></span>
                <input className="field-input" type="tel" name="no_hp" autoComplete="tel" value={form.no_hp} onChange={handleChange} placeholder="08xxxxxxxxxx" maxLength={30} required />
              </label>
              <SelectField label="Pendidikan tertinggi" name="pendidikan_tertinggi" value={form.pendidikan_tertinggi} onChange={handleChange} options={educationOptions} />
              <SelectField label="Pekerjaan utama" name="pekerjaan_utama" value={form.pekerjaan_utama} onChange={handleChange} options={occupationOptions} />
            </div>
            <label className="block">
              <span className="field-label">Asal instansi <span className="text-rose-500">*</span></span>
              <input className="field-input" name="asal_instansi" value={form.asal_instansi} onChange={handleChange} placeholder="Nama instansi, sekolah, atau umum" maxLength={200} required />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Tanggal kedatangan <span className="text-rose-500">*</span></span>
                <input className="field-input" type="date" name="tanggal_kedatangan" value={form.tanggal_kedatangan} onChange={handleChange} required />
              </label>
              <SelectField label="Tujuan kedatangan" name="tujuan_kedatangan" value={form.tujuan_kedatangan} onChange={handleChange} options={purposeOptions} />
            </div>
            <label className="block">
              <span className="field-label">Detail keperluan <span className="font-normal text-slate-400">(opsional)</span></span>
              <textarea className="field-input min-h-24 resize-y" name="detail_keperluan" value={form.detail_keperluan} onChange={handleChange} placeholder="Ceritakan data atau layanan yang Anda butuhkan..." maxLength={2000} />
            </label>
            <button type="submit" className="button-primary w-full" disabled={submitting}>
              {submitting ? "Menyimpan data..." : <>Daftar dan ambil antrean <ArrowRight size={17} /></>}
            </button>
            <p className="text-center text-xs leading-5 text-slate-400">Dengan mengirim formulir ini, Anda menyetujui data digunakan untuk pelayanan PST.</p>
          </form>
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-400">© {new Date().getFullYear()} BPS Kabupaten Pesawaran</footer>
    </div>
  );
}
