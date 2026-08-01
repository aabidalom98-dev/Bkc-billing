import { useEffect, useRef, useState } from 'react';
import { useParams, useLocation, useSearch } from 'wouter';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import { useGetBill, useGetSettings } from '@workspace/api-client-react';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { WhatsAppSendDialog } from '@/components/whatsapp-send-dialog';
import { buildInvoiceHtml } from '@/lib/build-invoice-html';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

/** Returns true if the browser supports sharing files via Web Share API (mobile). */
function supportsFileShar(): boolean {
  try {
    if (typeof navigator === 'undefined' || !navigator.canShare) return false;
    const probe = new File([''], 'test.pdf', { type: 'application/pdf' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

const signatureSizeMap: Record<string, string> = {
  small: '26px',
  medium: '36px',
  large: '50px',
};

export default function Invoice() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const billId = params.id ? Number(params.id) : null;
  const invoiceRef = useRef<HTMLDivElement>(null);

  const { data: bill, isLoading: billLoading } = useGetBill(billId!, {
    query: { enabled: !!billId },
  });
  const { data: settings, isLoading: settingsLoading } = useGetSettings();

  const [dialogOpen, setDialogOpen] = useState(false);
  const canShareDirect = supportsFileShar();

  // Auto-open dialog when navigated from bill-detail with ?share=whatsapp
  useEffect(() => {
    if (search.includes('share=whatsapp') && bill && settings) {
      setDialogOpen(true);
    }
  }, [search, bill, settings]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    window.print();
  };

  const stampSrc = `${import.meta.env.BASE_URL}company-stamp.png`;

  /**
   * Generate the invoice PDF, then:
   *  - Mobile (Web Share API available): share the PDF file directly via the
   *    native OS share sheet. The user picks WhatsApp → PDF arrives as an attachment.
   *  - Desktop fallback: download the PDF and open WhatsApp for each number with
   *    a pre-filled text message.
   */
  const handleSend = async (numbers: string[]) => {
    if (!bill || !settings) return;

    // Pre-load signature font so html2canvas can use it
    const fontFamily = settings.signatureStyle || 'Dancing Script';
    try {
      await document.fonts.load(`500 24px '${fontFamily}'`);
    } catch {
      // Font may already be loaded — continue anyway
    }

    // 1. Build the isolated HTML string (no Tailwind / CSS vars / oklch)
    const htmlContent = buildInvoiceHtml(bill, settings, stampSrc);

    // 2. Mount it off-screen so html2canvas can render it
    const container = document.createElement('div');
    container.setAttribute('style', [
      'position:fixed',
      'top:-99999px',
      'left:-99999px',
      'width:560px',
      'background:#fff',
      'z-index:-1',
    ].join(';'));
    container.innerHTML = htmlContent;
    document.body.appendChild(container);

    try {
      // Let the browser paint it
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

      // 3. Capture with html2canvas
      const canvas = await html2canvas(container, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
      });

      // 4. Build PDF
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pxToMm = (px: number) => (px / (96 * 2)) * 25.4;
      const pageW = pxToMm(canvas.width);
      const pageH = pxToMm(canvas.height);
      const pdf = new jsPDF({
        orientation: pageH > pageW ? 'portrait' : 'landscape',
        unit: 'mm',
        format: [pageW, pageH],
      });
      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH);

      const fileName = `${bill.invoiceNumber}.pdf`;
      const message = `Dear ${bill.guestName},\n\nPlease find your invoice *${bill.invoiceNumber}* from *${settings.guestHouseName}*.\n\nThank you for staying with us!`;

      // 5a. Mobile path — Web Share API with file support
      if (supportsFileShar()) {
        const pdfBlob = pdf.output('blob');
        const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });
        await navigator.share({
          files: [pdfFile],
          title: `Invoice ${bill.invoiceNumber}`,
          text: message,
        });
        return;
      }

      // 5b. Desktop fallback — download PDF + open WhatsApp link for each number
      pdf.save(fileName);

      const waText = encodeURIComponent(
        message +
          '\n\nThe PDF has been downloaded to your device — please tap the 📎 attachment icon in WhatsApp and attach it before sending.',
      );
      numbers.forEach((num, i) => {
        setTimeout(() => {
          window.open(`https://wa.me/${num}?text=${waText}`, '_blank');
        }, i * 1500);
      });
    } finally {
      document.body.removeChild(container);
    }
  };

  if (billLoading || settingsLoading) {
    return (
      <div className="min-h-[100dvh] bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading invoice...</p>
      </div>
    );
  }

  if (!bill || !settings) {
    return (
      <div className="min-h-[100dvh] bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Invoice not found</p>
      </div>
    );
  }

  const sigFontFamily = `'${settings.signatureStyle || 'Dancing Script'}', cursive`;
  const sigFontSize = signatureSizeMap[settings.signatureSize || 'medium'] ?? '36px';
  const sigColor = settings.signatureColor || '#1a3a8a';
  const showSig = settings.showSignature !== false;
  const showStamp = settings.showStamp !== false;

  return (
    <div className="min-h-[100dvh] bg-background">
      {/* WhatsApp send dialog */}
      <WhatsAppSendDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        guestNumber={bill.mobileNumber}
        invoiceNumber={bill.invoiceNumber}
        canShareDirect={canShareDirect}
        onSend={handleSend}
      />

      {/* Action bar - hidden when printing */}
      <div className="no-print border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation(`/bills/${billId}`)}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Bill
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleDownload} data-testid="button-download">
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            <Button
              size="sm"
              onClick={() => setDialogOpen(true)}
              className="bg-[#25D366] hover:bg-[#1da851] text-white border-0"
              data-testid="button-whatsapp"
            >
              <WhatsAppIcon className="w-4 h-4 mr-2" />
              Send WhatsApp
            </Button>
            <Button size="sm" onClick={handlePrint} data-testid="button-print">
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </div>
      </div>

      {/* Invoice content - A5 portrait layout */}
      <main className="container mx-auto px-4 py-8">
        <div
          ref={invoiceRef}
          className="max-w-[148mm] mx-auto bg-white text-black border border-border shadow-xl rounded-lg overflow-hidden print:shadow-none print:border-0 print:rounded-none"
          data-testid="invoice-content"
        >
          <div className="p-8 print:p-0">
            {/* Header */}
            <div className="text-center mb-6">
              {settings.logo && (
                <div className="mb-4">
                  <img
                    src={settings.logo}
                    alt="Logo"
                    className="h-16 mx-auto object-contain"
                    data-testid="img-logo"
                  />
                </div>
              )}
              <h1 className="text-2xl font-bold mb-2">{settings.guestHouseName}</h1>
              <p className="text-sm text-gray-500">{settings.address}</p>
              <p className="text-sm text-gray-500">Phone: {settings.phoneNumber}</p>
              {settings.gstin && (
                <p className="text-sm text-gray-500">GSTIN: {settings.gstin}</p>
              )}
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Invoice details */}
            <div className="flex justify-between mb-6 text-sm">
              <div>
                <p className="font-semibold mb-1">Invoice Number</p>
                <p className="font-mono" data-testid="text-invoice-number">{bill.invoiceNumber}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold mb-1">Date</p>
                <p data-testid="text-invoice-date">
                  {format(new Date(bill.createdAt), 'dd MMM yyyy')}
                </p>
              </div>
            </div>

            {/* Guest details */}
            <div className="mb-6">
              <h2 className="font-semibold mb-3 text-sm uppercase tracking-wide">Guest Details</h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Name:</span>{' '}
                  <span className="font-medium" data-testid="text-guest-name">{bill.guestName}</span>
                </div>
                <div>
                  <span className="text-gray-500">Mobile:</span>{' '}
                  <span className="font-mono" data-testid="text-guest-mobile">{bill.mobileNumber}</span>
                </div>
                {bill.address && (
                  <div className="col-span-2">
                    <span className="text-gray-500">Address:</span>{' '}
                    <span data-testid="text-guest-address">{bill.address}</span>
                  </div>
                )}
                {bill.idProofType && (
                  <>
                    <div>
                      <span className="text-gray-500">ID Type:</span>{' '}
                      <span className="capitalize" data-testid="text-id-type">{bill.idProofType.replace('_', ' ')}</span>
                    </div>
                    {bill.idNumber && (
                      <div>
                        <span className="text-gray-500">ID Number:</span>{' '}
                        <span data-testid="text-id-number">{bill.idNumber}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Stay details */}
            <div className="mb-6">
              <h2 className="font-semibold mb-3 text-sm uppercase tracking-wide">Stay Details</h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Room:</span>{' '}
                  <span className="font-medium" data-testid="text-room">{bill.roomNumber} ({bill.roomType})</span>
                </div>
                <div>
                  <span className="text-gray-500">Guests:</span>{' '}
                  <span data-testid="text-guests">{bill.numberOfGuests}</span>
                </div>
                <div>
                  <span className="text-gray-500">Check-in:</span>{' '}
                  <span data-testid="text-check-in">
                    {format(new Date(bill.checkInDate), 'dd MMM yyyy')} {bill.checkInTime}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Check-out:</span>{' '}
                  <span data-testid="text-check-out">
                    {format(new Date(bill.checkOutDate), 'dd MMM yyyy')} {bill.checkOutTime}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Nights:</span>{' '}
                  <span data-testid="text-nights">{bill.numberOfNights}</span>
                </div>
              </div>
            </div>

            <hr className="my-6 border-gray-200" />

            {/* Charges table */}
            <div className="mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 font-semibold">Description</th>
                    <th className="text-center py-2 font-semibold w-16">Qty</th>
                    <th className="text-right py-2 font-semibold w-20">Rate</th>
                    <th className="text-right py-2 font-semibold w-24">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.charges
                    .filter((c) => c.amount > 0)
                    .map((charge, index) => (
                      <tr key={index} className="border-b border-gray-100">
                        <td className="py-2" data-testid={`charge-description-${index}`}>{charge.description}</td>
                        <td className="text-center py-2" data-testid={`charge-quantity-${index}`}>{charge.quantity}</td>
                        <td className="text-right py-2 font-mono" data-testid={`charge-rate-${index}`}>
                          ₹{Number(charge.rate).toFixed(2)}
                        </td>
                        <td className="text-right py-2 font-mono" data-testid={`charge-amount-${index}`}>
                          ₹{Number(charge.amount).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Tax summary */}
            <div className="mb-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono" data-testid="text-subtotal">₹{Number(bill.subtotal).toFixed(2)}</span>
              </div>
              {Number(bill.discount) > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Discount</span>
                  <span className="font-mono" data-testid="text-discount">-₹{Number(bill.discount).toFixed(2)}</span>
                </div>
              )}
              {Number(bill.cgst) > 0 && (
                <div className="flex justify-between text-gray-500">
                  <span>CGST ({settings.cgstRate}%)</span>
                  <span className="font-mono" data-testid="text-invoice-cgst">₹{Number(bill.cgst).toFixed(2)}</span>
                </div>
              )}
              {Number(bill.sgst) > 0 && (
                <div className="flex justify-between text-gray-500">
                  <span>SGST ({settings.sgstRate}%)</span>
                  <span className="font-mono" data-testid="text-invoice-sgst">₹{Number(bill.sgst).toFixed(2)}</span>
                </div>
              )}
              {Number(bill.igst) > 0 && (
                <div className="flex justify-between text-gray-500">
                  <span>IGST ({settings.igstRate}%)</span>
                  <span className="font-mono" data-testid="text-invoice-igst">₹{Number(bill.igst).toFixed(2)}</span>
                </div>
              )}
              {Number(bill.roundOff) !== 0 && (
                <div className="flex justify-between text-gray-500">
                  <span>Round Off</span>
                  <span className="font-mono" data-testid="text-invoice-round-off">
                    {Number(bill.roundOff) > 0 ? '+' : ''}₹{Number(bill.roundOff).toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            <hr className="my-4 border-gray-200" />

            {/* Grand total */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-6">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-900">Grand Total</span>
                <span className="text-2xl font-bold font-mono text-gray-900" data-testid="text-invoice-grand-total">
                  ₹{Number(bill.grandTotal).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Payment info */}
            <div className="mb-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Payment Method:</span>
                <span className="font-medium capitalize" data-testid="text-payment-method">
                  {bill.paymentMethod.replace('_', ' ')}
                </span>
              </div>
              {bill.transactionId && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Transaction ID:</span>
                  <span className="font-mono" data-testid="text-transaction-id">{bill.transactionId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Amount Paid:</span>
                <span className="font-mono" data-testid="text-amount-paid">₹{Number(bill.amountPaid).toFixed(2)}</span>
              </div>
              {Number(bill.balance) > 0 && (
                <div className="flex justify-between text-red-600 font-semibold">
                  <span>Balance Due:</span>
                  <span className="font-mono" data-testid="text-balance-due">₹{Number(bill.balance).toFixed(2)}</span>
                </div>
              )}
            </div>

            <hr className="my-4 border-gray-200" />

            {/* Footer: Thank You + Stamp + Signature */}
            <div className="text-sm">
              {settings.thankYouMessage && (
                <p className="text-center text-gray-500 italic mb-4" data-testid="text-thank-you">
                  {settings.thankYouMessage}
                </p>
              )}

              {/* Stamp left, Signatory right */}
              <div className="flex items-end justify-between mt-2 min-h-[90px]">
                {/* Company Stamp – left side (transparent PNG) */}
                {showStamp ? (
                  <div className="flex-shrink-0" data-testid="company-stamp">
                    <img
                      src={stampSrc}
                      alt="Company Stamp"
                      className="w-[96px] h-[96px] object-contain"
                      style={{ opacity: 0.92 }}
                    />
                  </div>
                ) : (
                  <div />
                )}

                {/* Authorized Signatory – right side */}
                {settings.authorizedSignatory && showSig ? (
                  <div className="text-center flex-shrink-0" data-testid="signatory-section">
                    <p className="text-sm font-semibold text-gray-700 mb-0.5">
                      For {settings.guestHouseName}
                    </p>
                    <p className="text-xs text-gray-500 mb-1">Manager</p>
                    <div
                      style={{
                        fontFamily: sigFontFamily,
                        fontSize: sigFontSize,
                        color: sigColor,
                        lineHeight: 1.15,
                        userSelect: 'none',
                      }}
                      data-testid="text-signature"
                    >
                      {settings.authorizedSignatory}
                    </div>
                    <div className="border-t border-gray-400 pt-1 mt-1 w-40 mx-auto">
                      <p className="text-xs text-gray-500" data-testid="text-signatory">Authorized Signature</p>
                    </div>
                  </div>
                ) : (
                  <div />
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
