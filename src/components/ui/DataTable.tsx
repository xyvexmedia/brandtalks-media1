import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T;
  className?: string;
  headerClassName?: string;
  cell?: (item: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  emptyMessage?: string;
  isLoading?: boolean;
  renderMobileCard?: (item: T, index: number) => React.ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  emptyMessage = 'No records found',
  isLoading = false,
  renderMobileCard,
}: DataTableProps<T>) {
  return (
    <div className="bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] rounded-[20px] lg:rounded-[16px] border border-[#EBEDF5] dark:border-white/[0.08] lg:dark:border-[#23284B] shadow-2xs overflow-hidden flex flex-col transition-colors duration-200">
      {/* ========================================================= */}
      {/* MOBILE CARDS VIEW (Visible only on <sm screens)           */}
      {/* ========================================================= */}
      <div className="block sm:hidden divide-y divide-[#EBEDF5] dark:divide-white/[0.08] lg:dark:divide-[#23284B]">
        {isLoading ? (
          <div className="p-8 text-center text-[#73788D] dark:text-[#8E95A5] lg:dark:text-[#9DA3BF]">
            <div className="inline-block w-6 h-6 border-2 border-[#743CF5] dark:border-[#B8F527] lg:dark:border-[#743CF5] border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-xs">Loading records...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="p-8 text-center text-[#73788D] dark:text-[#8E95A5] lg:dark:text-[#9DA3BF]">
            <p className="font-semibold text-xs text-[#17182D] dark:text-white lg:dark:text-[#F3F4F8] mb-1">{emptyMessage}</p>
            <p className="text-[11px] text-[#73788D] dark:text-[#8E95A5] lg:dark:text-[#9DA3BF]">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          data.map((item, index) => {
            if (renderMobileCard) {
              return (
                <div key={keyExtractor(item)} className="p-4 bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] hover:bg-[#F5F0FF]/30 dark:hover:bg-white/[0.03] lg:dark:hover:bg-[#1C2142]/50 transition-colors">
                  {renderMobileCard(item, index)}
                </div>
              );
            }

            // Automatic intelligent mobile card fallback
            return (
              <div
                key={keyExtractor(item)}
                className="p-4 space-y-2.5 bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] hover:bg-[#F5F0FF]/30 dark:hover:bg-white/[0.03] lg:dark:hover:bg-[#1C2142]/50 transition-colors"
              >
                {/* Header row: first 2 meaningful columns */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 font-semibold text-xs text-[#17182D] dark:text-[#F3F4F8]">
                    {columns[1]?.cell?.(item, index) ??
                      (columns[1]?.accessorKey ? (item[columns[1].accessorKey] as unknown as React.ReactNode) : null) ??
                      columns[0]?.cell?.(item, index) ??
                      (columns[0]?.accessorKey ? (item[columns[0].accessorKey] as unknown as React.ReactNode) : null)}
                  </div>
                  {columns.length > 2 && (
                    <div className="shrink-0 text-right">
                      {columns[columns.length - 2]?.cell?.(item, index) ??
                        columns[columns.length - 1]?.cell?.(item, index) ??
                        null}
                    </div>
                  )}
                </div>

                {/* Secondary details row */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-[#23284B] text-[11px]">
                  {columns.slice(2, 4).map((col, idx) => (
                    <div key={idx} className="min-w-0">
                      <span className="text-[#8E92BC] dark:text-[#73788D] block text-[10px] uppercase font-semibold">{col.header}</span>
                      <div className="text-[#17182D] dark:text-[#F3F4F8] truncate mt-0.5">
                        {col.cell?.(item, index) ??
                          (col.accessorKey ? (item[col.accessorKey] as unknown as React.ReactNode) : null)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ========================================================= */}
      {/* DESKTOP TABLE VIEW (Visible on sm+ screens)               */}
      {/* ========================================================= */}
      <div className="hidden sm:block overflow-x-auto min-h-[300px]">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] text-[#73788D] dark:text-[#9DA3BF] font-medium">
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={clsx('px-4 sm:px-6 py-3.5 whitespace-nowrap text-xs font-semibold uppercase tracking-wider', col.headerClassName)}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBEDF5] dark:divide-[#23284B]">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-[#73788D] dark:text-[#9DA3BF]">
                  <div className="inline-block w-6 h-6 border-2 border-[#743CF5] border-t-transparent rounded-full animate-spin mb-2" />
                  <p>Loading records...</p>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-[#73788D] dark:text-[#9DA3BF]">
                  <div className="max-w-xs mx-auto">
                    <p className="font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">{emptyMessage}</p>
                    <p className="text-xs text-[#73788D] dark:text-[#9DA3BF]">Try adjusting your filters or search terms.</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((item, index) => (
                <tr
                  key={keyExtractor(item)}
                  className="hover:bg-[#F5F0FF]/30 dark:hover:bg-[#1C2142]/40 transition-colors group cursor-pointer"
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      className={clsx('px-4 sm:px-6 py-3.5 whitespace-nowrap text-[#17182D] dark:text-[#F3F4F8]', col.className)}
                    >
                      {col.cell
                        ? col.cell(item, index)
                        : col.accessorKey
                        ? (item[col.accessorKey] as unknown as React.ReactNode)
                        : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ========================================================= */}
      {/* RESPONSIVE PAGINATION FOOTER                              */}
      {/* ========================================================= */}
      {totalPages > 0 && (
        <div className="px-3.5 sm:px-6 py-3 border-t border-[#EBEDF5] dark:border-white/[0.08] lg:dark:border-[#23284B] flex items-center justify-between gap-3 bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] transition-colors">
          <span className="text-xs text-[#73788D] dark:text-[#8E95A5] lg:dark:text-[#9DA3BF]">
            <span className="hidden sm:inline">Showing </span>
            <span className="font-semibold text-[#17182D] dark:text-white lg:dark:text-[#F3F4F8]">{data.length}</span> records
          </span>

          {/* Mobile pagination: compact Prev / Page X of Y / Next */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              onClick={() => onPageChange && onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-[#EBEDF5] dark:border-white/[0.1] text-[#73788D] dark:text-[#8E95A5] hover:bg-slate-50 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:pointer-events-none transition-colors active:scale-95"
              aria-label="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-[#17182D] dark:text-white px-1">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => onPageChange && onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-[#EBEDF5] dark:border-white/[0.1] text-[#73788D] dark:text-[#8E95A5] hover:bg-slate-50 dark:hover:bg-white/[0.06] disabled:opacity-40 disabled:pointer-events-none transition-colors active:scale-95"
              aria-label="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Desktop pagination: full page buttons */}
          <div className="hidden sm:flex items-center gap-1">
            <button
              onClick={() => onPageChange && onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-[#EBEDF5] dark:border-[#272E54] text-[#73788D] dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142] hover:text-[#17182D] dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
              aria-label="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => onPageChange && onPageChange(pageNum)}
                className={clsx(
                  'w-7 h-7 text-xs font-medium rounded-lg transition-all flex items-center justify-center',
                  currentPage === pageNum
                    ? 'bg-gradient-to-r from-[#743CF5] to-[#A65CFF] text-white shadow-2xs font-semibold'
                    : 'text-[#73788D] dark:text-[#9DA3BF] hover:bg-slate-100 dark:hover:bg-[#1C2142] hover:text-[#17182D] dark:hover:text-white'
                )}
              >
                {pageNum}
              </button>
            ))}
            <button
              onClick={() => onPageChange && onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-[#EBEDF5] dark:border-[#272E54] text-[#73788D] dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142] hover:text-[#17182D] dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
              aria-label="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
