import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Clock3,
  Headphones,
  LoaderCircle,
  Monitor,
  RefreshCw,
  Users,
  Volume2,
} from "lucide-react";
import Navbar from "../../components/Navbar.jsx";
import QrModal from "../../components/QrModal.jsx";
import { api, getApiError } from "../../services/api.js";
import { socket } from "../../services/socket.js";

const statCards = [
  { key: "total", label: "Total pengunjung", icon: Users, tone: "blue" },
  { key: "menunggu", label: "Menunggu", icon: Clock3, tone: "amber" },
  { key: "dilayani", label: "Sedang dilayani", icon: Activity, tone: "violet" },
  { key: "selesai", label: "Selesai", icon: CheckCircle2, tone: "green" },
];
const toneClasses = {
  blue: "bg-blue-50 text-bps",
  amber: "bg-amber-50 text-amber-600",
  violet: "bg-violet-50 text-violet-600",
  green: "bg-emerald-50 text-emerald-600",
};
const statusClasses = {
  menunggu: "bg-amber-50 text-amber-700",
  dilayani: "bg-blue-50 text-bps",
  selesai: "bg-emerald-50 text-emerald-700",
};

function formatTime(value) {
  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function QueueManage() {
  const [dashboard, setDashboard] = useState(null);
  const [sortOrder, setSortOrder] = useState("terbaru");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [callNotice, setCallNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [callingId, setCallingId] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);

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
    const refresh = () => loadDashboard();
    socket.connect();
    socket.on("antrean_baru", refresh);
    socket.on("status_diperbarui", refresh);
    return () => {
      window.clearInterval(timer);
      socket.off("antrean_baru", refresh);
      socket.off("status_diperbarui", refresh);
      socket.disconnect();
    };
  }, [loadDashboard]);

  const updateStatus = async (item, status) => {
    const action =
      status === "dilayani" ? "memanggil" : "menyelesaikan layanan";
    if (
      !window.confirm(
        `Apakah Anda yakin ingin ${action} ${item.nomor_antrean} (${item.nama})?`,
      )
    )
      return;
    setBusyId(item.id);
    setActionError("");
    try {
      await api.patch(`/admin/kunjungan/${item.id}/status`, { status });
      await loadDashboard();
    } catch (requestError) {
      setActionError(getApiError(requestError));
    } finally {
      setBusyId(null);
    }
  };

  const repeatCall = async (item) => {
    setCallingId(item.id);
    setActionError("");
    setCallNotice("");
    try {
      await api.post(`/admin/kunjungan/${item.id}/panggil`);
      setCallNotice(`Panggilan ulang ${item.nomor_antrean} dikirim ke monitor.`);
    } catch (requestError) {
      setActionError(getApiError(requestError));
    } finally {
      setCallingId(null);
    }
  };

  const sortedVisits = useMemo(() => {
    const visits = [...(dashboard?.kunjungan ?? [])];
    return visits.sort((first, second) => {
      const timeDifference = new Date(first.waktu_daftar) - new Date(second.waktu_daftar);
      const idDifference = Number(first.id) - Number(second.id);
      const chronologicalDifference = timeDifference || idDifference;
      return sortOrder === "terbaru" ? -chronologicalDifference : chronologicalDifference;
    });
  }, [dashboard?.kunjungan, sortOrder]);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar admin />
      <main className="admin-main px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-bps">
              Panel petugas
            </p>
            <h1 className="mt-2 text-3xl font-black text-slate-950">
              Kelola antrean
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Pantau antrean hari ini, panggil pengunjung, dan selesaikan layanan.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:gap-3">
            <a
              href="/monitor"
              target="_blank"
              rel="noreferrer"
              className="button-secondary whitespace-nowrap"
            >
              <Monitor size={16} /> Tampilan monitor
            </a>
            <button
              onClick={() => setQrOpen(true)}
              className="button-secondary whitespace-nowrap"
            >
              Tampilkan QR buku tamu
            </button>
            <button
              onClick={loadDashboard}
              className="button-secondary whitespace-nowrap"
              aria-label="Muat ulang"
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <span>{error}</span>
            <button onClick={loadDashboard} className="font-bold underline">
              Coba lagi
            </button>
          </div>
        )}
        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(({ key, label, icon: Icon, tone }) => (
            <article key={key} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">{label}</p>
                <span
                  className={`grid h-10 w-10 place-items-center rounded-xl ${toneClasses[tone]}`}
                >
                  <Icon size={19} />
                </span>
              </div>
              <p className="mt-4 text-3xl font-black text-slate-900">
                {dashboard?.summary?.[key] ?? "—"}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-7 overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-extrabold text-slate-900">
                Antrean hari ini
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {dashboard?.kunjungan?.length ?? 0} pengunjung terdaftar
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                Urutkan
                <select
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-bps focus:ring-2 focus:ring-blue-100"
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                  aria-label="Urutkan daftar antrean"
                >
                  <option value="terbaru">Terbaru</option>
                  <option value="terlama">Terlama</option>
                </select>
              </label>
              <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Diperbarui otomatis
              </span>
            </div>
          </div>
          {actionError && (
            <p
              role="alert"
              className="mx-5 mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6"
            >
              {actionError}
            </p>
          )}
          {callNotice && (
            <p
              role="status"
              className="mx-5 mt-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-bps sm:mx-6"
            >
              {callNotice}
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Antrean</th>
                  <th className="px-6 py-3">Pengunjung</th>
                  <th className="px-6 py-3">Tujuan</th>
                  <th className="px-6 py-3">Daftar</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedVisits.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-extrabold text-bps">
                      {item.nomor_antrean}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{item.nama}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.asal_instansi}
                      </p>
                    </td>
                    <td className="max-w-52 px-6 py-4 text-slate-600">
                      {item.tujuan_kedatangan}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {formatTime(item.waktu_daftar)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusClasses[item.status_antrean]}`}
                      >
                        {item.status_antrean}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        {item.status_antrean === "menunggu" && (
                          <button
                            className="button-primary !px-3 !py-2 text-xs"
                            disabled={
                              busyId === item.id ||
                              Boolean(dashboard?.summary?.dilayani)
                            }
                            onClick={() => updateStatus(item, "dilayani")}
                            title={
                              dashboard?.summary?.dilayani
                                ? "Selesaikan layanan aktif terlebih dahulu"
                                : ""
                            }
                          >
                            {busyId === item.id ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Headphones size={14} />
                            )}{" "}
                            Panggil
                          </button>
                        )}
                        {item.status_antrean === "dilayani" && (
                          <>
                            <button
                              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-bps hover:bg-blue-100 disabled:opacity-60"
                              disabled={callingId === item.id || busyId === item.id}
                              onClick={() => repeatCall(item)}
                              title="Kirim panggilan ulang ke monitor"
                            >
                              {callingId === item.id ? (
                                <LoaderCircle
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Volume2 size={14} />
                              )}{" "}
                              Panggil ulang
                            </button>
                            <button
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                              disabled={busyId === item.id || callingId === item.id}
                              onClick={() => updateStatus(item, "selesai")}
                            >
                              {busyId === item.id ? (
                                <LoaderCircle
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Check size={14} />
                              )}{" "}
                              Selesai layanan
                            </button>
                          </>
                        )}
                        {item.status_antrean === "selesai" && (
                          <span className="px-3 py-2 text-xs font-medium text-slate-400">
                            Tuntas
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {dashboard && dashboard.kunjungan.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-14 text-center text-slate-500"
                    >
                      Belum ada pengunjung terdaftar hari ini.
                    </td>
                  </tr>
                )}
                {!dashboard && !error && (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-14 text-center text-slate-500"
                    >
                      <span className="inline-flex items-center gap-2">
                        <LoaderCircle size={17} className="animate-spin" />{" "}
                        Memuat data antrean...
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        </div>
      </main>
      <QrModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}
