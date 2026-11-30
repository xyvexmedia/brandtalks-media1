import Link from 'react';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8F9FD] flex flex-col items-center justify-center p-4 text-center">
      <div className="bg-white border border-[#EBEDF5] rounded-2xl p-8 max-w-md w-full shadow-crm">
        <h2 className="text-3xl font-bold text-[#17182D] mb-2">404</h2>
        <h3 className="text-lg font-semibold text-[#17182D] mb-1">Page Not Found</h3>
        <p className="text-xs text-[#73788D] mb-6">
          The requested CRM page could not be located.
        </p>
        <a
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#743CF5] to-[#A65CFF] hover:opacity-95 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
        >
          <span>Return to Dashboard</span>
        </a>
      </div>
    </div>
  );
}
