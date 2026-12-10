import React from 'react';
import { Search, X } from 'lucide-react';
import { clsx } from 'clsx';

interface SearchInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className,
}) => {
  return (
    <div className={clsx('relative flex items-center w-full sm:max-w-xs', className)}>
      <Search className="w-4 h-4 text-[#73788D] dark:text-[#8E95A5] lg:dark:text-[#9DA3BF] absolute left-3 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] text-xs sm:text-sm text-[#17182D] dark:text-white lg:dark:text-[#F3F4F8] placeholder:text-[#73788D]/70 dark:placeholder:text-[#8E95A5] border border-[#EBEDF5] dark:border-white/[0.08] lg:dark:border-[#23284B] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 dark:focus:ring-[#B8F527]/25 lg:dark:focus:ring-[#743CF5]/20 focus:border-[#743CF5] dark:focus:border-[#B8F527] lg:dark:focus:border-[#743CF5] transition-all shadow-2xs"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 p-0.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#1C2142] text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
