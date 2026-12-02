import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Monitor,
  RefreshCw,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar.jsx";
import { api, getApiError } from "../../services/api.js";

const cards = [
  { key: "total", label: "Total pengunjung", icon: Users, tone: "bg-blue-50 text-bps" },
  { key: "menunggu", label: "Menunggu", icon: Clock3, tone: "bg-amber-50 text-amber-600" },
  { key: "dilayani", label: "Sedang dilayani", icon: Activity, tone: "bg-violet-50 text-violet-600" },
  { key: "selesai", label: "Selesai", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600" },
];

export default function BerandaPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/dashboard");
      setDashboard(data.data);
      setError("");
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = window.setInterval(loadDashboard, 15000);
    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar admin />
      <main className="admin-main px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-bps">Panel administrator</p>
              <h1 className="mt-2 text-3xl font-black text-slate-950">Beranda</h1>
              <p className="mt-2 text-sm text-slate-500">
                Ringkasan Pelayanan Statistik Terpadu hari ini ·{" "}
                {new Date().toLocaleDateString("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            <button onClick={loadDashboard} className="button-secondary w-fit">
              <RefreshCw size={16} /> Muat ulang
            </button>
          </div>

          {error && (
            <div role="alert" className="mt-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <span>{error}</span>
              <button onClick={loadDashboard} className="font-bold underline">Coba lagi</button>
            </div>
          )}

          <section aria-label="Ringkasan kunjungan hari ini" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ key, label, icon: Icon, tone }) => (
              <article key={key} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">{label}</p>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span>
                </div>
                <p className="mt-4 text-3xl font-black text-slate-900">
                  {dashboard?.summary?.[key] ?? (error ? "—" : <LoaderCircle size={24} className="animate-spin text-slate-400" />)}
                </p>
              </article>
            ))}
          </section>

          <section className="mt-7 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
            <article className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-bps">Layanan hari ini</p>
              <h2 className="mt-2 text-xl font-extrabold text-slate-900">Selamat datang di panel PST</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Pantau aktivitas kunjungan, panggil pengunjung sesuai urutan antrean,
                dan perbarui status pelayanan dari menu Kelola Antrean.
              </p>
              <Link to="/admin/antrean" className="button-primary mt-6 w-fit">
                Buka Kelola Antrean <ArrowRight size={17} />
              </Link>
            </article>
            <article className="rounded-2xl border border-blue-100 bg-blue-50 p-6 sm:p-8">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-white text-bps"><Monitor size={20} /></div>
              <h2 className="mt-4 font-extrabold text-slate-900">Monitor antrean</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Tampilkan nomor yang sedang dilayani dan antrean berikutnya di layar ruang tunggu.
              </p>
              <a href="/monitor" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-bps hover:underline">
                Buka tampilan monitor <ArrowRight size={16} />
              </a>
            </article>
          </section>
        </div>
      </main>
    </div>
  );
}
