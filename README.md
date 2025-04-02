
# SparkMotion Gym Management System

## Google Calendar Integration

The calendar page now supports integration with Google Calendar. Users can toggle between the local class calendar and their Google Calendar.

### Setup Instructions

To enable Google Calendar integration, you need to:

1. Create a Google Cloud Project at https://console.cloud.google.com/
2. Enable the Google Calendar API
3. Create OAuth 2.0 credentials (Web application type)
4. Add authorized JavaScript origins for your domain
5. Update the CLIENT_ID and API_KEY constants in `src/components/calendar/GoogleCalendarIntegration.tsx` with your credentials

Once configured, users can:
- Toggle between local and Google calendars
- Connect to their Google account
- View their Google Calendar events within the application

## Features

- Class scheduling and management
- Google Calendar integration
- Staff management
- Progress tracking
- Student enrollment
- Parent portal
- Inventory management
- Reporting and analytics
