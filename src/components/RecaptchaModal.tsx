import { X } from 'lucide-react';
import ReCAPTCHA from 'react-google-recaptcha';
import { useRef, useEffect } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (token: string | null) => void;
}

export default function RecaptchaModal({ isOpen, onClose, onVerify }: Props) {
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleVerify = (token: string | null) => {
    onVerify(token);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div ref={modalRef} className="bg-white rounded-2xl p-8 max-w-md w-full relative transform hover:scale-[1.02] transition-all duration-300">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <X size={24} />
        </button>
        <h2 className="text-2xl font-bold text-center mb-6">Verify you're human</h2>
        <div className="flex justify-center">
          <ReCAPTCHA
            ref={recaptchaRef}
            sitekey="6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
            onChange={handleVerify}
            theme="light"
          />
        </div>
      </div>
    </div>
  );
}