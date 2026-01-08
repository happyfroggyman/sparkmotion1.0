-- Update the default value for the notification_preferences column to support all 6 notification types
ALTER TABLE public.users 
ALTER COLUMN notification_preferences 
SET DEFAULT '{"email_notifications": true, "sms_notifications": false, "marketing_emails": false, "new_features": true, "class_reminders": true, "billing_alerts": true}'::jsonb;

-- Add a comment explaining the structure
COMMENT ON COLUMN public.users.notification_preferences IS 
'JSON object containing notification preferences: email_notifications, sms_notifications, marketing_emails, new_features, class_reminders, billing_alerts';