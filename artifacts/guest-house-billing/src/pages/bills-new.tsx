import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Printer, Eye } from 'lucide-react';
import {
  useCreateBill,
  useGetNextInvoiceNumber,
  useGetSettings,
  getListBillsQueryKey,
} from '@workspace/api-client-react';
import type { ChargeItem } from '@workspace/api-client-react';

const defaultCharges: ChargeItem[] = [
  { description: 'Room Charge', quantity: 1, rate: 0, amount: 0 },
  { description: 'Food', quantity: 0, rate: 0, amount: 0 },
  { description: 'Laundry', quantity: 0, rate: 0, amount: 0 },
  { description: 'Extra Bed', quantity: 0, rate: 0, amount: 0 },
  { description: 'Room Service', quantity: 0, rate: 0, amount: 0 },
  { description: 'Other Charges', quantity: 0, rate: 0, amount: 0 },
];

export default function BillsNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: nextInvoiceData } = useGetNextInvoiceNumber();
  const { data: settings } = useGetSettings();
  const createBill = useCreateBill();

  // Guest details
  const [guestName, setGuestName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [address, setAddress] = useState('');
  const [idProofType, setIdProofType] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [numberOfGuests, setNumberOfGuests] = useState('1');

  // Stay details
  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState('');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [ratePerNight, setRatePerNight] = useState('');

  // Charges
  const [charges, setCharges] = useState<ChargeItem[]>(defaultCharges);

  // Totals
  const [discount, setDiscount] = useState('0');

  // Payment
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [transactionId, setTransactionId] = useState('');

  // Calculate number of nights
  const numberOfNights = checkInDate && checkOutDate
    ? Math.max(1, Math.ceil((new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 1;

  // Update room charge when nights or rate changes
  useEffect(() => {
    if (ratePerNight) {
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

  const handleSave = (status: 'saved' | 'draft' = 'saved') => {
    if (!guestName || !mobileNumber || !roomNumber || !roomType || !checkInDate || !checkInTime || !checkOutDate || !checkOutTime) {
      toast({
        title: 'Missing fields',
        description: 'Please fill all required fields',
        variant: 'destructive',
      });
      return;
    }

    createBill.mutate(
      {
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
          status,
        },
      },
      {
        onSuccess: (bill) => {
          toast({
            title: 'Bill created',
            description: `Invoice ${bill.invoiceNumber} created successfully`,
          });
          queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
          setLocation(`/bills/${bill.id}`);
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to create bill',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const handlePreview = () => {
    handleSave('draft');
  };

  const handlePrint = () => {
    handleSave('saved');
  };

  return (
    <div className="min-h-[100dvh] bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">New Bill</h1>
            {nextInvoiceData && (
              <p className="text-sm text-muted-foreground mt-1">
                Invoice: {nextInvoiceData.invoiceNumber}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setLocation('/')} data-testid="button-cancel">
              Cancel
            </Button>
            <Button variant="outline" onClick={handlePreview} disabled={createBill.isPending} data-testid="button-preview">
              <Eye className="w-4 h-4 mr-2" />
              Preview
            </Button>
            <Button onClick={() => handleSave('saved')} disabled={createBill.isPending} data-testid="button-save">
              <Save className="w-4 h-4 mr-2" />
              Save Bill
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
                  placeholder="Full name"
                  data-testid="input-guest-name"
                />
              </div>
              <div>
                <Label htmlFor="mobileNumber">Mobile Number *</Label>
                <Input
                  id="mobileNumber"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit mobile"
                  data-testid="input-mobile-number"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full address"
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
                  placeholder="ID number"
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
                  placeholder="e.g., 101"
                  data-testid="input-room-number"
                />
              </div>
              <div>
                <Label htmlFor="roomType">Room Type *</Label>
                <Select value={roomType} onValueChange={setRoomType}>
                  <SelectTrigger id="roomType" data-testid="select-room-type">
                    <SelectValue placeholder="Select room type" />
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
                  placeholder="0.00"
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
                        placeholder="Description"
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
                  placeholder="0.00"
                  data-testid="input-amount-paid"
                />
              </div>
              <div>
                <Label htmlFor="transactionId">Transaction ID</Label>
                <Input
                  id="transactionId"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Optional"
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
