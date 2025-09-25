import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface RegistrationFeeInfo {
  studentId: string;
  classId: string;
  alreadyPaid: boolean;
  amount: number;
  description?: string;
}

export const useRegistrationFeeCheck = (classId: string, studentId: string | undefined) => {
  const { profile } = useAuth();
  const [feeInfo, setFeeInfo] = useState<RegistrationFeeInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkRegistrationFee = async () => {
      if (!classId || !studentId || !profile?.id) return;

      setLoading(true);
      try {
        // Get class registration fee info
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('registration_fee, registration_fee_required, registration_fee_description')
          .eq('id', classId)
          .single();

        if (classError || !classData.registration_fee_required) {
          setFeeInfo(null);
          return;
        }

        // Check if student has already paid registration fee
        const { data: existingReg, error: regError } = await supabase
          .from('student_class_registrations')
          .select('id')
          .eq('student_id', studentId)
          .eq('class_id', classId)
          .single();

        if (regError && regError.code !== 'PGRST116') {
          console.error('Error checking registration fee:', regError);
          return;
        }

        setFeeInfo({
          studentId,
          classId,
          alreadyPaid: !!existingReg,
          amount: classData.registration_fee || 0,
          description: classData.registration_fee_description
        });
      } catch (error) {
        console.error('Error checking registration fee:', error);
      } finally {
        setLoading(false);
      }
    };

    checkRegistrationFee();
  }, [classId, studentId, profile?.id]);

  return { feeInfo, loading };
};