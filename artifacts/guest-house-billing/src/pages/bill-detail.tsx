import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Printer, Eye, ArrowLeft } from 'lucide-react';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

function formatWhatsAppPhone(raw: string): string {
  let phone = raw.replace(/[\s\-\(\)]/g, '');
  if (phone.startsWith('0')) phone = '91' + phone.slice(1);
  if (!phone.startsWith('+') && !phone.startsWith('91')) phone = '91' + phone;
  return phone.replace('+', '');
}
import {
  useGetBill,
  useUpdateBill,
  useGetSettings,
  getGetBillQueryKey,
  getListBillsQueryKey,
} from '@workspace/api-client-react';
import type { ChargeItem } from '@workspace/api-client-react';

export default function BillDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const billId = params.id ? Number(params.id) : null;

  const { data: bill, isLoading } = useGetBill(billId!, {
    query: { enabled: !!billId },
  });
  const { data: settings } = useGetSettings();
  const updateBill = useUpdateBill();

  // State
  const [guestName, setGuestName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [address, setAddress] = useState('');
  const [idProofType, setIdProofType] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [numberOfGuests, setNumberOfGuests] = useState('1');
  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState('');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [ratePerNight, setRatePerNight] = useState('');
  const [charges, setCharges] = useState<ChargeItem[]>([]);
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [transactionId, setTransactionId] = useState('');

  // Initialize form when bill loads
  useEffect(() => {
    if (bill) {
      setGuestName(bill.guestName);
      setMobileNumber(bill.mobileNumber);
      setAddress(bill.address || '');
      setIdProofType(bill.idProofType || '');
      setIdNumber(bill.idNumber || '');
      setNumberOfGuests(String(bill.numberOfGuests));
      setRoomNumber(bill.roomNumber);
      setRoomType(bill.roomType);
      setCheckInDate(bill.checkInDate);
      setCheckInTime(bill.checkInTime);
      setCheckOutDate(bill.checkOutDate);
      setCheckOutTime(bill.checkOutTime);
      setRatePerNight(String(bill.ratePerNight));
      setCharges(bill.charges);
      setDiscount(String(bill.discount));
      setPaymentMethod(bill.paymentMethod);
      setAmountPaid(String(bill.amountPaid));
      setTransactionId(bill.transactionId || '');
    }
  }, [bill]);

  const numberOfNights = checkInDate && checkOutDate
    ? Math.max(1, Math.ceil((new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 1;

  useEffect(() => {
    if (ratePerNight && charges.length > 0) {
      setCharges((prev) =>
        prev.map((charge, idx) =>
          idx === 0
            ? {
                ...charge,
                quantity: numberOfNights,
                rate: Number(ratePerNight),
                amount: numberOfNights * Number(ratePerNight),
              }
            : charge
        )
      );
    }
  }, [numberOfNights, ratePerNight]);

  const updateCharge = (index: number, field: keyof ChargeItem, value: string | number) => {
    setCharges((prev) =>
      prev.map((charge, idx) => {
        if (idx !== index) return charge;
        const updated = { ...charge, [field]: value };
        if (field === 'quantity' || field === 'rate') {
          updated.amount = Number(updated.quantity) * Number(updated.rate);
        }
        return updated;
      })
    );
  };

  const addCharge = () => {
    setCharges((prev) => [
      ...prev,
      { description: '', quantity: 0, rate: 0, amount: 0 },
    ]);
  };

  const removeCharge = (index: number) => {
    if (charges.length > 1) {
      setCharges((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const subtotal = charges.reduce((sum, c) => sum + c.amount, 0);
  const afterDiscount = subtotal - Number(discount);
  const cgst = afterDiscount * ((settings?.cgstRate || 0) / 100);
  const sgst = afterDiscount * ((settings?.sgstRate || 0) / 100);
  const igst = afterDiscount * ((settings?.igstRate || 0) / 100);
  const total = afterDiscount + cgst + sgst + igst;
  const roundOff = Math.round(total) - total;
  const grandTotal = Math.round(total);
  const balance = grandTotal - Number(amountPaid || 0);

  const handleSave = () => {
    if (!billId) return;

    updateBill.mutate(
      {
        id: billId,
        data: {
          guestName,
          mobileNumber,
          address: address || undefined,
          idProofType: idProofType || undefined,
          idNumber: idNumber || undefined,
          numberOfGuests: Number(numberOfGuests),
          roomNumber,
          roomType,
          checkInDate,
          checkInTime,
          checkOutDate,
          checkOutTime,
          numberOfNights,
          ratePerNight: Number(ratePerNight),
          charges,
          subtotal,
          discount: Number(discount),
          cgst,
          sgst,
          igst,
          roundOff,
          grandTotal,
          paymentMethod,
          amountPaid: Number(amountPaid || 0),
          balance,
          transactionId: transactionId || undefined,
          status: 'saved',
        },
      },
      {
        onSuccess: () => {
          toast({
            title: 'Bill updated',
            description: 'Changes saved successfully',
          });
          queryClient.invalidateQueries({ queryKey: getGetBillQueryKey(billId) });
          queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to update bill',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const handlePrint = () => {
    setLocation(`/bills/${billId}/invoice`);
  };

  // Navigate to the invoice page and auto-open the WhatsApp send dialog there
  const handleWhatsApp = () => {
    setLocation(`/bills/${billId}/invoice?share=whatsapp`);
  };

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">Loading bill...</p>
        </main>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">Bill not found</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/bills')} data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Edit Bill</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Invoice: {bill.invoiceNumber}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint} data-testid="button-print">
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            <Button variant="outline" onClick={() => setLocation(`/bills/${billId}/invoice`)} data-testid="button-preview">
              <Eye className="w-4 h-4 mr-2" />
              Preview
            </Button>
            <Button
              onClick={handleWhatsApp}
              className="bg-[#25D366] hover:bg-[#1da851] text-white border-0"
              data-testid="button-whatsapp"
            >
              <WhatsAppIcon className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
            <Button onClick={handleSave} disabled={updateBill.isPending} data-testid="button-save">
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          {/* Guest Details */}
          <Card>
            <CardHeader>
              <CardTitle>Guest Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="guestName">Guest Name *</Label>
                <Input
                  id="guestName"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  data-testid="input-guest-name"
                />
              </div>
              <div>
                <Label htmlFor="mobileNumber">Mobile Number *</Label>
                <Input
                  id="mobileNumber"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  data-testid="input-mobile-number"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  data-testid="input-address"
                />
              </div>
              <div>
                <Label htmlFor="idProofType">ID Proof Type</Label>
                <Select value={idProofType} onValueChange={setIdProofType}>
                  <SelectTrigger id="idProofType" data-testid="select-id-proof-type">
                    <SelectValue placeholder="Select ID type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aadhaar">Aadhaar</SelectItem>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="driving_license">Driving License</SelectItem>
                    <SelectItem value="voter_id">Voter ID</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="idNumber">ID Number</Label>
                <Input
                  id="idNumber"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  data-testid="input-id-number"
                />
              </div>
              <div>
                <Label htmlFor="numberOfGuests">Number of Guests *</Label>
                <Input
                  id="numberOfGuests"
                  type="number"
                  min="1"
                  value={numberOfGuests}
                  onChange={(e) => setNumberOfGuests(e.target.value)}
                  data-testid="input-number-of-guests"
                />
              </div>
            </CardContent>
          </Card>

          {/* Stay Details */}
          <Card>
            <CardHeader>
              <CardTitle>Stay Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="roomNumber">Room Number *</Label>
                <Input
                  id="roomNumber"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  data-testid="input-room-number"
                />
              </div>
              <div>
                <Label htmlFor="roomType">Room Type *</Label>
                <Select value={roomType} onValueChange={setRoomType}>
                  <SelectTrigger id="roomType" data-testid="select-room-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="deluxe">Deluxe</SelectItem>
                    <SelectItem value="suite">Suite</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="checkInDate">Check-in Date *</Label>
                <Input
                  id="checkInDate"
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  data-testid="input-check-in-date"
                />
              </div>
              <div>
                <Label htmlFor="checkInTime">Check-in Time *</Label>
                <Input
                  id="checkInTime"
                  type="time"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  data-testid="input-check-in-time"
                />
              </div>
              <div>
                <Label htmlFor="checkOutDate">Check-out Date *</Label>
                <Input
                  id="checkOutDate"
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  data-testid="input-check-out-date"
                />
              </div>
              <div>
                <Label htmlFor="checkOutTime">Check-out Time *</Label>
                <Input
                  id="checkOutTime"
                  type="time"
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                  data-testid="input-check-out-time"
                />
              </div>
              <div>
                <Label htmlFor="numberOfNights">Number of Nights</Label>
                <Input
                  id="numberOfNights"
                  type="number"
                  value={numberOfNights}
                  disabled
                  className="bg-muted"
                  data-testid="input-number-of-nights"
                />
              </div>
              <div>
                <Label htmlFor="ratePerNight">Rate per Night *</Label>
                <Input
                  id="ratePerNight"
                  type="number"
                  min="0"
                  step="0.01"
                  value={ratePerNight}
                  onChange={(e) => setRatePerNight(e.target.value)}
                  data-testid="input-rate-per-night"
                />
              </div>
            </CardContent>
          </Card>

          {/* Charges */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Charges</CardTitle>
                <Button variant="outline" size="sm" onClick={addCharge} data-testid="button-add-charge">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Row
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-12 gap-3 text-sm font-medium text-muted-foreground">
                  <div className="col-span-5">Description</div>
                  <div className="col-span-2">Quantity</div>
                  <div className="col-span-2">Rate</div>
                  <div className="col-span-2">Amount</div>
                  <div className="col-span-1"></div>
                </div>
                {charges.map((charge, index) => (
                  <div key={index} className="grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-5">
                      <Input
                        value={charge.description}
                        onChange={(e) => updateCharge(index, 'description', e.target.value)}
                        data-testid={`input-charge-description-${index}`}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        min="0"
                        value={charge.quantity}
                        onChange={(e) => updateCharge(index, 'quantity', Number(e.target.value))}
                        data-testid={`input-charge-quantity-${index}`}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={charge.rate}
                        onChange={(e) => updateCharge(index, 'rate', Number(e.target.value))}
                        data-testid={`input-charge-rate-${index}`}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        value={charge.amount.toFixed(2)}
                        disabled
                        className="bg-muted"
                        data-testid={`input-charge-amount-${index}`}
                      />
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCharge(index)}
                        disabled={charges.length === 1}
                        data-testid={`button-remove-charge-${index}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Totals */}
          <Card>
            <CardHeader>
              <CardTitle>Totals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span>Subtotal</span>
                <span className="font-mono" data-testid="text-subtotal">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <Label htmlFor="discount">Discount</Label>
                <Input
                  id="discount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-32 text-right"
                  data-testid="input-discount"
                />
              </div>
              <Separator />
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>CGST ({settings?.cgstRate || 0}%)</span>
                <span className="font-mono" data-testid="text-cgst">₹{cgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>SGST ({settings?.sgstRate || 0}%)</span>
                <span className="font-mono" data-testid="text-sgst">₹{sgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>IGST ({settings?.igstRate || 0}%)</span>
                <span className="font-mono" data-testid="text-igst">₹{igst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>Round Off</span>
                <span className="font-mono" data-testid="text-round-off">₹{roundOff.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center p-3 gold-highlight rounded-lg">
                <span className="text-lg font-bold">Grand Total</span>
                <span className="text-xl font-bold font-mono" data-testid="text-grand-total">₹{grandTotal.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="paymentMethod" data-testid="select-payment-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="split">Split Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amountPaid">Amount Paid</Label>
                <Input
                  id="amountPaid"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  data-testid="input-amount-paid"
                />
              </div>
              <div>
                <Label htmlFor="transactionId">Transaction ID</Label>
                <Input
                  id="transactionId"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  data-testid="input-transaction-id"
                />
              </div>
              <div>
                <Label htmlFor="balance">Balance</Label>
                <Input
                  id="balance"
                  type="number"
                  value={balance.toFixed(2)}
                  disabled
                  className="bg-muted"
                  data-testid="input-balance"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
