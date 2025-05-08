
// Just updating the interface definition to include day_of_week
interface ClassEnrollment {
  id: string;
  class: {
    id: string;
    name: string;
    start_time: string;
    end_time: string;
    date: string;
    instructor: string;
    instructor_details?: Instructor;
    day_of_week?: string;
  };
}
