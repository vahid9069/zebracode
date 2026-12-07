import { createElement } from '@wordpress/element';
import { Button } from '@wordpress/components';

export default function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 15,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 15, 25, 50, 100],
}) {
  if (!totalItems || totalItems <= 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  if (totalPages <= 1 && !onPageSizeChange) {
    return null;
  }

  const pages = [];
  const delta = 2;
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || (p >= safePage - delta && p <= safePage + delta)) {
      pages.push(p);
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...');
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '10px',
        padding: '12px 16px',
        borderTop: '1px solid #e2e8f0',
        background: '#f8fafc',
        fontSize: '12px',
        color: '#475569',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span>
          نمایش <strong>{start}</strong> تا <strong>{end}</strong> از <strong>{totalItems}</strong> مورد
        </span>
        {onPageSizeChange && (
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value) || 15)}
            aria-label="تعداد در صفحه"
            style={{
              height: '28px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              padding: '0 8px',
              fontSize: '11.5px',
              background: '#ffffff',
            }}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} در صفحه
              </option>
            ))}
          </select>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="small"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            قبلی
          </Button>

          {pages.map((p, idx) =>
            p === '...' ? (
              <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: '#94a3b8' }}>
                ...
              </span>
            ) : (
              <Button
                key={p}
                variant={p === safePage ? 'primary' : 'secondary'}
                size="small"
                onClick={() => onPageChange(p)}
                style={{ minWidth: '30px', justifyContent: 'center' }}
              >
                {p}
              </Button>
            )
          )}

          <Button
            variant="secondary"
            size="small"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            بعدی
          </Button>
        </div>
      )}
    </div>
  );
}
