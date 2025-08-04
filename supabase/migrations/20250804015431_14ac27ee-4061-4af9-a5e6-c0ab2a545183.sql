-- Insert sample staff data for testing
INSERT INTO staff (first_name, last_name, email, phone, role, hourly_rate, weekly_hours, gym_id)
VALUES 
  ('John', 'Doe', 'john.doe@example.com', '555-0101', 'Instructor', 25.00, 40, 
   (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1)),
  ('Jane', 'Smith', 'jane.smith@example.com', '555-0102', 'Manager', 35.00, 40, 
   (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1)),
  ('Mike', 'Johnson', 'mike.johnson@example.com', '555-0103', 'Assistant', 18.00, 30, 
   (SELECT gym_id FROM users WHERE role = 'admin' LIMIT 1))
ON CONFLICT (email) DO NOTHING;