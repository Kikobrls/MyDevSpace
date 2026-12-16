import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="d-flex flex-column justify-content-center align-items-center text-center min-vh-100 p-4">
      <div className="display-1 fw-bold text-primary">404</div>
      <h1 className="h4 fw-bold mb-2">Halaman tidak ditemukan</h1>
      <p className="text-muted mb-4">Halaman yang Anda cari tidak tersedia atau sudah dipindahkan.</p>
      <Link to="/" className="btn btn-primary">
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
