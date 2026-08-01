import { useState } from 'react';
import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Search, Plus, Eye, Trash2, Printer } from 'lucide-react';
import { useListBills, useDeleteBill, getListBillsQueryKey } from '@workspace/api-client-react';
import { format } from 'date-fns';

export default function BillsList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: bills = [], isLoading } = useListBills({ search: searchQuery });
  const deleteBill = useDeleteBill();

  const handleDelete = () => {
    if (deleteId === null) return;

    deleteBill.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          toast({
            title: 'Bill deleted',
            description: 'Bill has been deleted successfully',
          });
          queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
          setDeleteId(null);
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to delete bill',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      saved: 'default',
      draft: 'secondary',
      printed: 'outline',
    };
    return (
      <Badge variant={variants[status] || 'default'} data-testid={`badge-status-${status}`}>
        {status}
      </Badge>
    );
  };

  return (
    <div className="min-h-[100dvh] bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Saved Bills</h1>
          <Link href="/bills/new">
            <Button data-testid="button-new-bill">
              <Plus className="w-4 h-4 mr-2" />
              New Bill
            </Button>
          </Link>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by guest name, mobile, room, or invoice number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Loading bills...
            </CardContent>
          </Card>
        ) : bills.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">
                {searchQuery ? 'No bills found matching your search' : 'No bills created yet'}
              </p>
              <Link href="/bills/new">
                <Button data-testid="button-create-first-bill">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Bill
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Guest Name</TableHead>
                      <TableHead>Mobile</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Check-in</TableHead>
                      <TableHead>Grand Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bills.map((bill) => (
                      <TableRow key={bill.id} data-testid={`row-bill-${bill.id}`}>
                        <TableCell className="font-mono font-medium">
                          {bill.invoiceNumber}
                        </TableCell>
                        <TableCell>{bill.guestName}</TableCell>
                        <TableCell className="font-mono">{bill.mobileNumber}</TableCell>
                        <TableCell>{bill.roomNumber}</TableCell>
                        <TableCell>
                          {format(new Date(bill.checkInDate), 'dd MMM yyyy')}
                        </TableCell>
                        <TableCell className="font-mono font-semibold">
                          ₹{bill.grandTotal.toFixed(2)}
                        </TableCell>
                        <TableCell>{getStatusBadge(bill.status)}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/bills/${bill.id}`}>
                              <Button variant="ghost" size="icon" data-testid={`button-view-${bill.id}`}>
                                <Eye className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Link href={`/bills/${bill.id}/invoice`}>
                              <Button variant="ghost" size="icon" data-testid={`button-print-${bill.id}`}>
                                <Printer className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteId(bill.id)}
                              data-testid={`button-delete-${bill.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Bill</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this bill? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
