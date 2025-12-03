import { useNavigate } from 'react-router-dom';
import { Settings, CreditCard, Menu } from 'lucide-react';
import { useState } from 'react';

export function TopRightMenu() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="absolute top-6 right-8 z-50">
      <button
        onClick={() => setOpen((o) => !o)}
        className="p-3 bg-white border-2 border-gray-200 rounded-xl shadow hover:bg-gray-50 transition-all flex items-center gap-2"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-gray-700" />
      </button>
      {open && (
        <div className="mt-2 w-48 bg-white border-2 border-gray-200 rounded-xl shadow-lg flex flex-col py-2 animate-fade-in">
          <button
            onClick={() => { setOpen(false); navigate('/settings'); }}
            className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
          >
            <Settings className="w-4 h-4" />
            <span className="text-sm">Settings</span>
          </button>
          <button
            onClick={() => { setOpen(false); navigate('/pricing'); }}
            className="flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
          >
            <CreditCard className="w-4 h-4" />
            <span className="text-sm">Pricing</span>
          </button>
        </div>
      )}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.2s ease-out; }
      `}</style>
    </div>
  );
}