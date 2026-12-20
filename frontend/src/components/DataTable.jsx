import { EmptyState } from './EmptyState';
import { SkeletonCard, SkeletonTableRow } from './Skeleton';

export function DataTable({
  columns = [],
  data = [],
  loading = false,
  skeletonRows = 5,
  keyField = 'id',
  emptyTitle = 'No records found',
  emptyText = 'There are no items matching the current view.',
  emptyAction,
  onRowClick,
  renderMobileCard,
  getRowClassName,
}) {
  if (!loading && data.length === 0) {
    return <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />;
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-bordergray bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-bordergray bg-slate-50 text-[13px] font-semibold text-slate-700">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3 ${col.headerClassName || ''}`}
                  >
                    {col.renderHeader ? col.renderHeader() : col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-bordergray bg-white">
              {loading
                ? Array.from({ length: skeletonRows }).map((_, idx) => (
                    <SkeletonTableRow key={idx} columns={columns.length} />
                  ))
                : data.map((row, rowIndex) => {
                    const extraClass = getRowClassName ? getRowClassName(row) : '';
                    return (
                      <tr
                        key={row[keyField] ?? rowIndex}
                        onClick={onRowClick ? () => onRowClick(row) : undefined}
                        className={`transition-colors duration-150 ${
                          onRowClick ? 'cursor-pointer hover:bg-slate-50' : 'hover:bg-slate-50/60'
                        } ${extraClass}`}
                      >
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`px-4 py-3.5 text-slate-700 ${col.cellClassName || ''}`}
                          >
                            {col.render ? col.render(row) : row[col.key]}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        {loading
          ? Array.from({ length: 3 }).map((_, idx) => <SkeletonCard key={idx} />)
          : data.map((row, rowIndex) => {
              const key = row[keyField] ?? rowIndex;
              const extraClass = getRowClassName ? getRowClassName(row) : '';
              if (renderMobileCard) {
                return (
                  <div
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`rounded-lg border border-bordergray bg-white p-4 shadow-sm transition-colors duration-150 ${
                      onRowClick ? 'cursor-pointer active:bg-slate-50' : ''
                    } ${extraClass}`}
                  >
                    {renderMobileCard(row)}
                  </div>
                );
              }
              return (
                <div
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`space-y-2 rounded-lg border border-bordergray bg-white p-4 shadow-sm ${
                    onRowClick ? 'cursor-pointer' : ''
                  } ${extraClass}`}
                >
                  {columns.map((col) => (
                    <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                      <span className="text-[13px] text-slate-500">{col.header}</span>
                      <span className="text-right text-slate-900">
                        {col.render ? col.render(row) : row[col.key]}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
      </div>
    </>
  );
}
