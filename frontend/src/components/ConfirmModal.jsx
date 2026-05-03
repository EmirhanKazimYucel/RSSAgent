import { X, AlertTriangle } from 'lucide-react';

export default function ConfirmModal({ isOpen, title, message, onConfirm, onCancel, confirmText = "Sil", cancelText = "Vazgeç" }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onCancel}
      />
      
      {/* Modal Content */}
      <div className="relative bg-background-primary w-full max-w-sm rounded-2xl shadow-2xl border border-border-tertiary overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#FCEBEB] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#E24B4A]" />
            </div>
            <h3 className="text-lg font-bold text-text-primary leading-tight">
              {title}
            </h3>
          </div>
          
          <p className="text-sm text-text-secondary leading-relaxed mb-8">
            {message}
          </p>
          
          <div className="flex gap-3">
            <button 
              onClick={onCancel}
              className="flex-1 py-2.5 text-sm font-semibold rounded-xl bg-background-secondary text-text-primary hover:bg-border-tertiary transition-colors"
            >
              {cancelText}
            </button>
            <button 
              onClick={onConfirm}
              className="flex-1 py-2.5 text-sm font-semibold rounded-xl bg-[#E24B4A] text-white hover:bg-[#791F1F] transition-colors shadow-lg shadow-red-500/20"
            >
              {confirmText}
            </button>
          </div>
        </div>
        
        <button 
          onClick={onCancel}
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-background-secondary text-text-tertiary transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
