import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Save } from 'lucide-react';
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from '@workspace/api-client-react';

const SIGNATURE_FONTS = [
  { value: 'Dancing Script', label: 'Dancing Script' },
  { value: 'Great Vibes', label: 'Great Vibes' },
  { value: 'Pacifico', label: 'Pacifico' },
  { value: 'Satisfy', label: 'Satisfy' },
  { value: 'Caveat', label: 'Caveat' },
  { value: 'Parisienne', label: 'Parisienne' },
  { value: 'Allura', label: 'Allura' },
  { value: 'Sacramento', label: 'Sacramento' },
  { value: 'Pinyon Script', label: 'Pinyon Script' },
  { value: 'Alex Brush', label: 'Alex Brush' },
];

const SIGNATURE_SIZES = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

const signatureSizeMap: Record<string, string> = {
  small: '26px',
  medium: '36px',
  large: '50px',
};

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();

  const [guestHouseName, setGuestHouseName] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gstin, setGstin] = useState('');
  const [logo, setLogo] = useState('');
  const [cgstRate, setCgstRate] = useState('9');
  const [sgstRate, setSgstRate] = useState('9');
  const [igstRate, setIgstRate] = useState('0');
  const [thankYouMessage, setThankYouMessage] = useState('');
  const [authorizedSignatory, setAuthorizedSignatory] = useState('');
  // Signature settings
  const [signatureStyle, setSignatureStyle] = useState('Dancing Script');
  const [signatureSize, setSignatureSize] = useState('medium');
  const [signatureColor, setSignatureColor] = useState('#1a3a8a');
  const [showSignature, setShowSignature] = useState(true);
  const [showStamp, setShowStamp] = useState(true);

  useEffect(() => {
    if (settings) {
      setGuestHouseName(settings.guestHouseName);
      setAddress(settings.address);
      setPhoneNumber(settings.phoneNumber);
      setGstin(settings.gstin || '');
      setLogo(settings.logo || '');
      setCgstRate(String(settings.cgstRate || 9));
      setSgstRate(String(settings.sgstRate || 9));
      setIgstRate(String(settings.igstRate || 0));
      setThankYouMessage(settings.thankYouMessage || '');
      setAuthorizedSignatory(settings.authorizedSignatory || '');
      setSignatureStyle(settings.signatureStyle || 'Dancing Script');
      setSignatureSize(settings.signatureSize || 'medium');
      setSignatureColor(settings.signatureColor || '#1a3a8a');
      setShowSignature(settings.showSignature !== false);
      setShowStamp(settings.showStamp !== false);
    }
  }, [settings]);

  const handleSave = () => {
    updateSettings.mutate(
      {
        data: {
          guestHouseName,
          address,
          phoneNumber,
          gstin: gstin || undefined,
          logo: logo || undefined,
          cgstRate: Number(cgstRate),
          sgstRate: Number(sgstRate),
          igstRate: Number(igstRate),
          thankYouMessage: thankYouMessage || undefined,
          authorizedSignatory: authorizedSignatory || undefined,
          signatureStyle,
          signatureSize,
          signatureColor,
          showSignature,
          showStamp,
        },
      },
      {
        onSuccess: () => {
          toast({
            title: 'Settings saved',
            description: 'Your changes have been saved successfully',
          });
          queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to save settings',
            variant: 'destructive',
          });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">Loading settings...</p>
        </main>
      </div>
    );
  }

  const previewFontSize = signatureSizeMap[signatureSize] ?? '36px';

  return (
    <div className="min-h-[100dvh] bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Settings</h1>
          <Button onClick={handleSave} disabled={updateSettings.isPending} data-testid="button-save-settings">
            <Save className="w-4 h-4 mr-2" />
            Save Settings
          </Button>
        </div>

        <div className="space-y-6">
          {/* Guest House Details */}
          <Card>
            <CardHeader>
              <CardTitle>Guest House Details</CardTitle>
              <CardDescription>
                Basic information displayed on invoices
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="guestHouseName">Guest House Name *</Label>
                <Input
                  id="guestHouseName"
                  value={guestHouseName}
                  onChange={(e) => setGuestHouseName(e.target.value)}
                  placeholder="Your Guest House Name"
                  data-testid="input-guest-house-name"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Address *</Label>
                <Textarea
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full address"
                  rows={3}
                  data-testid="input-address"
                />
              </div>
              <div>
                <Label htmlFor="phoneNumber">Phone Number *</Label>
                <Input
                  id="phoneNumber"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contact number"
                  data-testid="input-phone-number"
                />
              </div>
              <div>
                <Label htmlFor="gstin">GSTIN</Label>
                <Input
                  id="gstin"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="GST number (optional)"
                  data-testid="input-gstin"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="logo">Logo URL</Label>
                <Input
                  id="logo"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://example.com/logo.png (optional)"
                  data-testid="input-logo"
                />
                {logo && (
                  <div className="mt-3">
                    <img
                      src={logo}
                      alt="Logo preview"
                      className="h-16 object-contain border border-border rounded p-2"
                      data-testid="img-logo-preview"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tax Rates */}
          <Card>
            <CardHeader>
              <CardTitle>Tax Rates</CardTitle>
              <CardDescription>
                Configure GST percentages for invoices
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="cgstRate">CGST Rate (%)</Label>
                <Input
                  id="cgstRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={cgstRate}
                  onChange={(e) => setCgstRate(e.target.value)}
                  data-testid="input-cgst-rate"
                />
              </div>
              <div>
                <Label htmlFor="sgstRate">SGST Rate (%)</Label>
                <Input
                  id="sgstRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={sgstRate}
                  onChange={(e) => setSgstRate(e.target.value)}
                  data-testid="input-sgst-rate"
                />
              </div>
              <div>
                <Label htmlFor="igstRate">IGST Rate (%)</Label>
                <Input
                  id="igstRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={igstRate}
                  onChange={(e) => setIgstRate(e.target.value)}
                  data-testid="input-igst-rate"
                />
              </div>
            </CardContent>
          </Card>

          {/* Invoice Customization */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Customization</CardTitle>
              <CardDescription>
                Customize the footer of your invoices
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="thankYouMessage">Thank You Message</Label>
                <Textarea
                  id="thankYouMessage"
                  value={thankYouMessage}
                  onChange={(e) => setThankYouMessage(e.target.value)}
                  placeholder="Thank you for choosing our guest house! (optional)"
                  rows={3}
                  data-testid="input-thank-you-message"
                />
              </div>
            </CardContent>
          </Card>

          {/* Invoice Signature Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Signature Settings</CardTitle>
              <CardDescription>
                Configure the auto-generated handwritten signature and company stamp on every invoice
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Authorized Signatory Name */}
              <div>
                <Label htmlFor="authorizedSignatory">Authorized Signatory Name</Label>
                <Input
                  id="authorizedSignatory"
                  value={authorizedSignatory}
                  onChange={(e) => setAuthorizedSignatory(e.target.value)}
                  placeholder="e.g. Ahmed Khan"
                  data-testid="input-authorized-signatory"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This name will appear as a handwritten signature on every invoice.
                </p>
              </div>

              {/* Signature Style */}
              <div>
                <Label htmlFor="signatureStyle">Signature Style</Label>
                <select
                  id="signatureStyle"
                  value={signatureStyle}
                  onChange={(e) => setSignatureStyle(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mt-1"
                  data-testid="select-signature-style"
                >
                  {SIGNATURE_FONTS.map((font) => (
                    <option key={font.value} value={font.value}>
                      {font.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Signature Size */}
              <div>
                <Label htmlFor="signatureSize">Signature Size</Label>
                <select
                  id="signatureSize"
                  value={signatureSize}
                  onChange={(e) => setSignatureSize(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mt-1"
                  data-testid="select-signature-size"
                >
                  {SIGNATURE_SIZES.map((size) => (
                    <option key={size.value} value={size.value}>
                      {size.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Signature Color */}
              <div>
                <Label htmlFor="signatureColor">Signature Color</Label>
                <div className="flex items-center gap-3 mt-1">
                  <input
                    id="signatureColor"
                    type="color"
                    value={signatureColor}
                    onChange={(e) => setSignatureColor(e.target.value)}
                    className="h-10 w-16 rounded border border-input cursor-pointer"
                    data-testid="input-signature-color"
                  />
                  <span className="text-sm text-muted-foreground font-mono">{signatureColor}</span>
                </div>
              </div>

              {/* Signature Preview */}
              {authorizedSignatory && (
                <div className="rounded-lg border border-border bg-gray-50 p-4">
                  <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide font-medium">Signature Preview</p>
                  <div className="bg-white rounded p-3 inline-block min-w-[160px] text-center">
                    <p className="text-xs text-gray-400 mb-1">Manager</p>
                    <div
                      style={{
                        fontFamily: `'${signatureStyle}', cursive`,
                        fontSize: previewFontSize,
                        color: signatureColor,
                        lineHeight: 1.15,
                      }}
                    >
                      {authorizedSignatory}
                    </div>
                    <div className="border-t border-gray-300 pt-1 mt-1">
                      <p className="text-xs text-gray-400">Authorized Signature</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Show/Hide Signature */}
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <p className="font-medium text-sm">Show Signature on Invoice</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Display the handwritten signature on every invoice
                  </p>
                </div>
                <Switch
                  checked={showSignature}
                  onCheckedChange={setShowSignature}
                  data-testid="switch-show-signature"
                />
              </div>

              {/* Show/Hide Company Stamp */}
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <p className="font-medium text-sm">Show Company Stamp on Invoice</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Display the BKC Mumbai Residency stamp on every invoice
                  </p>
                </div>
                <Switch
                  checked={showStamp}
                  onCheckedChange={setShowStamp}
                  data-testid="switch-show-stamp"
                />
              </div>

              {/* Company Stamp Preview */}
              <div className="rounded-lg border border-border bg-gray-50 p-4">
                <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide font-medium">Company Stamp Preview</p>
                <img
                  src={`${import.meta.env.BASE_URL}company-stamp.jpg`}
                  alt="Company Stamp"
                  className="w-20 h-20 object-contain"
                  style={{ mixBlendMode: 'multiply', opacity: 0.88 }}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
