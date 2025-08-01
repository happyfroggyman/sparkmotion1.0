import { supabase } from '@/integrations/supabase/client';

export const getInstructorName = async (instructorId: string): Promise<string> => {
  if (!instructorId) return 'Not assigned';
  
  const { data, error } = await supabase
    .from('users')
    .select('first_name, last_name')
    .eq('id', instructorId)
    .maybeSingle();
    
  if (error) {
    console.error('Error fetching instructor:', error);
    throw error;
  }
  
  if (!data) return 'Unknown instructor';
  
  return `${data.first_name} ${data.last_name}`.trim();
};

export const getClassTypeName = async (classTypeId: string): Promise<string> => {
  if (!classTypeId) return 'Not specified';
  
  const { data, error } = await supabase
    .from('class_types')
    .select('name')
    .eq('id', classTypeId)
    .maybeSingle();
    
  if (error) {
    console.error('Error fetching class type:', error);
    throw error;
  }
  
  return data?.name || 'Unknown class type';
};