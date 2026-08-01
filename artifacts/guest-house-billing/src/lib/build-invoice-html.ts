/**
 * Generates a fully self-contained invoice HTML string with ONLY inline styles
 * and hardcoded hex colors — no Tailwind, no CSS variables, no oklch().
 * Safe to pass directly to html2canvas.
 *
 * @param stampSrc - URL of the company stamp image (e.g. /company-stamp.jpg)
 */

import { format } from 'date-fns';
import type { BillResponse, SettingsResponse } from '@workspace/api-client-react';

const signatureSizePx: Record<string, string> = {
  small: '26px',
  medium: '36px',
  large: '50px',
};

export function buildInvoiceHtml(
  bill: BillResponse,
  settings: SettingsResponse,
  stampSrc?: string,
): string {
  const fmt = (n: number | string) => `₹${Number(n).toFixed(2)}`;
  const dateStr = (d: string) => format(new Date(d), 'dd MMM yyyy');

  const charges = (bill.charges as Array<{ description: string; quantity: number; rate: number; amount: number }>)
    .filter((c) => Number(c.amount) > 0);

  const chargeRows = charges
    .map(
      (c) => `
      <tr style="border-bottom:1px solid #e5e7eb">
        <td style="padding:6px 4px;font-size:13px">${c.description}</td>
        <td style="padding:6px 4px;font-size:13px;text-align:center">${c.quantity}</td>
        <td style="padding:6px 4px;font-size:13px;text-align:right;font-family:monospace">${fmt(c.rate)}</td>
        <td style="padding:6px 4px;font-size:13px;text-align:right;font-family:monospace">${fmt(c.amount)}</td>
      </tr>`,
    )
    .join('');

  const logoHtml = settings.logo
    ? `<img src="${settings.logo}" style="height:60px;margin:0 auto 12px;display:block;object-fit:contain" />`
    : '';

  const gstinHtml = settings.gstin
    ? `<div style="font-size:12px;color:#6b7280">GSTIN: ${settings.gstin}</div>`
    : '';

  const addressHtml = bill.address
    ? `<tr><td colspan="2" style="padding:3px 0;font-size:13px"><span style="color:#6b7280">Address:</span> ${bill.address}</td></tr>`
    : '';

  const idHtml =
    bill.idProofType
      ? `<tr>
          <td style="padding:3px 0;font-size:13px"><span style="color:#6b7280">ID Type:</span> ${bill.idProofType.replace('_', ' ')}</td>
          <td style="padding:3px 0;font-size:13px">${bill.idNumber ? `<span style="color:#6b7280">ID No:</span> ${bill.idNumber}` : ''}</td>
         </tr>`
      : '';

  const thankYouHtml = settings.thankYouMessage
    ? `<div style="text-align:center;font-size:13px;color:#6b7280;font-style:italic;margin-bottom:10px">${settings.thankYouMessage}</div>`
    : '';

  // Signature font and size
  const sigFontFamily = settings.signatureStyle || 'Dancing Script';
  const sigFontSize = signatureSizePx[settings.signatureSize || 'medium'] ?? '36px';
  const sigColor = settings.signatureColor || '#1a3a8a';
  const showSig = settings.showSignature !== false;
  const showStamp = settings.showStamp !== false;

  const signatoryHtml = settings.authorizedSignatory && showSig
    ? `<div style="text-align:center">
        <div style="font-size:13px;font-weight:600;color:#374151;margin-bottom:2px">For ${settings.guestHouseName}</div>
        <div style="font-size:11px;color:#6b7280;margin-bottom:4px">Manager</div>
        <div style="font-family:'${sigFontFamily}',cursive;font-size:${sigFontSize};color:${sigColor};line-height:1.15">
          ${settings.authorizedSignatory}
        </div>
        <div style="border-top:1px solid #9ca3af;padding-top:6px;margin-top:4px;width:160px;margin-left:auto;margin-right:auto">
          <div style="font-size:11px;color:#6b7280">Authorized Signature</div>
        </div>
       </div>`
    : '';

  const stampHtml = stampSrc && showStamp
    ? `<div style="flex-shrink:0">
        <img src="${stampSrc}" style="width:96px;height:96px;object-fit:contain;opacity:0.92" />
       </div>`
    : '';

  const footerBottomHtml = (stampHtml || signatoryHtml)
    ? `<div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:12px;min-height:90px">
        ${stampHtml || '<div></div>'}
        ${signatoryHtml || '<div></div>'}
       </div>`
    : '';

  return `
<div style="font-family:Arial,Helvetica,sans-serif;background:#fff;color:#111827;width:540px;padding:24px 28px;box-sizing:border-box">

  <style>
    @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;500&family=Great+Vibes&family=Pacifico&family=Satisfy&family=Caveat:wght@400;500&family=Parisienne&family=Allura&family=Sacramento&family=Pinyon+Script&family=Alex+Brush&display=swap');
  </style>

  <!-- Header -->
  <div style="text-align:center;margin-bottom:12px;padding-bottom:10px;border-bottom:2px solid #111827">
    ${logoHtml}
    <div style="font-size:18px;font-weight:700;margin-bottom:3px">${settings.guestHouseName}</div>
    <div style="font-size:11px;color:#6b7280;line-height:1.4">${settings.address}</div>
    <div style="font-size:11px;color:#6b7280">Phone: ${settings.phoneNumber}</div>
    ${gstinHtml}
  </div>

  <!-- Invoice meta -->
  <div style="display:flex;justify-content:space-between;margin-bottom:10px">
    <div>
      <div style="font-size:10px;font-weight:600;text-transform:uppercase;color:#6b7280;margin-bottom:1px">Invoice No.</div>
      <div style="font-family:monospace;font-size:13px;font-weight:700">${bill.invoiceNumber}</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:10px;font-weight:600;text-transform:uppercase;color:#6b7280;margin-bottom:1px">Date</div>
      <div style="font-size:12px">${dateStr(bill.createdAt)}</div>
    </div>
  </div>

  <!-- Guest + Stay details side by side -->
  <table style="width:100%;border-collapse:collapse;margin-bottom:10px;border:1px solid #e5e7eb;border-radius:4px">
    <tr style="background:#f9fafb">
      <td colspan="2" style="padding:5px 8px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#374151;border-bottom:1px solid #e5e7eb">Guest Details</td>
    </tr>
    <tr>
      <td style="padding:4px 8px;font-size:12px;width:50%"><span style="color:#6b7280">Name:</span> <strong>${bill.guestName}</strong></td>
      <td style="padding:4px 8px;font-size:12px"><span style="color:#6b7280">Mobile:</span> <span style="font-family:monospace">${bill.mobileNumber}</span></td>
    </tr>
    ${addressHtml}
    ${idHtml}
    <tr style="background:#f9fafb">
      <td colspan="2" style="padding:5px 8px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#374151;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">Stay Details</td>
    </tr>
    <tr>
      <td style="padding:4px 8px;font-size:12px"><span style="color:#6b7280">Room:</span> ${bill.roomNumber} (${bill.roomType})</td>
      <td style="padding:4px 8px;font-size:12px"><span style="color:#6b7280">Guests:</span> ${bill.numberOfGuests}</td>
    </tr>
    <tr>
      <td style="padding:4px 8px;font-size:12px"><span style="color:#6b7280">Check-in:</span> ${dateStr(bill.checkInDate)} ${bill.checkInTime}</td>
      <td style="padding:4px 8px;font-size:12px"><span style="color:#6b7280">Check-out:</span> ${dateStr(bill.checkOutDate)} ${bill.checkOutTime}</td>
    </tr>
    <tr>
      <td style="padding:4px 8px 6px;font-size:12px"><span style="color:#6b7280">Nights:</span> ${bill.numberOfNights}</td>
      <td></td>
    </tr>
  </table>

  <!-- Charges table -->
  <table style="width:100%;border-collapse:collapse;margin-bottom:8px;border:1px solid #e5e7eb">
    <thead>
      <tr style="background:#f9fafb;border-bottom:1px solid #e5e7eb">
        <th style="text-align:left;padding:5px 8px;font-size:11px;font-weight:700">Description</th>
        <th style="text-align:center;padding:5px 4px;font-size:11px;font-weight:700;width:40px">Qty</th>
        <th style="text-align:right;padding:5px 8px;font-size:11px;font-weight:700;width:76px">Rate</th>
        <th style="text-align:right;padding:5px 8px;font-size:11px;font-weight:700;width:84px">Amount</th>
      </tr>
    </thead>
    <tbody>${chargeRows}</tbody>
  </table>

  <!-- Tax + Total block -->
  <table style="width:100%;border-collapse:collapse;margin-bottom:10px">
    <tr><td style="padding:2px 8px;font-size:12px;text-align:right;color:#374151;width:70%">Subtotal</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace">${fmt(bill.subtotal)}</td></tr>
    ${Number(bill.discount) > 0 ? `<tr><td style="padding:2px 8px;font-size:12px;text-align:right;color:#dc2626">Discount</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace;color:#dc2626">-${fmt(bill.discount)}</td></tr>` : ''}
    ${Number(bill.cgst) > 0 ? `<tr><td style="padding:2px 8px;font-size:12px;text-align:right;color:#6b7280">CGST (${settings.cgstRate}%)</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace;color:#6b7280">${fmt(bill.cgst)}</td></tr>` : ''}
    ${Number(bill.sgst) > 0 ? `<tr><td style="padding:2px 8px;font-size:12px;text-align:right;color:#6b7280">SGST (${settings.sgstRate}%)</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace;color:#6b7280">${fmt(bill.sgst)}</td></tr>` : ''}
    ${Number(bill.igst) > 0 ? `<tr><td style="padding:2px 8px;font-size:12px;text-align:right;color:#6b7280">IGST (${settings.igstRate}%)</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace;color:#6b7280">${fmt(bill.igst)}</td></tr>` : ''}
    ${Number(bill.roundOff) !== 0 ? `<tr><td style="padding:2px 8px;font-size:12px;text-align:right;color:#6b7280">Round Off</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace;color:#6b7280">${Number(bill.roundOff) > 0 ? '+' : ''}${fmt(bill.roundOff)}</td></tr>` : ''}
  </table>

  <!-- Grand total -->
  <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:10px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
    <span style="font-size:14px;font-weight:700">Grand Total</span>
    <span style="font-size:20px;font-weight:700;font-family:monospace">${fmt(bill.grandTotal)}</span>
  </div>

  <!-- Payment -->
  <table style="width:100%;border-collapse:collapse;margin-bottom:10px">
    <tr><td style="padding:2px 8px;font-size:12px;color:#6b7280">Payment Method</td><td style="padding:2px 8px;font-size:12px;text-align:right;text-transform:capitalize">${bill.paymentMethod.replace('_', ' ')}</td></tr>
    ${bill.transactionId ? `<tr><td style="padding:2px 8px;font-size:12px;color:#6b7280">Transaction ID</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace">${bill.transactionId}</td></tr>` : ''}
    <tr><td style="padding:2px 8px;font-size:12px;color:#6b7280">Amount Paid</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace">${fmt(bill.amountPaid)}</td></tr>
    ${Number(bill.balance) > 0 ? `<tr><td style="padding:2px 8px;font-size:12px;font-weight:600;color:#dc2626">Balance Due</td><td style="padding:2px 8px;font-size:12px;text-align:right;font-family:monospace;font-weight:600;color:#dc2626">${fmt(bill.balance)}</td></tr>` : ''}
  </table>

  <!-- Footer: Thank You + Stamp (left) + Signature (right) -->
  <div style="border-top:1px solid #e5e7eb;padding-top:10px">
    ${thankYouHtml}
    ${footerBottomHtml}
  </div>

</div>`;
}
