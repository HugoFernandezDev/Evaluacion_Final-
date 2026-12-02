import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const getPageNumbers = (): Array<{ key: string; value: number | '...' }> => {
    const pages: Array<{ key: string; value: number | '...' }> = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i += 1) {
        pages.push({ key: `page-${i}`, value: i });
      }
      return pages;
    }

    if (currentPage <= 3) {
      return [
        { key: 'page-1', value: 1 },
        { key: 'page-2', value: 2 },
        { key: 'page-3', value: 3 },
        { key: 'page-4', value: 4 },
        { key: 'ellipsis-end', value: '...' },
        { key: `page-${totalPages}`, value: totalPages },
      ];
    }

    if (currentPage >= totalPages - 2) {
      return [
        { key: 'page-1', value: 1 },
        { key: 'ellipsis-start', value: '...' },
        { key: `page-${totalPages - 3}`, value: totalPages - 3 },
        { key: `page-${totalPages - 2}`, value: totalPages - 2 },
        { key: `page-${totalPages - 1}`, value: totalPages - 1 },
        { key: `page-${totalPages}`, value: totalPages },
      ];
    }

    return [
      { key: 'page-1', value: 1 },
      { key: 'ellipsis-start', value: '...' },
      { key: `page-${currentPage - 1}`, value: currentPage - 1 },
      { key: `page-${currentPage}`, value: currentPage },
      { key: `page-${currentPage + 1}`, value: currentPage + 1 },
      { key: 'ellipsis-end', value: '...' },
      { key: `page-${totalPages}`, value: totalPages },
    ];
  };

  return (
    <div className="pagination-container" id="pagination-controls">
      <div className="pagination-info">
        Mostrando <strong style={{ color: 'var(--text-primary)' }}>{startItem}</strong> -{' '}
        <strong style={{ color: 'var(--text-primary)' }}>{endItem}</strong> de{' '}
        <strong style={{ color: 'var(--emerald-400)' }}>{totalItems}</strong> registros
        {onPageSizeChange && (
          <span style={{ marginLeft: 16 }}>
            | Por página:{' '}
            <select
              aria-label="Registros por página"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              style={{
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 4,
                padding: '2px 6px',
                fontSize: '0.8rem',
              }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={500}>500 (Todos)</option>
            </select>
          </span>
        )}
      </div>

      <div className="pagination-controls">
        <button
          type="button"
          className="page-btn"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Página anterior"
          id="btn-prev-page"
        >
          <ChevronLeft size={16} />
        </button>

        {getPageNumbers().map((entry) =>
          typeof entry.value === 'number' ? (
            <button
              key={entry.key}
              type="button"
              className={`page-btn ${entry.value === currentPage ? 'active' : ''}`}
              aria-current={entry.value === currentPage ? 'page' : undefined}
              onClick={() => onPageChange(entry.value as number)}
            >
              {entry.value}
            </button>
          ) : (
            <span key={entry.key} style={{ padding: '0 4px', color: 'var(--text-dim)' }}>
              {entry.value}
            </span>
          ),
        )}

        <button
          type="button"
          className="page-btn"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Página siguiente"
          id="btn-next-page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
