import { EmptyState } from './EmptyState';
import { SkeletonTableRow } from './Skeleton';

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
}) {
  if (!loading && data.length === 0) {
    return <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-bordergray bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-bordergray bg-slate-50 text-[13px] font-semibold text-slate-700">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`whitespace-nowrap px-4 py-3 ${col.headerClassName || ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-bordergray bg-white">
            {loading
              ? Array.from({ length: skeletonRows }).map((_, idx) => (
                  <SkeletonTableRow key={idx} columns={columns.length} />
                ))
              : data.map((row, rowIndex) => (
                  <tr
                    key={row[keyField] ?? rowIndex}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`transition-colors duration-150 ${
                      onRowClick ? 'cursor-pointer hover:bg-slate-50' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    {columns.map((col) => (
                      <td key={col.key} className={`px-4 py-3.5 text-slate-700 ${col.cellClassName || ''}`}>
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
