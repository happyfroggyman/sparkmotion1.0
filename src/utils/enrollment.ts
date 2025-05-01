
import { supabase } from '@/integrations/supabase/client';

interface EnrollmentResult {
  success: boolean;
  error?: string;
  enrollment?: {
    id: string;
    class: {
      id: string;
      name: string;
      start_time: string;
      end_time: string;
      date: string;
      instructor: string;
    };
  };
}

export const enrollStudentInClass = async (
  studentId: string, 
  classId: string, 
  gymId?: string
): Promise<EnrollmentResult> => {
  try {
    // Step 1: Check if the student is already enrolled
    const { data: existingEnrollment, error: checkError } = await supabase
      .from('enrollments')
      .select('id')
      .eq('student_id', studentId)
      .eq('class_id', classId)
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 means no rows found
      throw new Error('Failed to check existing enrollment: ' + checkError.message);
    }

    if (existingEnrollment) {
      return {
        success: false,
        error: 'Student is already enrolled in this class.',
      };
    }

    // Step 2: Validate the class (e.g., check if it's in the future)
    const { data: classData, error: classError } = await supabase
      .from('classes')
      .select('id, name, start_time, end_time, date, instructor, gym_id')
      .eq('id', classId)
      .single();

    if (classError) {
      throw new Error('Failed to fetch class details: ' + classError.message);
    }

    if (!classData) {
      return {
        success: false,
        error: 'Class not found.',
      };
    }

    // Convert date string to Date object for comparison
    const classDate = new Date(classData.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time part for date comparison
    
    if (classDate < today) {
      return {
        success: false,
        error: 'Cannot enroll in a past class.',
      };
    }

    // Step 3: Insert the enrollment
    const enrollmentData: any = {
      student_id: studentId,
      class_id: classId,
    };

    // Add gym_id if available
    if (gymId) {
      enrollmentData.gym_id = gymId;
    } else if (classData.gym_id) {
      enrollmentData.gym_id = classData.gym_id;
    }

    const { data: newEnrollment, error: insertError } = await supabase
      .from('enrollments')
      .insert(enrollmentData)
      .select('id')
      .single();

    if (insertError) {
      // Check for unique constraint violation which could indicate a race condition
      if (insertError.code === '23505') {
        return {
          success: false,
          error: 'Student is already enrolled in this class.',
        };
      }
      throw new Error('Failed to enroll student: ' + insertError.message);
    }

    return {
      success: true,
      enrollment: {
        id: newEnrollment.id,
        class: {
          id: classData.id,
          name: classData.name,
          start_time: classData.start_time,
          end_time: classData.end_time,
          date: classData.date,
          instructor: classData.instructor,
        },
      },
    };
  } catch (error: any) {
    console.error('Enrollment error:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred while enrolling the student.',
    };
  }
};
