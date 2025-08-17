import { getMonthRange, formatYearMonth } from './dateUtils';

export const getEnrolledStudents = async (supabase: any, classId: string) => {
  console.log('Fetching enrolled students for classId:', classId);
  
  const { data, error } = await supabase
    .from('enrollments')
    .select(`
      student_id,
      students ( id, first_name, last_name, avatar_url )
    `)
    .eq('class_id', classId)
    .eq('active', true);
    
  console.log('Enrollments query result:', { data, error });
    
  if (error) {
    console.error('Error fetching enrolled students:', error);
    throw error;
  }

  if (!data || data.length === 0) {
    console.log('No enrollments found for class:', classId);
    return [];
  }
  
  const students = data.map((e: any) => {
    console.log('Processing enrollment:', e);
    if (!e.students) {
      console.warn('No student data found for enrollment:', e);
      return null;
    }
    return {
      id: e.student_id,
      name: `${e.students.first_name} ${e.students.last_name}`,
      avatar_url: e.students.avatar_url,
    };
  }).filter(Boolean);
  
  console.log('Final students list:', students);
  return students;
};

/**
 * Get attendance trends data for the last 6 months
 */
export const getAttendanceTrends = async (supabase: any, gymId: string) => {
  const months = [];
  const now = new Date();
  
  // Generate last 6 months
  for (let i = 5; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(month);
  }

  const data = await Promise.all(months.map(async (month) => {
    const { start, end } = getMonthRange(month.getFullYear(), month.getMonth());

    const { data: attendanceData, error } = await supabase
      .from('attendance')
      .select('present')
      .eq('gym_id', gymId)
      .gte('date', start)
      .lte('date', end);
    
    if (error) throw error;

    const totalClasses = attendanceData.length;
    const attendedClasses = attendanceData.filter((a: any) => a.present).length;
    const attendanceRate = totalClasses > 0 ? (attendedClasses / totalClasses * 100) : 0;

    return {
      month: month.toLocaleString('default', { month: 'short' }),
      attendance: Math.round(attendanceRate * 10) / 10, // Round to 1 decimal
    };
  }));

  return data;
};

/**
 * Get attendance summary statistics for the current month
 */
export const getAttendanceSummary = async (supabase: any, gymId: string) => {
  const now = new Date();
  const { start, end } = getMonthRange(now.getFullYear(), now.getMonth());

  // Get current month attendance data
  const { data: attendanceData, error } = await supabase
    .from('attendance')
    .select('class_id, student_id, present')
    .eq('gym_id', gymId)
    .gte('date', start)
    .lte('date', end);
  
  if (error) throw error;

  const totalClasses = attendanceData.length;
  const attendedClasses = attendanceData.filter((a: any) => a.present).length;
  const averageAttendance = totalClasses > 0 ? Math.round((attendedClasses / totalClasses * 100) * 10) / 10 : 0;

  // Most attended class
  const classAttendance = attendanceData.reduce((acc: any, att: any) => {
    if (att.present) {
      acc[att.class_id] = (acc[att.class_id] || 0) + 1;
    }
    return acc;
  }, {});

  let mostAttended = 'N/A';
  const mostAttendedClassId = Object.keys(classAttendance).reduce((a, b) => 
    classAttendance[a] > classAttendance[b] ? a : b, null
  );

  if (mostAttendedClassId) {
    const { data: classData } = await supabase
      .from('classes')
      .select('name')
      .eq('id', mostAttendedClassId)
      .single();
    
    mostAttended = classData?.name || 'N/A';
  }

  // Perfect attendance count (students who attended all their classes)
  const studentAttendance = attendanceData.reduce((acc: any, att: any) => {
    if (!acc[att.student_id]) {
      acc[att.student_id] = { total: 0, attended: 0 };
    }
    acc[att.student_id].total++;
    if (att.present) {
      acc[att.student_id].attended++;
    }
    return acc;
  }, {});

  const perfectAttendance = Object.values(studentAttendance).filter(
    (sa: any) => sa.attended === sa.total && sa.total > 0
  ).length;

  return { 
    averageAttendance: `${averageAttendance}%`, 
    mostAttended, 
    perfectAttendance 
  };
};