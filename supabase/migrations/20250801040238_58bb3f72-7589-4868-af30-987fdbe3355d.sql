-- Insert sample attendance data with status field
INSERT INTO public.attendance (student_id, class_id, gym_id, date, status, present) VALUES
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2025-01-15', 'present', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2025-01-20', 'absent', false),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2025-01-25', 'present', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-12-15', 'present', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-12-20', 'present', true),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-11-15', 'absent', false),
  ((SELECT id FROM students LIMIT 1), (SELECT id FROM classes LIMIT 1), (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1), '2024-11-20', 'present', true)
ON CONFLICT DO NOTHING;