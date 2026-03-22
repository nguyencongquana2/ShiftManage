export default function PageHeader({
  title,
  subtitle,
  onFilterClick,
  onExportClick,
  filterLabel = 'Lọc',
  exportLabel = 'Xuất',
  disableFilter = false,
  disableExport = false,
  hideActions = false
}) {
  const canFilter = typeof onFilterClick === 'function';
  const canExport = typeof onExportClick === 'function';

  return (
    <div className="mb-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
      <div>
        <h2 className="mb-1">{title}</h2>
        {subtitle && <div className="text-muted">{subtitle}</div>}
      </div>
      {!hideActions && (
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-sm btn-light border"
            onClick={onFilterClick}
            disabled={!canFilter || disableFilter}
            title={!canFilter ? 'Chưa hỗ trợ trên trang này' : undefined}
          >
            {filterLabel}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-light border"
            onClick={onExportClick}
            disabled={!canExport || disableExport}
            title={!canExport ? 'Chưa hỗ trợ trên trang này' : undefined}
          >
            {exportLabel}
          </button>
        </div>
      )}
    </div>
  );
}
