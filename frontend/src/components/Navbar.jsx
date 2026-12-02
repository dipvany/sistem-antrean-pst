import { Link, NavLink, useNavigate } from "react-router-dom";
import { BarChart3, Headphones, LogOut } from "lucide-react";
import logoPst from "../assets/logo-pst.svg";

export default function Navbar({ admin = false }) {
  const navigate = useNavigate();
  const logout = () => {
    localStorage.removeItem("pst_token");
    navigate("/admin/login");
  };
  return (
    <header className="border-b border-white/15 bg-[#172b42]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          to={admin ? "/admin/dashboard" : "/"}
          className="flex items-center gap-3"
        >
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
        {admin ? (
          <nav className="flex items-center gap-2 sm:gap-4">
            <NavLink
              to="/admin/dashboard"
              className={({ isActive }) =>
                `nav-link ${isActive ? "nav-link-active" : ""}`
              }
            >
              <Headphones size={16} /> <span>Kelola Antrean</span>
            </NavLink>
            <NavLink
              to="/admin/rekap"
              className={({ isActive }) =>
                `nav-link ${isActive ? "nav-link-active" : ""}`
              }
            >
              <BarChart3 size={16} /> <span>Rekap</span>
            </NavLink>
            <button
              onClick={logout}
              className="icon-button !text-white/80 hover:!bg-white/10 hover:!text-white"
              aria-label="Keluar"
            >
              <LogOut size={18} />
            </button>
          </nav>
        ) : (
          <a
            href="https://pesawarankab.bps.go.id"
            target="_blank"
            rel="noreferrer"
            className="hidden text-sm font-semibold text-white/90 hover:text-white sm:block"
          >
            Tentang Kami
          </a>
        )}
      </div>
    </header>
  );
}
