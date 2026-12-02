import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;          // 1-based
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  isArabic?: boolean;
}

export const Pagination: React.FC<Props> = ({ page, pageSize, total, onPageChange, isArabic }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  for (let i = start; i <= Math.min(totalPages, start + 4); i++) pages.push(i);

  const btn = (active: boolean) =>
    `min-w-[32px] px-2 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="flex items-center justify-between gap-3 pt-3">
      <span className="text-[11px] text-slate-400 font-medium">
        {isArabic
          ? `${total} نتيجة — صفحة ${page}/${totalPages}`
          : `${total} résultat(s) — page ${page}/${totalPages}`}
      </span>
      <div className="flex items-center gap-1">
        <button onClick={() => onPageChange(page - 1)} disabled={page <= 1} className={`${btn(false)} disabled:opacity-30 disabled:cursor-default`}>
          <ChevronLeft className="w-4 h-4" />
        </button>
        {pages.map((p) => (
          <button key={p} onClick={() => onPageChange(p)} className={btn(p === page)}>{p}</button>
        ))}
        <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} className={`${btn(false)} disabled:opacity-30 disabled:cursor-default`}>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
