import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DollarSign, Calendar, Download, Edit, Plus } from 'lucide-react';
import { format } from 'date-fns';

// Simplified type for editing payroll to avoid TypeScript recursion
type EditPayroll = {
  id?: string;
  staff_id: string;
  hours_worked: number;
  gross_amount: number;
  deductions: number;
  net_amount: number;
  status: string;
};

type Staff = {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  hourly_rate: number;
  weekly_hours: number;
};

type Payroll = {
  id: string;
  staff_id: string;
  pay_period_start: string;
  pay_period_end: string;
  hours_worked: number;
  gross_amount: number;
  deductions: number;
  net_amount: number;
  status: string;
  payment_date: string | null;
};

export function PayrollManagement() {
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const context = useOutletContext<{ gymId?: string }>();
  const gymId = context?.gymId;
  const [editingPayroll, setEditingPayroll] = useState<EditPayroll | null>(null);

  const staffQuery = useQuery({
    queryKey: ['staff', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.log('No gymId available for staff query');
        return [];
      }
      console.log('Fetching staff for gym:', gymId);
      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, hourly_rate, weekly_hours')
        .eq('gym_id', gymId)
        .eq('role', 'staff')
        .order('last_name');
      if (error) {
        console.error('Error fetching staff:', error);
        toast({
          title: 'Error',
          description: 'Failed to load staff members. Please try again.',
          variant: 'destructive',
        });
        throw error;
      }
      console.log('Staff data fetched:', data);
      return data || [];
    },
    enabled: !!gymId,
  });

  const staff = staffQuery.data as Staff[] || [];
  const staffLoading = staffQuery.isLoading;

  const getPeriodDates = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    switch (selectedPeriod) {
      case 'current':
        return {
          start: new Date(year, month, 1),
          end: new Date(year, month + 1, 0)
        };
      case 'previous':
        return {
          start: new Date(year, month - 1, 1),
          end: new Date(year, month, 0)
        };
      case 'next':
        return {
          start: new Date(year, month + 1, 1),
          end: new Date(year, month + 2, 0)
        };
      default:
        return {
          start: new Date(year, month, 1),
          end: new Date(year, month + 1, 0)
        };
    }
  };

  const periodDates = getPeriodDates();
  const startDateStr = format(periodDates.start, 'yyyy-MM-dd');
  const endDateStr = format(periodDates.end, 'yyyy-MM-dd');

  const payrollQuery = useQuery({
    queryKey: ['payroll', gymId, startDateStr, endDateStr],
    queryFn: async () => {
      if (!gymId) return [];
      const { data, error } = await supabase
        .from('payroll')
        .select('id, staff_id, pay_period_start, pay_period_end, hours_worked, gross_amount, deductions, net_amount, status, payment_date')
        .eq('gym_id', gymId)
        .eq('pay_period_start', startDateStr)
        .eq('pay_period_end', endDateStr);
      if (error) {
        console.error('Error fetching payroll:', error);
        toast({
          title: 'Error',
          description: 'Failed to load payroll data. Please try again.',
          variant: 'destructive',
        });
        throw error;
      }
      return data || [];
    },
    enabled: !!gymId,
  });

  const payroll = payrollQuery.data as Payroll[] || [];
  const payrollLoading = payrollQuery.isLoading;
  const refetchPayroll = payrollQuery.refetch;

  const getPayrollForStaff = (staffId: string) => {
    if (!payroll) return null;
    return payroll.find(p => p.staff_id === staffId);
  };

  const generatePayrollMutation = useMutation({
    mutationFn: async () => {
      if (!staff || !gymId) return;
      
      // Delete existing payroll for the period
      await supabase
        .from('payroll')
        .delete()
        .eq('gym_id', gymId)
        .eq('pay_period_start', startDateStr)
        .eq('pay_period_end', endDateStr);

      // Generate new payroll records
      const newPayroll = staff.map(member => {
        const hoursWorked = member.weekly_hours * 4;
        const grossAmount = hoursWorked * member.hourly_rate;
        const deductions = grossAmount * 0.2;
        const netAmount = grossAmount - deductions;

        return {
          gym_id: gymId,
          staff_id: member.id,
          pay_period_start: startDateStr,
          pay_period_end: endDateStr,
          hours_worked: hoursWorked,
          gross_amount: grossAmount,
          deductions: deductions,
          net_amount: netAmount,
          status: 'pending',
          payment_date: null
        };
      });

      if (newPayroll.length > 0) {
        await supabase.from('payroll').insert(newPayroll);
      }
    },
    onSuccess: () => {
      refetchPayroll();
      toast({
        title: "Success",
        description: "Payroll generated successfully.",
      });
    },
    onError: (error) => {
      console.error('Error generating payroll:', error);
      toast({
        title: "Error",
        description: "Failed to generate payroll.",
        variant: "destructive",
      });
    },
  });

  const approvePayrollMutation = useMutation({
    mutationFn: async () => {
      if (!payroll || !gymId) return;
      const pendingIds = payroll
        .filter(p => p.status === 'pending')
        .map(p => p.id);

      if (pendingIds.length === 0) {
        toast({
          title: "No pending records",
          description: "There are no pending payroll records to approve.",
        });
        return;
      }

      await supabase
        .from('payroll')
        .update({
          status: 'approved',
          payment_date: format(new Date(), 'yyyy-MM-dd')
        })
        .eq('gym_id', gymId)
        .in('id', pendingIds);
    },
    onSuccess: () => {
      refetchPayroll();
      toast({
        title: "Success",
        description: "Payroll approved successfully.",
      });
    },
    onError: (error) => {
      console.error('Error approving payroll:', error);
      toast({
        title: "Error",
        description: "Failed to approve payroll.",
        variant: "destructive",
      });
    },
  });

  const updatePayrollMutation = useMutation({
    mutationFn: async (updatedPayroll: EditPayroll) => {
      if (!updatedPayroll.id) throw new Error('No payroll ID provided');
      
      const updateData = {
        staff_id: updatedPayroll.staff_id,
        hours_worked: updatedPayroll.hours_worked,
        gross_amount: updatedPayroll.gross_amount,
        deductions: updatedPayroll.deductions,
        net_amount: updatedPayroll.net_amount,
        status: updatedPayroll.status
      };
      
      await supabase
        .from('payroll')
        .update(updateData)
        .eq('id', updatedPayroll.id)
        .eq('gym_id', gymId);
    },
    onSuccess: () => {
      refetchPayroll();
      setEditingPayroll(null);
      toast({
        title: "Success",
        description: "Payroll record updated successfully.",
      });
    },
    onError: (error) => {
      console.error('Error updating payroll:', error);
      toast({
        title: "Error",
        description: "Failed to update payroll record.",
        variant: "destructive",
      });
    },
  });

  const addPayrollMutation = useMutation({
    mutationFn: async (newPayroll: EditPayroll) => {
      const insertData = {
        gym_id: gymId,
        staff_id: newPayroll.staff_id,
        pay_period_start: startDateStr,
        pay_period_end: endDateStr,
        hours_worked: newPayroll.hours_worked,
        gross_amount: newPayroll.gross_amount,
        deductions: newPayroll.deductions,
        net_amount: newPayroll.net_amount,
        status: newPayroll.status,
        payment_date: null
      };
      
      await supabase
        .from('payroll')
        .insert(insertData);
    },
    onSuccess: () => {
      refetchPayroll();
      setEditingPayroll(null);
      toast({
        title: "Success",
        description: "New payroll record added successfully.",
      });
    },
    onError: (error) => {
      console.error('Error adding payroll:', error);
      toast({
        title: "Error",
        description: "Failed to add payroll record.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (payrollRecord: Payroll) => {
    setEditingPayroll({
      id: payrollRecord.id,
      staff_id: payrollRecord.staff_id,
      hours_worked: payrollRecord.hours_worked,
      gross_amount: payrollRecord.gross_amount,
      deductions: payrollRecord.deductions,
      net_amount: payrollRecord.net_amount,
      status: payrollRecord.status,
    });
  };

  const handleAdd = () => {
    setEditingPayroll({
      staff_id: staff.length > 0 ? staff[0].id : '',
      hours_worked: 0,
      gross_amount: 0,
      deductions: 0,
      net_amount: 0,
      status: 'pending',
    });
  };

    const handleSave = (updatedPayroll: EditPayroll) => {
      // Validate staff selection
      if (!updatedPayroll.staff_id || updatedPayroll.staff_id === '') {
        toast({
          title: "Validation Error",
          description: "Please select a staff member.",
          variant: "destructive",
        });
        return;
      }

      if (updatedPayroll.id) {
        updatePayrollMutation.mutate(updatedPayroll);
      } else {
        addPayrollMutation.mutate(updatedPayroll);
      }
    };

  const loading = staffLoading || payrollLoading || generatePayrollMutation.isPending || approvePayrollMutation.isPending || updatePayrollMutation.isPending || addPayrollMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <div className="flex items-center">
          <Calendar className="h-5 w-5 mr-2" />
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select pay period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="previous">Previous Month</SelectItem>
              <SelectItem value="current">Current Month</SelectItem>
              <SelectItem value="next">Next Month</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={handleAdd}
            disabled={loading}
            variant="secondary"
            className="flex gap-2 items-center"
          >
            <Plus className="h-4 w-4" />
            Add Payroll
          </Button>
          <Button
            onClick={() => generatePayrollMutation.mutate()}
            disabled={loading}
            className="flex gap-2 items-center"
          >
            <DollarSign className="h-4 w-4" />
            {loading ? "Processing..." : "Generate Payroll"}
          </Button>
          <Button
            onClick={() => approvePayrollMutation.mutate()}
            disabled={loading || !payroll || payroll.length === 0}
          >
            Approve All
          </Button>
          <Button variant="secondary" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Hours</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead className="text-right">Gross</TableHead>
              <TableHead className="text-right">Deductions</TableHead>
              <TableHead className="text-right">Net</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                </TableRow>
              ))
            ) : staff && staff.length > 0 ? (
              staff.map(member => {
                const payrollRecord = getPayrollForStaff(member.id);

                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      {member.first_name} {member.last_name}
                    </TableCell>
                    <TableCell>{member.role}</TableCell>
                    <TableCell className="text-right">
                      {payrollRecord ? payrollRecord.hours_worked : member.weekly_hours * 4}
                    </TableCell>
                    <TableCell className="text-right">${member.hourly_rate.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      ${payrollRecord 
                        ? payrollRecord.gross_amount.toFixed(2) 
                        : (member.hourly_rate * member.weekly_hours * 4).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      ${payrollRecord 
                        ? payrollRecord.deductions.toFixed(2) 
                        : (member.hourly_rate * member.weekly_hours * 4 * 0.2).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      ${payrollRecord 
                        ? payrollRecord.net_amount.toFixed(2) 
                        : (member.hourly_rate * member.weekly_hours * 4 * 0.8).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {payrollRecord ? (
                        <Badge variant={payrollRecord.status === 'approved' ? 'outline' : 'secondary'}>
                          {payrollRecord.status}
                        </Badge>
                      ) : (
                        <Badge variant="destructive">Not generated</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {payrollRecord && (
                        <Button 
                          onClick={() => handleEdit(payrollRecord)} 
                          variant="ghost" 
                          size="sm"
                          disabled={loading}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-4">
                  No staff members found. Add staff to generate payroll.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editingPayroll} onOpenChange={() => setEditingPayroll(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingPayroll?.id ? 'Edit Payroll' : 'Add Payroll'}</DialogTitle>
            <DialogDescription>
              Manage payroll details for a staff member.
            </DialogDescription>
          </DialogHeader>
          {editingPayroll && (
            <form onSubmit={(e) => {
              e.preventDefault();
              handleSave(editingPayroll);
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="staff">Staff Member</Label>
                  <Select
                    value={editingPayroll.staff_id}
                    onValueChange={(value) => setEditingPayroll({ ...editingPayroll, staff_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select staff member" />
                    </SelectTrigger>
                    <SelectContent>
                      {staff?.map(member => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.first_name} {member.last_name} ({member.role})
                        </SelectItem>
                      ))}
                      {(!staff || staff.length === 0) && (
                        <SelectItem value="no-staff" disabled>
                          No staff members found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {staff.length === 0 && (
                    <p className="text-sm text-red-500 mt-1">No staff members available. Add staff first.</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="hours">Hours Worked</Label>
                  <Input
                    id="hours"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingPayroll.hours_worked}
                    onChange={(e) => setEditingPayroll({ 
                      ...editingPayroll, 
                      hours_worked: parseFloat(e.target.value) || 0 
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="gross">Gross Amount</Label>
                  <Input
                    id="gross"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingPayroll.gross_amount}
                    onChange={(e) => setEditingPayroll({ 
                      ...editingPayroll, 
                      gross_amount: parseFloat(e.target.value) || 0 
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="deductions">Deductions</Label>
                  <Input
                    id="deductions"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingPayroll.deductions}
                    onChange={(e) => setEditingPayroll({ 
                      ...editingPayroll, 
                      deductions: parseFloat(e.target.value) || 0 
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="net">Net Amount</Label>
                  <Input
                    id="net"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingPayroll.net_amount}
                    onChange={(e) => setEditingPayroll({ 
                      ...editingPayroll, 
                      net_amount: parseFloat(e.target.value) || 0 
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={editingPayroll.status}
                    onValueChange={(value) => setEditingPayroll({ ...editingPayroll, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter className="mt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditingPayroll(null)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updatePayrollMutation.isPending || addPayrollMutation.isPending || !editingPayroll.staff_id}
                >
                  {updatePayrollMutation.isPending || addPayrollMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}