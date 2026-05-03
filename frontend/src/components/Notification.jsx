import { useState, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export default function Notification({ message, type = 'info', onClose, duration = 5000 }) {
  useEffect(() => {
    if (duration) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  const styles = {
    success: 'bg-[#EAF3DE] border-[#639922] text-[#27500A]',
    error: 'bg-[#FCEBEB] border-[#E24B4A] text-[#791F1F]',
    info: 'bg-[#E6F1FB] border-[#378ADD] text-[#0C447C]',
  };

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-[#639922]" />,
    error: <AlertCircle className="w-5 h-5 text-[#E24B4A]" />,
    info: <Info className="w-5 h-5 text-[#378ADD]" />,
  };

  return (
    <div className={`fixed top-5 right-5 z-[9999] flex flex-col min-w-[280px] rounded-xl border shadow-xl animate-in fade-in slide-in-from-top-4 duration-300 overflow-hidden ${styles[type]}`}>
      <div className="flex items-center gap-3 px-4 py-3">
        {icons[type]}
        <p className="text-sm font-semibold pr-2 flex-1">{message}</p>
        <button 
          onClick={onClose}
          className="hover:opacity-70 transition-opacity p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {duration && (
        <div className="h-1 w-full bg-black/5">
          <div 
            className="h-full bg-black/10 animate-shrink" 
            style={{ animationDuration: `${duration}ms` }}
          />
        </div>
      )}
    </div>
  );
}
