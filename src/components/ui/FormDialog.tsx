import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

interface FormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export const FormDialog: React.FC<FormDialogProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'md',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  }[maxWidth];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0D102B]/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal / Sheet Dialog Content: Bottom Sheet on mobile, centered modal on tablet/desktop */}
      <div
        className={clsx(
          'relative w-full bg-white dark:bg-[#12152B] rounded-t-[24px] sm:rounded-2xl shadow-2xl border border-[#EBEDF5] dark:border-[#23284B] z-10 overflow-hidden transform transition-all animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200 max-h-[92vh] flex flex-col pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:pb-0',
          maxWidthClasses
        )}
      >
        {/* Mobile Grab Handle Bar */}
        <div className="pt-2.5 pb-1 sm:hidden flex justify-center bg-[#F8F9FD] dark:bg-[#181D3B]">
          <div className="w-12 h-1.5 bg-slate-300/80 dark:bg-[#2D325E] rounded-full" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#EBEDF5] dark:border-[#23284B] flex items-center justify-between bg-[#F8F9FD] dark:bg-[#181D3B] shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">{title}</h3>
            {subtitle && <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-[#272E54] active:scale-95 transition-all"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 text-[#17182D] dark:text-[#F3F4F8]">
          {children}
        </div>
      </div>
    </div>
  );
};
