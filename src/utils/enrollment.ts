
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

// Calculate the next occurrence date for a recurring class
const getNextOccurrenceDate = (classDate: string, dayOfWeek: string): string => {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Reset time part for date comparison
  
  const dayMap: Record<string, number> = {
    'Sunday': 0, 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 
    'Thursday': 4, 'Friday': 5, 'Saturday': 6
  };
  
  // Get day of week as number (0-6)
  const dayNumber = dayMap[dayOfWeek];
  
  if (dayNumber === undefined) return classDate;
  
  // Calculate the next occurrence
  const nextDate = new Date(today);
  const daysUntilNext = (dayNumber - today.getDay() + 7) % 7;
  nextDate.setDate(today.getDate() + (daysUntilNext === 0 ? 7 : daysUntilNext));
  
  // Format to YYYY-MM-DD
  return nextDate.toISOString().split('T')[0];
};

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
      .select('id, name, start_time, end_time, date, instructor, gym_id, is_recurring, day_of_week')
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

    // For date comparison, use the next occurrence date for recurring classes
    let effectiveDate = classData.date;
    
    if (classData.is_recurring && classData.day_of_week) {
      effectiveDate = getNextOccurrenceDate(classData.date, classData.day_of_week);
      console.log(`Class is recurring. Original date: ${classData.date}, Next occurrence: ${effectiveDate}`);
    }

    // Convert date string to Date object for comparison
    const classDate = new Date(effectiveDate);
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
