import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock3,
  Expand,
  LoaderCircle,
  Monitor,
  Radio,
  RefreshCw,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, getApiError } from "../services/api.js";
import { socket } from "../services/socket.js";

const femaleVoiceName = /\b(female|woman|zira|gadis|samantha|victoria|karen|moira|tessa|serena|susan|aria|jenny|swara)\b/i;

function formatDate(date) {
  return date ? new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }) : "Pelayanan hari ini";
}

export default function QueueMonitorPage() {
  const [monitor, setMonitor] = useState(null);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundNotice, setSoundNotice] = useState("");
  const [now, setNow] = useState(new Date());
  const [socketConnected, setSocketConnected] = useState(false);
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const soundEnabledRef = useRef(false);
  const lastCalledRef = useRef(undefined);

  const speak = useCallback((message) => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setSoundNotice("Browser ini tidak mendukung pengumuman suara.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "id-ID";
    utterance.rate = 0.9;
    utterance.volume = 1;
    const voices = window.speechSynthesis.getVoices();
    const indonesianVoice = (voice) => voice.lang.toLowerCase().startsWith("id");
    const selectedVoice = voices.find(
      (voice) => indonesianVoice(voice) && femaleVoiceName.test(voice.name),
    ) || voices.find((voice) => femaleVoiceName.test(voice.name))
      || voices.find(indonesianVoice);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang || "id-ID";
    }
    window.speechSynthesis.speak(utterance);
  }, []);

  const loadMonitor = useCallback(async () => {
    try {
      const { data } = await api.get("/kunjungan/monitor");
      const nextMonitor = data.data;
      const previousCall = lastCalledRef.current;
      if (
        previousCall !== undefined
        && nextMonitor.sedang_dilayani
        && nextMonitor.sedang_dilayani !== previousCall
        && soundEnabledRef.current
      ) {
        const match = /^([A-Z]+)-(\d+)$/.exec(nextMonitor.sedang_dilayani);
        const digits = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];
        const spokenNumber = match
          ? `${match[1].split("").join(" ")}, ${[...match[2]].map((digit) => digits[Number(digit)]).join(" ")}`
          : nextMonitor.sedang_dilayani;
        speak(`Nomor antrean ${spokenNumber}. Silakan menuju meja pelayanan.`);
      }
      lastCalledRef.current = nextMonitor.sedang_dilayani;
      setMonitor(nextMonitor);
      setError("");
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }, [speak]);

  useEffect(() => {
    loadMonitor();
    const pollTimer = window.setInterval(loadMonitor, 5000);
    const clockTimer = window.setInterval(() => setNow(new Date()), 1000);
    const refresh = () => loadMonitor();
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    socket.on("antrean_baru", refresh);
    socket.on("status_diperbarui", refresh);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    return () => {
      window.clearInterval(pollTimer);
      window.clearInterval(clockTimer);
      socket.off("antrean_baru", refresh);
      socket.off("status_diperbarui", refresh);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [loadMonitor]);

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setError("Mode layar penuh tidak tersedia di browser ini.");
    }
  };

  const toggleSound = () => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setSoundNotice("Browser ini tidak mendukung pengumuman suara.");
      return;
    }

    const enabled = !soundEnabledRef.current;
    soundEnabledRef.current = enabled;
    setSoundEnabled(enabled);
    if (enabled) {
      setSoundNotice("Suara aktif. Nomor antrean baru akan diumumkan.");
      speak("Notifikasi suara antrean aktif.");
    } else {
      window.speechSynthesis.cancel();
      setSoundNotice("Pengumuman suara dinonaktifkan.");
    }
  };

  const summary = monitor?.ringkasan;

  return (
    <main className="min-h-screen overflow-hidden bg-[#071b35] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(0,84,158,0.42),transparent_45%),radial-gradient(ellipse_at_100%_100%,rgba(0,84,158,0.25),transparent_40%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-[1800px] flex-col px-5 py-5 sm:px-8 sm:py-7 lg:px-12 lg:py-8">
        <header className="flex items-center justify-between gap-5 border-b border-white/10 pb-5 sm:pb-7">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl font-black text-bps shadow-lg sm:h-14 sm:w-14">B</div>
            <div>
              <p className="text-sm font-extrabold sm:text-lg">BPS Kabupaten Pesawaran</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200 sm:text-xs">Pelayanan Statistik Terpadu</p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-blue-100">{formatDate(monitor?.tanggal)}</p>
              <p className="mt-1 text-2xl font-black tabular-nums tracking-wide">{now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-blue-100 md:flex">
              <span className={`h-2 w-2 rounded-full ${socketConnected ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`} />
              {socketConnected ? "Terhubung" : "Memperbarui"}
            </div>
            <button
              onClick={toggleSound}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-blue-100 transition hover:bg-white/10"
              aria-label={soundEnabled ? "Nonaktifkan suara antrean" : "Aktifkan suara antrean"}
              title={soundEnabled ? "Nonaktifkan suara antrean" : "Aktifkan suara antrean"}
            >
              {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
              <span className="hidden text-xs font-semibold lg:inline">
                {soundEnabled ? "Suara aktif" : "Aktifkan suara"}
              </span>
            </button>
            <button
              onClick={toggleFullscreen}
              className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 bg-white/5 text-blue-100 transition hover:bg-white/10"
              aria-label={fullscreen ? "Keluar dari layar penuh" : "Tampilkan layar penuh"}
              title={fullscreen ? "Keluar dari layar penuh" : "Tampilkan layar penuh"}
            >
              <Expand size={19} />
            </button>
          </div>
        </header>

        <div className="mb-5 mt-5 flex items-center justify-between sm:hidden">
          <p className="text-xs font-semibold text-blue-200">{formatDate(monitor?.tanggal)}</p>
          <p className="text-lg font-black tabular-nums">{now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
        </div>

        {soundNotice && (
          <p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-blue-100/80">
            {soundNotice}
          </p>
        )}

        <section className="my-auto py-3 sm:py-8">
          <div className="mb-5 flex items-end justify-between gap-4 sm:mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-300 sm:text-sm">Informasi antrean</p>
              <h1 className="mt-2 text-2xl font-black sm:text-4xl lg:text-5xl">Nomor antrean layanan</h1>
              <p className="mt-2 text-sm text-blue-100/70 sm:text-base">Mohon perhatikan nomor yang sedang dipanggil.</p>
            </div>
            <div className="hidden items-center gap-2 text-xs font-medium text-blue-100/60 sm:flex">
              <RefreshCw size={14} /> Pembaruan otomatis
            </div>
          </div>

          {error && !monitor && (
            <div role="alert" className="rounded-3xl border border-rose-300/20 bg-rose-400/10 p-8 text-center">
              <p className="text-lg font-bold text-rose-100">Tidak dapat memuat antrean</p>
              <p className="mt-2 text-sm text-rose-100/70">{error}</p>
              <button onClick={loadMonitor} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-bps">
                <RefreshCw size={16} /> Coba lagi
              </button>
            </div>
          )}

          {!monitor && !error && (
            <div className="flex min-h-72 items-center justify-center gap-3 text-blue-100/70">
              <LoaderCircle className="animate-spin" /> Memuat informasi antrean...
            </div>
          )}

          {monitor && (
            <>
              {error && <p role="alert" className="mb-4 rounded-xl bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{error} Menampilkan data terakhir yang berhasil dimuat.</p>}
              <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr] lg:gap-7">
                <section className="relative flex min-h-[300px] flex-col justify-center overflow-hidden rounded-[2rem] border border-cyan-200/20 bg-gradient-to-br from-[#07599f] via-[#064984] to-[#07396b] p-6 shadow-[0_30px_90px_rgba(0,0,0,0.25)] sm:min-h-[380px] sm:p-10 lg:min-h-[470px] lg:p-14">
                  <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
                  <div className="pointer-events-none absolute -right-8 -top-16 h-56 w-56 rounded-full border border-white/10" />
                  <div className="relative">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-100 sm:text-xs">
                      <Radio size={14} className={monitor.sedang_dilayani ? "animate-pulse" : ""} />
                      {monitor.sedang_dilayani ? "Sedang dipanggil" : "Menunggu panggilan"}
                    </div>
                    <p className="mt-7 text-sm font-semibold text-blue-100 sm:text-lg">Nomor antrean</p>
                    <p className="mt-1 text-[clamp(5rem,15vw,11rem)] font-black leading-none tracking-[-0.06em] text-white drop-shadow-lg">
                      {monitor.sedang_dilayani || "—"}
                    </p>
                    <div className="mt-7 flex items-center gap-3 text-sm text-blue-100/80 sm:text-base">
                      {monitor.sedang_dilayani
                        ? <><Activity size={18} className="text-cyan-300" /> Silakan menuju meja pelayanan</>
                        : <><Clock3 size={18} className="text-cyan-300" /> Petugas akan segera memanggil antrean</>}
                    </div>
                  </div>
                  <div className="pointer-events-none absolute bottom-0 right-0 h-40 w-40 translate-x-1/4 translate-y-1/4 rounded-full bg-cyan-300/10 blur-2xl sm:h-64 sm:w-64" />
                </section>

                <section className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm sm:p-7 lg:p-8">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Antrean berikutnya</p>
                      <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Mohon bersiap</h2>
                    </div>
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-cyan-200"><Users size={20} /></div>
                  </div>
                  <div className="mt-5 space-y-3">
                    {monitor.berikutnya.length > 0 ? monitor.berikutnya.map((nomor, index) => (
                      <div key={nomor} className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 ${index === 0 ? "border-cyan-200/30 bg-cyan-300/10" : "border-white/10 bg-white/[0.04]"}`}>
                        <div className="flex items-center gap-3">
                          <span className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-black ${index === 0 ? "bg-cyan-300 text-[#07396b]" : "bg-white/10 text-blue-100"}`}>{String(index + 1).padStart(2, "0")}</span>
                          <span className={`text-xs font-semibold ${index === 0 ? "text-cyan-100" : "text-blue-100/60"}`}>{index === 0 ? "Berikutnya" : "Dalam antrean"}</span>
                        </div>
                        <span className={`text-2xl font-black tabular-nums sm:text-3xl ${index === 0 ? "text-cyan-200" : "text-white"}`}>{nomor}</span>
                      </div>
                    )) : (
                      <div className="grid min-h-36 place-items-center rounded-2xl border border-dashed border-white/15 px-4 text-center">
                        <div>
                          <CheckCircle2 size={26} className="mx-auto text-emerald-300" />
                          <p className="mt-3 font-semibold text-blue-100">Belum ada antrean berikutnya</p>
                          <p className="mt-1 text-xs text-blue-100/50">Nomor antrean baru akan tampil di sini.</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-blue-100/60">
                    <span>{monitor.berikutnya.length} nomor ditampilkan</span>
                    <span>{summary?.menunggu ?? 0} masih menunggu</span>
                  </div>
                </section>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:grid-cols-3 sm:gap-4">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 sm:px-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300/10 text-cyan-200"><Users size={18} /></span>
                  <div><p className="text-[10px] font-semibold text-blue-100/60 sm:text-xs">Pengunjung hari ini</p><p className="mt-0.5 text-xl font-black">{summary?.total ?? 0}</p></div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 sm:px-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-300/10 text-amber-200"><Clock3 size={18} /></span>
                  <div><p className="text-[10px] font-semibold text-blue-100/60 sm:text-xs">Menunggu</p><p className="mt-0.5 text-xl font-black">{summary?.menunggu ?? 0}</p></div>
                </div>
                <div className="col-span-2 flex items-center justify-center gap-2 text-center text-[10px] text-blue-100/45 sm:col-span-1 sm:justify-end sm:text-xs">
                  <Monitor size={14} /> Informasi antrean diperbarui otomatis
                </div>
              </div>
            </>
          )}
        </section>

        <footer className="flex items-center justify-between border-t border-white/10 pt-4 text-[10px] text-blue-100/40 sm:pt-5 sm:text-xs">
          <span>BPS Kabupaten Pesawaran · Pelayanan Statistik Terpadu</span>
          <span className="hidden sm:inline">Mohon perhatikan panggilan nomor antrean</span>
        </footer>
      </div>
    </main>
  );
}
