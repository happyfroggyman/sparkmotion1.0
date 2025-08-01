-- Insert sample attendance data for testing
INSERT INTO public.attendance (student_id, class_id, gym_id, date, present) VALUES
  -- Get some student and class IDs first, then insert sample data
  -- This is sample data - replace with actual IDs from your database
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2025-01-15', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2025-01-20', false),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2025-01-25', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-12-15', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-12-20', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-11-15', false),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-11-20', true)
ON CONFLICT DO NOTHING;