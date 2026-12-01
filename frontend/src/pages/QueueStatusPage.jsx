import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock3, Headphones, LoaderCircle, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { api, getApiError } from "../services/api.js";
import { socket } from "../services/socket.js";

const skdUrl = "https://skd.bps.go.id/skd/s/1809";

export default function QueueStatusPage() {
  const { kodeUnik } = useParams();
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const fetchStatus = useCallback(async () => {
    try {
      const { data } = await api.get(`/kunjungan/status/${encodeURIComponent(kodeUnik)}`);
      setQueue(data.data);
      setError("");
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }, [kodeUnik]);

  useEffect(() => {
    fetchStatus();
    const timer = window.setInterval(fetchStatus, 5000);
    const onStatus = (update) => {
      if (update.kode_unik === kodeUnik) fetchStatus();
    };
    socket.connect();
    socket.on("status_diperbarui", onStatus);
    return () => {
      window.clearInterval(timer);
      socket.off("status_diperbarui", onStatus);
      socket.disconnect();
    };
  }, [fetchStatus, kodeUnik]);

  const completed = queue?.status_antrean === "selesai";
  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        {error && !queue && (
          <section className="rounded-3xl bg-white p-8 text-center shadow-card">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600"><RefreshCw size={24} /></div>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">Antrean belum dapat dimuat</h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <button onClick={fetchStatus} className="button-primary mt-6">Coba lagi</button>
          </section>
        )}
        {!queue && !error && (
          <div className="flex items-center justify-center gap-3 py-24 text-sm font-medium text-slate-500">
            <LoaderCircle className="animate-spin text-bps" /> Memuat status antrean...
          </div>
        )}
        {queue && (completed ? (
          <section className="overflow-hidden rounded-3xl bg-white text-center shadow-card">
            <div className="bg-gradient-to-br from-bps to-blue-700 px-6 py-10 text-white sm:px-10">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/15"><CheckCircle2 size={34} /></div>
              <p className="mt-5 text-sm font-bold uppercase tracking-[0.16em] text-blue-100">Layanan selesai</p>
              <h1 className="mt-2 text-3xl font-black">Terima kasih, {queue.nama}!</h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-blue-100">Terima kasih telah berkunjung ke PST BPS Kabupaten Pesawaran. Semoga layanan kami bermanfaat.</p>
            </div>
            <div className="px-6 py-8 sm:px-10">
              <p className="text-sm font-semibold text-slate-700">Bantu kami meningkatkan kualitas pelayanan</p>
              <p className="mt-1 text-sm text-slate-500">Pindai QR atau klik tombol berikut untuk mengisi Survei Kebutuhan Data.</p>
              <div className="my-5 inline-block rounded-2xl border border-slate-100 p-3"><QRCodeSVG value={skdUrl} size={160} level="H" includeMargin /></div>
              <a className="button-primary mx-auto flex w-full max-w-sm" href={skdUrl} target="_blank" rel="noreferrer">Isi Survei Kebutuhan Data</a>
              <Link to="/" className="mt-5 inline-block text-sm font-semibold text-bps hover:underline">Kembali ke halaman utama</Link>
            </div>
          </section>
        ) : (
          <section className="overflow-hidden rounded-3xl bg-white shadow-card">
            <div className="bg-gradient-to-br from-bps to-blue-700 px-6 py-8 text-white sm:px-10">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-100"><Headphones size={17} /> Antrean Pelayanan PST</div>
              <h1 className="mt-5 text-2xl font-extrabold">Halo, {queue.nama}</h1>
              <p className="mt-1 text-sm text-blue-100">Nomor antrean Anda sudah terdaftar.</p>
              <div className="mt-7 rounded-2xl bg-white px-5 py-5 text-center text-slate-900">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Nomor antrean Anda</p>
                <p className="mt-1 text-6xl font-black tracking-tight text-bps sm:text-7xl">{queue.nomor_antrean}</p>
              </div>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Sedang dilayani</p>
                <p className="mt-3 text-3xl font-black text-slate-900">{queue.nomor_sedang_dilayani || "—"}</p>
                <p className="mt-1 text-sm text-slate-500">{queue.nomor_sedang_dilayani ? "Silakan tunggu giliran Anda." : "Belum ada antrean yang dipanggil."}</p>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-bps">Antrean di depan Anda</p>
                <p className="mt-3 text-3xl font-black text-bps">{queue.status_antrean === "dilayani" ? "Giliran Anda" : queue.antrean_di_depan}</p>
                <p className="mt-1 text-sm text-slate-500">{queue.status_antrean === "dilayani" ? "Petugas sedang melayani Anda." : "pengunjung menunggu"}</p>
              </div>
            </div>
            <div className="mx-6 mb-6 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 sm:mx-8 sm:mb-8">
              <Clock3 size={18} className="mt-0.5 shrink-0" />
              <p>Status diperbarui otomatis. Mohon tetap berada di area layanan saat nomor antrean Anda dipanggil.</p>
            </div>
            <p className="pb-6 text-center text-xs text-slate-400">{lastUpdated ? `Diperbarui ${lastUpdated.toLocaleTimeString("id-ID")}` : "Menunggu pembaruan"}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
