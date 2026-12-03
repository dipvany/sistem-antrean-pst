import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  CheckCircle2,
  CheckSquare2,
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
import pstVideo from "../assets/melihat-lebih-dekat-pst-bps-pesawaran.mp4";
import pstLogo from "../assets/logo-pst.svg";

const femaleVoiceName =
  /\b(female|woman|zira|gadis|samantha|victoria|karen|moira|tessa|serena|susan|aria|jenny|swara)\b/i;
const digitWords = [
  "nol",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
];

function formatDate(date) {
  return date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Pelayanan hari ini";
}

function formatQueueNumberForSpeech(number) {
  const match = /^([A-Z]+)-(\d+)$/.exec(number);
  if (!match) return number;
  const spokenDigits = [...match[2]]
    .map((digit) => digitWords[Number(digit)])
    .join(" ");
  return `${match[1].split("").join(" ")}, ${spokenDigits}`;
}

export default function QueueMonitorPage() {
  const [monitor, setMonitor] = useState(null);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundNotice, setSoundNotice] = useState("");
  const [now, setNow] = useState(new Date());
  const [socketConnected, setSocketConnected] = useState(false);
  const [fullscreen, setFullscreen] = useState(
    Boolean(document.fullscreenElement),
  );
  const soundEnabledRef = useRef(false);
  const lastCalledRef = useRef(undefined);

  const speak = useCallback((message) => {
    if (
      !("speechSynthesis" in window) ||
      !("SpeechSynthesisUtterance" in window)
    ) {
      setSoundNotice("Browser ini tidak mendukung pengumuman suara.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "id-ID";
    utterance.rate = 0.9;
    utterance.volume = 1;
    const voices = window.speechSynthesis.getVoices();
    const indonesianVoice = (voice) =>
      voice.lang.toLowerCase().startsWith("id");
    const indonesianVoices = voices.filter(indonesianVoice);
    const googleIndonesianVoices = indonesianVoices.filter((voice) =>
      /\bgoogle\b/i.test(voice.name),
    );
    const selectedVoice =
      googleIndonesianVoices.find((voice) =>
        femaleVoiceName.test(voice.name),
      ) ||
      googleIndonesianVoices[0] ||
      indonesianVoices.find((voice) => femaleVoiceName.test(voice.name)) ||
      indonesianVoices[0];
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang || "id-ID";
      if (googleIndonesianVoices.length === 0) {
        setSoundNotice(
          `Voice Google Bahasa Indonesia tidak tersedia. Menggunakan ${selectedVoice.name}.`,
        );
      }
    } else {
      setSoundNotice(
        "Voice Google Bahasa Indonesia tidak terdeteksi. Pasang voice Google id-ID di perangkat untuk menggunakannya.",
      );
    }
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakQueueNumber = useCallback(
    (number, purpose) => {
      const purposeText = purpose ? ` dengan tujuan ${purpose}` : "";
      speak(
        `Nomor antrean ${formatQueueNumberForSpeech(number)}${purposeText}. Silakan menuju meja pelayanan.`,
      );
    },
    [speak],
  );

  const loadMonitor = useCallback(async () => {
    try {
      const { data } = await api.get("/kunjungan/monitor");
      const nextMonitor = data.data;
      const previousCall = lastCalledRef.current;
      if (
        previousCall !== undefined &&
        nextMonitor.sedang_dilayani &&
        nextMonitor.sedang_dilayani !== previousCall &&
        soundEnabledRef.current
      ) {
        speakQueueNumber(
          nextMonitor.sedang_dilayani,
          nextMonitor.tujuan_sedang_dilayani,
        );
      }
      lastCalledRef.current = nextMonitor.sedang_dilayani;
      setMonitor(nextMonitor);
      setError("");
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }, [speakQueueNumber]);

  useEffect(() => {
    loadMonitor();
    const pollTimer = window.setInterval(loadMonitor, 5000);
    const clockTimer = window.setInterval(() => setNow(new Date()), 1000);
    const refresh = () => loadMonitor();
    const repeatCall = (call) => {
      if (soundEnabledRef.current && call?.nomor_antrean) {
        speakQueueNumber(call.nomor_antrean, call.tujuan_kedatangan);
      }
    };
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    socket.on("antrean_baru", refresh);
    socket.on("status_diperbarui", refresh);
    socket.on("antrean_dipanggil", repeatCall);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    return () => {
      window.clearInterval(pollTimer);
      window.clearInterval(clockTimer);
      socket.off("antrean_baru", refresh);
      socket.off("status_diperbarui", refresh);
      socket.off("antrean_dipanggil", repeatCall);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [loadMonitor, speakQueueNumber]);

  useEffect(() => {
    const updateFullscreen = () =>
      setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", updateFullscreen);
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
    if (
      !("speechSynthesis" in window) ||
      !("SpeechSynthesisUtterance" in window)
    ) {
      setSoundNotice("Browser ini tidak mendukung pengumuman suara.");
      return;
    }

    const enabled = !soundEnabledRef.current;
    soundEnabledRef.current = enabled;
    setSoundEnabled(enabled);
    if (enabled) {
      // setSoundNotice("Suara aktif. Nomor antrean baru akan diumumkan.");
      speak("Notifikasi suara antrean aktif.");
    } else {
      window.speechSynthesis.cancel();
      // setSoundNotice("Pengumuman suara dinonaktifkan.");
    }
  };

  const summary = monitor?.ringkasan;

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      <div className="relative mx-auto flex min-h-screen max-w-[1800px] flex-col px-5 py-5 sm:px-8 sm:py-7 lg:px-12 lg:py-8">
        <header className="flex items-center justify-between gap-5 border-b border-slate-200 pb-5 sm:pb-7">
          <div className="flex items-center gap-3 sm:gap-4">
            <img
              src={pstLogo}
              alt="Logo Pelayanan Statistik Terpadu"
              className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
            />
            <div>
              <p className="text-sm font-extrabold sm:text-lg">
                BPS Kabupaten Pesawaran
              </p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 sm:text-xs">
                Pelayanan Statistik Terpadu
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-500">
                {formatDate(monitor?.tanggal)}
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums tracking-wide text-slate-900">
                {now.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 md:flex">
              <span
                className={`h-2 w-2 rounded-full ${socketConnected ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`}
              />
              {socketConnected ? "Terhubung" : "Memperbarui"}
            </div>
            <button
              onClick={toggleSound}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-600 transition hover:bg-slate-50"
              aria-label={
                soundEnabled
                  ? "Nonaktifkan suara antrean"
                  : "Aktifkan suara antrean"
              }
              title={
                soundEnabled
                  ? "Nonaktifkan suara antrean"
                  : "Aktifkan suara antrean"
              }
            >
              {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
              <span className="hidden text-xs font-semibold lg:inline">
                {soundEnabled ? "Suara aktif" : "Aktifkan suara"}
              </span>
            </button>
            <button
              onClick={toggleFullscreen}
              className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              aria-label={
                fullscreen ? "Keluar dari layar penuh" : "Tampilkan layar penuh"
              }
              title={
                fullscreen ? "Keluar dari layar penuh" : "Tampilkan layar penuh"
              }
            >
              <Expand size={19} />
            </button>
          </div>
        </header>

        <div className="mb-5 mt-5 flex items-center justify-between sm:hidden">
          <p className="text-xs font-semibold text-slate-500">
            {formatDate(monitor?.tanggal)}
          </p>
          <p className="text-lg font-black tabular-nums text-slate-900">
            {now.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        {soundNotice && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600"
          >
            {soundNotice}
          </p>
        )}

        <section className="my-auto py-3 sm:py-8">
          {/* <div className="mb-5 flex items-end justify-between gap-4 sm:mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-bps sm:text-sm">Informasi antrean</p>
              <h1 className="mt-2 text-2xl font-black sm:text-4xl lg:text-5xl">Nomor antrean layanan</h1>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">Mohon perhatikan nomor yang sedang dipanggil.</p>
            </div>
            <div className="hidden items-center gap-2 text-xs font-medium text-slate-500 sm:flex">
              <RefreshCw size={14} /> Pembaruan otomatis
            </div>
          </div> */}

          {error && !monitor && (
            <div
              role="alert"
              className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center"
            >
              <p className="text-lg font-bold text-rose-800">
                Tidak dapat memuat antrean
              </p>
              <p className="mt-2 text-sm text-rose-700">{error}</p>
              <button
                onClick={loadMonitor}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-bps"
              >
                <RefreshCw size={16} /> Coba lagi
              </button>
            </div>
          )}

          {!monitor && !error && (
            <div className="flex min-h-72 items-center justify-center gap-3 text-slate-500">
              <LoaderCircle className="animate-spin" /> Memuat informasi
              antrean...
            </div>
          )}

          {monitor && (
            <>
              {error && (
                <p
                  role="alert"
                  className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  {error} Menampilkan data terakhir yang berhasil dimuat.
                </p>
              )}
              <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:gap-7">
                <div className="flex flex-col gap-5">
                  <section className="relative flex min-h-[280px] flex-col justify-center overflow-hidden rounded-[2rem] border border-cyan-200/20 bg-gradient-to-br from-[#07599f] via-[#064984] to-[#07396b] p-6 shadow-[0_30px_90px_rgba(0,0,0,0.25)] sm:min-h-[320px] sm:p-8 lg:min-h-[340px] lg:p-10">
                    <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
                    <div className="pointer-events-none absolute -right-8 -top-16 h-56 w-56 rounded-full border border-white/10" />
                    <div className="relative">
                      <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-100 sm:text-xs">
                        <Radio
                          size={14}
                          className={
                            monitor.sedang_dilayani ? "animate-pulse" : ""
                          }
                        />
                        {monitor.sedang_dilayani
                          ? "Sedang dipanggil"
                          : "Menunggu panggilan"}
                      </div>
                      <p className="mt-7 text-sm font-semibold text-blue-100 sm:text-lg">
                        Nomor antrean
                      </p>
                      <p className="mt-1 text-[clamp(4rem,9vw,8rem)] font-black leading-none tracking-[-0.06em] text-white drop-shadow-lg">
                        {monitor.sedang_dilayani || "—"}
                      </p>
                      {monitor.sedang_dilayani && monitor.tujuan_sedang_dilayani && (
                        <p className="mt-4 text-sm font-semibold text-cyan-100 sm:text-base">
                          Tujuan: {monitor.tujuan_sedang_dilayani}
                        </p>
                      )}
                      <div className="mt-7 flex items-center gap-3 text-sm text-blue-100/80 sm:text-base">
                        {monitor.sedang_dilayani ? (
                          <>
                            <Activity size={18} className="text-cyan-300" />{" "}
                            Silakan menuju meja pelayanan
                          </>
                        ) : (
                          <>
                            <Clock3 size={18} className="text-cyan-300" />{" "}
                            Petugas akan segera memanggil antrean
                          </>
                        )}
                      </div>
                    </div>
                    <div className="pointer-events-none absolute bottom-0 right-0 h-40 w-40 translate-x-1/4 translate-y-1/4 rounded-full bg-cyan-300/10 blur-2xl sm:h-64 sm:w-64" />
                  </section>

                  <section className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-card sm:p-5 lg:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bps">
                          Antrean berikutnya
                        </p>
                        <h2 className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
                          Mohon bersiap
                        </h2>
                      </div>
                      <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-bps">
                        <Users size={18} />
                      </div>
                    </div>
                    <div className="mt-4 space-y-2">
                      {monitor.berikutnya.length > 0 ? (
                        monitor.berikutnya.map((nomor, index) => (
                          <div
                            key={nomor}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 sm:px-4 sm:py-2.5 ${index === 0 ? "border-blue-200 bg-blue-50" : "border-slate-100 bg-slate-50"}`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`grid h-7 w-7 place-items-center rounded-lg text-[10px] font-black ${index === 0 ? "bg-bps text-white" : "bg-slate-200 text-slate-600"}`}
                              >
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <span
                                className={`text-[11px] font-semibold ${index === 0 ? "text-bps" : "text-slate-500"}`}
                              >
                                {index === 0 ? "Berikutnya" : "Dalam antrean"}
                              </span>
                            </div>
                            <span
                              className={`text-xl font-black tabular-nums sm:text-2xl ${index === 0 ? "text-bps" : "text-slate-800"}`}
                            >
                              {nomor}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="grid min-h-24 place-items-center rounded-xl border border-dashed border-slate-200 px-4 text-center">
                          <div>
                            <CheckCircle2
                              size={22}
                              className="mx-auto text-emerald-500"
                            />
                            <p className="mt-2 text-sm font-semibold text-slate-800">
                              Belum ada antrean berikutnya
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Nomor antrean baru akan tampil di sini.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                      <span>{monitor.berikutnya.length} nomor ditampilkan</span>
                      <span>{summary?.menunggu ?? 0} masih menunggu</span>
                    </div>
                  </section>
                </div>

                <section className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-card sm:p-5 lg:p-6">
                  {/* <div className="mb-5">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-bps">
                      Informasi pelayanan
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                      Mengenal PST
                    </h2>
                  </div> */}
                  <video
                    className="aspect-video w-full rounded-2xl bg-slate-950 object-cover"
                    src={pstVideo}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                    preload="metadata"
                    aria-label="Video mengenal Pelayanan Statistik Terpadu BPS Pesawaran"
                  >
                    Browser Anda tidak mendukung pemutaran video.
                  </video>
                  {/* <p className="mt-3 text-xs leading-5 text-slate-500">
                    Mengenal lebih dekat Pelayanan Statistik Terpadu BPS
                    Kabupaten Pesawaran.
                  </p> */}
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:grid-cols-3 sm:gap-4">
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-5">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-bps">
                        <Users size={18} />
                      </span>
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                          Pengunjung hari ini
                        </p>
                        <p className="mt-0.5 text-xl font-black text-slate-900">
                          {summary?.total ?? 0}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-5">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
                        <Clock3 size={18} />
                      </span>
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                          Menunggu
                        </p>
                        <p className="mt-0.5 text-xl font-black text-slate-900">
                          {summary?.menunggu ?? 0}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-5">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-green-50 text-green-600">
                        <CheckSquare2 size={18} />
                      </span>
                      <div>
                        <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                          Sudah Dilayani
                        </p>
                        <p className="mt-0.5 text-xl font-black text-slate-900">
                          {summary?.selesai ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:grid-cols-3 sm:gap-4">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-bps">
                    <Users size={18} />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Pengunjung hari ini
                    </p>
                    <p className="mt-0.5 text-xl font-black text-slate-900">
                      {summary?.total ?? 0}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:px-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
                    <Clock3 size={18} />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Menunggu
                    </p>
                    <p className="mt-0.5 text-xl font-black text-slate-900">
                      {summary?.menunggu ?? 0}
                    </p>
                  </div>
                </div>
                <div className="col-span-2 flex items-center justify-center gap-2 text-center text-[10px] text-slate-500 sm:col-span-1 sm:justify-end sm:text-xs">
                  <Monitor size={14} /> Informasi antrean diperbarui otomatis
                </div>
              </div> */}
            </>
          )}
        </section>

        <footer className="mt-8 border-t border-slate-200 py-4">
          <p className="sr-only">
            PST BPS Kabupaten Pesawaran melayani permintaan data statistik,
            konsultasi statistik, rekomendasi kegiatan statistik, dan akses
            perpustakaan. Sampaikan kebutuhan Anda kepada petugas kami.
          </p>
          <div
            aria-hidden="true"
            className="overflow-hidden whitespace-nowrap text-sm font-medium text-slate-600"
          >
            <div className="pst-marquee-track flex w-max">
              <span className="shrink-0 pr-16">
                PST BPS Kabupaten Pesawaran melayani permintaan data statistik,
                konsultasi statistik, rekomendasi kegiatan statistik, dan akses
                perpustakaan. Sampaikan kebutuhan Anda kepada petugas kami.
              </span>
              <span className="shrink-0 pr-16">
                PST BPS Kabupaten Pesawaran melayani permintaan data statistik,
                konsultasi statistik, rekomendasi kegiatan statistik, dan akses
                perpustakaan. Sampaikan kebutuhan Anda kepada petugas kami.
              </span>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
