import React from 'react';
import { Mail } from 'lucide-react';

interface AppFooterProps {
  onSelectTab: (tab: any) => void;
}

export const AppFooter: React.FC<AppFooterProps> = ({ onSelectTab }) => {
  return (
    <footer className="mt-14 bg-[#060F1C] border-t border-amber-500/20 text-white py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Dragon Crest & Business Branding */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-50/95 p-1 border border-amber-400/40 flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/logo26_f3eafe74.jpg"
              alt="AyilaAcademy Inc. Dragon Logo - Courageous Minds Flourish"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-white font-serif">
              AyilaAcademy Inc.
            </h3>
            <p className="text-xs text-slate-400">
              Ashley Ragland · <span className="text-amber-200/90">Courageous Minds Flourish</span>
            </p>
          </div>
        </div>

        {/* Contact Email & Quick Link */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-xs">
          <a
            href="mailto:Admin@AyilaAcademy.Net?subject=C.J.%20Family%20Chore%20Tracker%20Inquiry"
            className="text-amber-300 font-medium hover:underline flex items-center gap-1.5 whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Admin@AyilaAcademy.Net</span>
          </a>

          <button
            type="button"
            onClick={() => onSelectTab('contact')}
            className="px-3.5 py-2 text-xs font-semibold bg-[#0C1D33] hover:bg-[#122947] text-amber-100 border border-amber-500/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Contact Us →
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-6 pt-4 border-t border-white/5 text-center sm:text-left text-[11px] text-slate-500">
        © {new Date().getFullYear()} AyilaAcademy Inc. · C. J.&apos;s Family Chore Tracker
      </div>
    </footer>
  );
};
