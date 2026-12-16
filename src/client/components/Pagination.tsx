interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  const pages: number[] = [];
  for (let index = start; index <= end; index += 1) pages.push(index);

  return (
    <nav aria-label="Navigasi halaman" className="d-flex justify-content-center mt-4">
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
          <button type="button" className="page-link" onClick={() => onChange(page - 1)}>
            &lsaquo;
          </button>
        </li>
        {start > 1 ? (
          <li className="page-item">
            <button type="button" className="page-link" onClick={() => onChange(1)}>
              1
            </button>
          </li>
        ) : null}
        {start > 2 ? (
          <li className="page-item disabled">
            <span className="page-link">&hellip;</span>
          </li>
        ) : null}
        {pages.map((item) => (
          <li key={item} className={`page-item ${item === page ? "active" : ""}`}>
            <button type="button" className="page-link" onClick={() => onChange(item)}>
              {item}
            </button>
          </li>
        ))}
        {end < totalPages - 1 ? (
          <li className="page-item disabled">
            <span className="page-link">&hellip;</span>
          </li>
        ) : null}
        {end < totalPages ? (
          <li className="page-item">
            <button type="button" className="page-link" onClick={() => onChange(totalPages)}>
              {totalPages}
            </button>
          </li>
        ) : null}
        <li className={`page-item ${page >= totalPages ? "disabled" : ""}`}>
          <button type="button" className="page-link" onClick={() => onChange(page + 1)}>
            &rsaquo;
          </button>
        </li>
      </ul>
    </nav>
  );
}
