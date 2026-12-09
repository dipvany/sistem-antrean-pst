import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Home,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import logoPst from "../assets/logo-pst.svg";

const adminMenus = [
  { to: "/admin/dashboard", label: "Beranda", icon: Home, end: true },
  { to: "/admin/antrean", label: "Kelola Antrean", icon: Headphones },
  { to: "/admin/rekap", label: "Rekap Pengunjung", icon: BarChart3 },
];

export default function Navbar({ admin = false }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("pst_sidebar_collapsed") === "true",
  );
  useEffect(() => {
    document.body.classList.toggle("admin-sidebar-collapsed", sidebarCollapsed);
    localStorage.setItem("pst_sidebar_collapsed", String(sidebarCollapsed));
    return () => document.body.classList.remove("admin-sidebar-collapsed");
  }, [sidebarCollapsed]);
  const logout = () => {
    localStorage.removeItem("pst_token");
    navigate("/admin/login");
  };

  if (!admin) {
    return (
      <header className="border-b border-white/15 bg-[#172b42]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={logoPst}
              alt="Logo PST"
              className="h-11 w-11 shrink-0 object-contain"
            />
            <div>
              <p className="text-sm font-extrabold leading-tight text-white">
                BPS Kabupaten Pesawaran
              </p>
              <p className="mt-1 text-xs text-white/75">
                Pelayanan Statistik Terpadu
              </p>
            </div>
          </Link>
          <nav aria-label="Informasi BPS" className="hidden items-center gap-6 sm:flex">
            <a
              href="https://pesawarankab.bps.go.id"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold text-white/90 hover:text-white"
            >
              Tentang Kami
            </a>
            <a
              href="https://pst.bps.go.id/"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold text-white/90 hover:text-white"
            >
              Tentang PST
            </a>
          </nav>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <img
            src={logoPst}
            alt="Logo PST"
            className="h-9 w-9 object-contain"
          />
          <span className="text-sm font-extrabold text-slate-800">
            Admin PST Pesawaran
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100"
          aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {menuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Tutup menu navigasi"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#172b42] text-white shadow-xl transition-all duration-200 lg:translate-x-0 ${sidebarCollapsed ? "lg:w-20" : ""} ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Link
          to="/admin/dashboard"
          onClick={() => setMenuOpen(false)}
          className={`flex items-center gap-3 border-b border-white/10 px-4 py-6 ${sidebarCollapsed ? "lg:justify-center" : ""}`}
        >
          <img
            src={logoPst}
            alt="Logo PST"
            className="h-12 w-12 shrink-0 object-contain"
          />
          <div className={sidebarCollapsed ? "lg:hidden" : ""}>
            <p className="text-sm font-extrabold leading-tight">
              BPS Kabupaten Pesawaran
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/60">
              Panel administrator
            </p>
          </div>
        </Link>

        <nav aria-label="Navigasi admin" className="flex-1 space-y-2 px-3 py-6">
          <p
            className={`mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/45 ${sidebarCollapsed ? "lg:hidden" : ""}`}
          >
            Menu utama
          </p>
          {adminMenus.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              title={sidebarCollapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${sidebarCollapsed ? "lg:justify-center" : ""} ${isActive ? "bg-white/15 text-white shadow-sm" : "text-white/70 hover:bg-white/10 hover:text-white"}`
              }
            >
              <Icon size={19} />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                {label}
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            className="mb-2 hidden w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-white/70 transition hover:bg-white/10 hover:text-white lg:flex"
            aria-label={
              sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"
            }
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          >
            {sidebarCollapsed ? (
              <ArrowRightToLine size={19} />
            ) : (
              <ArrowLeftToLine size={19} />
            )}
            {!sidebarCollapsed}
          </button>
          <button
            onClick={logout}
            title={sidebarCollapsed ? "Keluar" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-white/70 transition hover:bg-white/10 hover:text-white ${sidebarCollapsed ? "lg:justify-center" : ""}`}
          >
            <LogOut size={19} />
            <span className={sidebarCollapsed ? "lg:hidden" : ""}>Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}
