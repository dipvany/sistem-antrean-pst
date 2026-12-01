import { useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api, getApiError } from "../../services/api.js";

export default function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", { username, password });
      localStorage.setItem("pst_token", data.data.token);
      navigate("/admin/dashboard", { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-bps"><ArrowLeft size={16} /> Kembali ke buku tamu</Link>
        <section className="rounded-3xl bg-white p-7 shadow-card sm:p-9">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-bps"><LockKeyhole size={25} /></div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-bps">Area petugas</p>
          <h1 className="mt-2 text-2xl font-black text-slate-900">Masuk ke dashboard</h1>
          <p className="mt-2 text-sm text-slate-500">Gunakan akun admin untuk mengelola antrean dan data kunjungan.</p>
          {error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          <form onSubmit={submit} className="mt-6 space-y-5">
            <label className="block">
              <span className="field-label">Username</span>
              <input className="field-input" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
            </label>
            <label className="block">
              <span className="field-label">Password</span>
              <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            <button className="button-primary w-full" disabled={loading}>{loading ? "Memverifikasi..." : "Masuk"}</button>
          </form>
        </section>
        <p className="mt-5 text-center text-xs text-slate-400">BPS Kabupaten Pesawaran · Pelayanan Statistik Terpadu</p>
      </div>
    </main>
  );
}
