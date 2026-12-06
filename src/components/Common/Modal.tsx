import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useDialogFocus } from '../../hooks/useDialogFocus';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-full mx-4',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(modalRef, isOpen, onClose);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      const previousOverflow = document.body.style.overflow;
      document.addEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'hidden';
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.body.style.overflow = previousOverflow;
      };
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[var(--color-overlay)] backdrop-blur-sm animate-overlay-in">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative w-full ${sizeClasses[size]} bg-panel border border-line md:rounded-xl shadow-2xl animate-modal-in md:max-h-[85vh] max-h-[90vh] rounded-t-xl md:rounded-t-xl`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-line sticky top-0 bg-panel z-10">
          <h2 id={titleId} className="text-[15px] font-semibold text-fg">{title}</h2>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="p-1 text-fg-3 hover:text-fg hover:bg-surface-hover rounded-md transition-colors"
              aria-label="关闭"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 52px)' }}>
          {children}
        </div>
      </div>
    </div>
  );
};
