import React from 'react';
import { canShareDelivery, getWhatsAppShareUrl } from '../../utils/deliveryShare';

const WhatsAppIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20.52 3.48A11.93 11.93 0 0012.04 0C5.4 0 .08 5.32.08 11.96c0 2.1.55 4.14 1.6 5.95L0 24l6.27-1.64a11.94 11.94 0 005.77 1.46h.01c6.63 0 11.95-5.32 11.95-11.96 0-3.19-1.25-6.19-3.48-8.38zM12.04 21.8h-.01a9.86 9.86 0 01-5.03-1.38l-.36-.21-3.72.97.99-3.63-.24-.37a9.83 9.83 0 01-1.51-5.22c0-5.43 4.42-9.85 9.86-9.85 2.63 0 5.1 1.03 6.96 2.89a9.78 9.78 0 012.88 6.96c0 5.43-4.42 9.84-9.85 9.84zm5.4-7.37c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.28.17-1.41-.07-.13-.27-.2-.57-.35z" />
  </svg>
);

/**
 * "Share on WhatsApp" for the shop owner: sends the order, customer contact,
 * address and a maps link to a delivery boy. Only shown for accepted
 * home-delivery orders that are not yet delivered.
 */
const ShareDeliveryButton = ({ order, block = false, className = '' }) => {
  if (!canShareDelivery(order)) return null;

  return (
    <a
      href={getWhatsAppShareUrl(order)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1ebe5b] ${
        block ? 'w-full py-3' : ''
      } ${className}`}
    >
      <WhatsAppIcon className="h-4 w-4" />
      Share with delivery boy
    </a>
  );
};

export default ShareDeliveryButton;
