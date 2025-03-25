
# Create Gym on Admin Signup Function

This Edge Function creates a new gym record for users who sign up as administrators and updates their user record with the new gym_id.

## Usage

This function is meant to be called after a user has signed up and the role is intended to be "admin".

### Request Format

```json
{
  "user_id": "uuid-of-user",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe"
}
```

### Response Format - Success

```json
{
  "success": true,
  "message": "Gym created and user updated successfully",
  "gym_id": "uuid-of-new-gym"
}
```

### Response Format - Error

```json
{
  "success": false,
  "error": "Error message"
}
```

## Required Environment Variables

- `SUPABASE_URL`: The URL of your Supabase project
- `SUPABASE_SERVICE_ROLE_KEY`: The service role key for your Supabase project
