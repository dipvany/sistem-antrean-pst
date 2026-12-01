import { X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function QrModal({ open, onClose }) {
  if (!open) return null;
  const guestUrl = `${window.location.origin}/`;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="qr-title">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl print:shadow-none">
        <div className="flex items-center justify-between print:hidden">
          <h2 id="qr-title" className="text-lg font-extrabold text-slate-900">QR Code Buku Tamu</h2>
          <button onClick={onClose} className="icon-button" aria-label="Tutup"><X size={18} /></button>
        </div>
        <p className="mt-2 text-sm text-slate-500">Pindai untuk mengisi buku tamu PST.</p>
        <div className="mx-auto my-6 inline-block rounded-2xl border border-slate-100 p-4">
          <QRCodeSVG value={guestUrl} size={210} level="H" includeMargin />
        </div>
        <p className="break-all text-xs text-slate-500">{guestUrl}</p>
        <div className="mt-6 flex gap-3 print:hidden">
          <button className="button-secondary flex-1" onClick={onClose}>Tutup</button>
          <button className="button-primary flex-1" onClick={() => window.print()}>Cetak QR</button>
        </div>
      </div>
    </div>
  );
}
