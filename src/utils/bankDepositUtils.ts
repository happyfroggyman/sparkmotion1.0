import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export interface Transaction {
  id: string;
  date: Date;
  type: 'payment' | 'sale';
  description: string;
  studentName?: string;
  amount: number;
  paymentMethod: string;
  deposited: boolean;
  depositDate?: Date;
  depositBatchId?: string;
  notes?: string;
}

export interface DepositSummary {
  totalCash: number;
  totalCheck: number;
  totalDeposited: number;
  totalPending: number;
  transactions: Transaction[];
}

export const getDailyTransactions = async (
  gymId: string,
  startDate: Date,
  endDate: Date,
  paymentMethod?: string,
  depositStatus?: 'deposited' | 'pending' | 'all'
): Promise<Transaction[]> => {
  try {
    const transactions: Transaction[] = [];

    // Fetch payments
    let paymentsQuery = supabase
      .from('payments')
      .select(`
        id,
        amount,
        payment_date,
        description,
        payment_method,
        payment_notes,
        deposited,
        deposit_date,
        deposit_batch_id,
        student_id,
        students (
          first_name,
          last_name
        )
      `)
      .eq('gym_id', gymId)
      .gte('payment_date', startDate.toISOString())
      .lte('payment_date', endDate.toISOString())
      .eq('paid', true);

    if (paymentMethod && paymentMethod !== 'all') {
      paymentsQuery = paymentsQuery.eq('payment_method', paymentMethod);
    }

    if (depositStatus === 'deposited') {
      paymentsQuery = paymentsQuery.eq('deposited', true);
    } else if (depositStatus === 'pending') {
      paymentsQuery = paymentsQuery.eq('deposited', false);
    }

    const { data: payments, error: paymentsError } = await paymentsQuery;

    if (paymentsError) throw paymentsError;

    // Add payments to transactions
    if (payments) {
      payments.forEach((payment: any) => {
        if (payment.payment_method === 'cash' || payment.payment_method === 'check') {
          transactions.push({
            id: payment.id,
            date: new Date(payment.payment_date),
            type: 'payment',
            description: payment.description || 'Payment',
            studentName: payment.students ? `${payment.students.first_name} ${payment.students.last_name}` : undefined,
            amount: parseFloat(payment.amount),
            paymentMethod: payment.payment_method,
            deposited: payment.deposited,
            depositDate: payment.deposit_date ? new Date(payment.deposit_date) : undefined,
            depositBatchId: payment.deposit_batch_id,
            notes: payment.payment_notes
          });
        }
      });
    }

    // Fetch inventory sales
    let salesQuery = supabase
      .from('inventory_sales')
      .select('*')
      .eq('gym_id', gymId)
      .gte('sale_date', startDate.toISOString())
      .lte('sale_date', endDate.toISOString());

    if (paymentMethod && paymentMethod !== 'all') {
      salesQuery = salesQuery.eq('payment_method', paymentMethod);
    }

    if (depositStatus === 'deposited') {
      salesQuery = salesQuery.eq('deposited', true);
    } else if (depositStatus === 'pending') {
      salesQuery = salesQuery.eq('deposited', false);
    }

    const { data: sales, error: salesError } = await salesQuery;

    if (salesError) throw salesError;

    // Add sales to transactions
    if (sales) {
      sales.forEach((sale: any) => {
        if (sale.payment_method === 'cash' || sale.payment_method === 'check') {
          transactions.push({
            id: sale.id,
            date: new Date(sale.sale_date),
            type: 'sale',
            description: 'Merchandise Sale',
            amount: parseFloat(sale.sale_amount),
            paymentMethod: sale.payment_method || 'cash',
            deposited: sale.deposited,
            depositDate: sale.deposit_date ? new Date(sale.deposit_date) : undefined,
            depositBatchId: sale.deposit_batch_id
          });
        }
      });
    }

    // Sort by date descending
    transactions.sort((a, b) => b.date.getTime() - a.date.getTime());

    return transactions;
  } catch (error) {
    console.error('Error fetching daily transactions:', error);
    throw error;
  }
};

export const getUndepositedTransactions = async (gymId: string): Promise<Transaction[]> => {
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);

  return getDailyTransactions(gymId, thirtyDaysAgo, today, undefined, 'pending');
};

