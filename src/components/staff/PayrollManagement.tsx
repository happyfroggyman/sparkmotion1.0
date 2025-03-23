
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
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
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, Calendar, Download } from 'lucide-react';
import { format } from 'date-fns';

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
  
  // Calculate pay period dates based on selection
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
  
  // Staff query
  const { data: staff, isLoading: staffLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .order('last_name');
      
      if (error) throw error;
      return data as Staff[];
    },
  });
  
  // Payroll query
  const { data: payroll, isLoading: payrollLoading, refetch: refetchPayroll } = useQuery({
    queryKey: ['payroll', startDateStr, endDateStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payroll')
        .select('*')
        .eq('pay_period_start', startDateStr)
        .eq('pay_period_end', endDateStr);
      
      if (error) throw error;
      return data as Payroll[];
    },
  });
  
  // Get payroll record for a staff member
  const getPayrollForStaff = (staffId: string) => {
    if (!payroll) return null;
    return payroll.find(p => p.staff_id === staffId);
  };
  
  // Generate payroll records for the selected period
  const generatePayroll = async () => {
    setIsProcessing(true);
    
    try {
      if (!staff) return;
      
      // Delete existing payroll for the period
      await supabase
        .from('payroll')
        .delete()
        .eq('pay_period_start', startDateStr)
        .eq('pay_period_end', endDateStr);
      
      // Generate new payroll records
      const newPayroll = staff.map(member => {
        const hoursWorked = member.weekly_hours * 4; // Approximate monthly hours
        const grossAmount = hoursWorked * member.hourly_rate;
        const deductions = grossAmount * 0.2; // 20% for taxes, benefits, etc.
        const netAmount = grossAmount - deductions;
        
        return {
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
      
      // Insert new payroll records
      if (newPayroll.length > 0) {
        await supabase.from('payroll').insert(newPayroll);
      }
      
      // Refetch payroll data
      await refetchPayroll();
      
      toast({
        title: "Payroll generated",
        description: "Payroll records have been processed.",
      });
    } catch (error) {
      console.error('Error generating payroll:', error);
      toast({
        title: "Payroll processing failed",
        description: "There was an error generating payroll records.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };
  
  // Approve all pending payroll records
  const approvePayroll = async () => {
    setIsProcessing(true);
    
    try {
      if (!payroll) return;
      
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
      
      // Update status and payment date
      await supabase
        .from('payroll')
        .update({
          status: 'approved',
          payment_date: format(new Date(), 'yyyy-MM-dd')
        })
        .in('id', pendingIds);
      
      // Refetch payroll data
      await refetchPayroll();
      
      toast({
        title: "Payroll approved",
        description: `${pendingIds.length} payroll records have been approved.`,
      });
    } catch (error) {
      console.error('Error approving payroll:', error);
      toast({
        title: "Approval failed",
        description: "There was an error approving payroll records.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };
  
  // If data is loading, show skeletons
  if (staffLoading || payrollLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-6">
          <Skeleton className="h-10 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>
        
        <Skeleton className="h-10 w-full" />
        {Array(5).fill(0).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <div className="flex items-center">
          <Calendar className="h-5 w-5 mr-2" />
          <Select
            value={selectedPeriod}
            onValueChange={setSelectedPeriod}
          >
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
            onClick={generatePayroll}
            disabled={isProcessing}
            className="flex gap-2 items-center"
          >
            <DollarSign className="h-4 w-4" />
            {isProcessing ? "Processing..." : "Generate Payroll"}
          </Button>
          
          <Button
            variant="outline"
            onClick={approvePayroll}
            disabled={isProcessing || !payroll || payroll.length === 0}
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff && staff.length > 0 ? (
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
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-4">
                  No staff members found. Add staff to generate payroll.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