export const getDepositSummary = (transactions: Transaction[]): DepositSummary => {
  const summary = {
    totalCash: 0,
    totalCheck: 0,
    totalDeposited: 0,
    totalPending: 0,
    transactions
  };

  transactions.forEach(transaction => {
    if (transaction.deposited) {
      summary.totalDeposited += transaction.amount;
    } else {
      summary.totalPending += transaction.amount;
    }

    if (transaction.paymentMethod === 'cash') {
      summary.totalCash += transaction.amount;
    } else if (transaction.paymentMethod === 'check') {
      summary.totalCheck += transaction.amount;
    }
  });

  return summary;
};

export const createDepositBatch = async (
  gymId: string,
  transactionIds: string[],
  depositDate: Date,
  notes?: string
): Promise<string> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Fetch the transactions to calculate totals
    const transactions = await Promise.all(
      transactionIds.map(async (id) => {
        const { data: payment } = await supabase
          .from('payments')
          .select('amount, payment_method')
          .eq('id', id)
          .single();
        
        if (payment) return payment;

        const { data: sale } = await supabase
          .from('inventory_sales')
          .select('sale_amount, payment_method')
          .eq('id', id)
          .single();
        
        return sale ? { amount: sale.sale_amount, payment_method: sale.payment_method } : null;
      })
    );

    const validTransactions = transactions.filter(t => t !== null);
    
    let cashAmount = 0;
    let checkAmount = 0;
    
    validTransactions.forEach(transaction => {
      const amount = parseFloat(String(transaction.amount));
      if (transaction.payment_method === 'cash') {
        cashAmount += amount;
      } else if (transaction.payment_method === 'check') {
        checkAmount += amount;
      }
    });

    const totalAmount = cashAmount + checkAmount;

    // Separate payment IDs and sale IDs
    const paymentIds: string[] = [];
    const saleIds: string[] = [];

    for (const id of transactionIds) {
      const { data: payment } = await supabase
        .from('payments')
        .select('id')
        .eq('id', id)
        .maybeSingle();
      
      if (payment) {
        paymentIds.push(id);
      } else {
        saleIds.push(id);
      }
    }

    // Create the deposit batch
    const { data: batch, error: batchError } = await supabase
      .from('bank_deposits')
      .insert({
        gym_id: gymId,
        deposit_date: depositDate.toISOString(),
        total_amount: totalAmount,
        cash_amount: cashAmount,
        check_amount: checkAmount,
        payment_ids: paymentIds,
        sale_ids: saleIds,
        notes,
        created_by: user.id
      })
      .select()
      .single();

    if (batchError) throw batchError;

    // Update payments as deposited
    if (paymentIds.length > 0) {
      const { error: paymentsError } = await supabase
        .from('payments')
        .update({
          deposited: true,
          deposit_date: depositDate.toISOString(),
          deposit_batch_id: batch.id
        })
        .in('id', paymentIds);

      if (paymentsError) throw paymentsError;
    }

    // Update sales as deposited
    if (saleIds.length > 0) {
      const { error: salesError } = await supabase
        .from('inventory_sales')
        .update({
          deposited: true,
          deposit_date: depositDate.toISOString(),
          deposit_batch_id: batch.id
        })
        .in('id', saleIds);

      if (salesError) throw salesError;
    }

    return batch.id;
  } catch (error) {
    console.error('Error creating deposit batch:', error);
    throw error;
  }
};

export const exportDepositReportCSV = (transactions: Transaction[]): string => {
  const headers = ['Date', 'Type', 'Description', 'Student/Customer', 'Amount', 'Payment Method', 'Status', 'Deposit Date', 'Notes'];
  
  const rows = transactions.map(t => [
    format(t.date, 'yyyy-MM-dd HH:mm:ss'),
    t.type === 'payment' ? 'Payment' : 'Sale',
    t.description,
    t.studentName || '',
    t.amount.toFixed(2),
    t.paymentMethod,
    t.deposited ? 'Deposited' : 'Pending',
    t.depositDate ? format(t.depositDate, 'yyyy-MM-dd') : '',
    t.notes || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  return csvContent;
};

export const downloadCSV = (csvContent: string, filename: string) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
