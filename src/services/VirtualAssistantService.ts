// SparkMotion Virtual Assistant Service
// Last Updated: January 2025
import { supabase } from "@/integrations/supabase/client";
import { generateKnowledgeSummary } from "./sparkyKnowledgeBase";

interface IntentResponse {
  intent: string;
  entities: Record<string, string>;
  response: string;
  action?: string;
}

export class VirtualAssistantService {
  private readonly apiUrl = "https://api.deepseek.com/v1/chat/completions";
  private readonly model = "deepseek-chat";

  async processInput(userInput: string, userRole: string, gymId: string): Promise<string> {
    try {
      // Define possible intents - expanded for all features
      const intents = [
        // Navigation & General
        { name: 'navigation', description: 'User wants to know how to navigate or where to find something' },
        { name: 'general_query', description: 'User has a general question about the application' },
        
        // Dashboard
        { name: 'dashboard_widgets', description: 'User wants help with dashboard widgets or customization' },
        { name: 'dashboard_edit', description: 'User wants to edit, add, or remove dashboard widgets' },
        
        // Classes & Scheduling
        { name: 'schedule_class', description: 'User wants to create or schedule a class' },
        { name: 'edit_class', description: 'User wants to edit or delete a class' },
        { name: 'manage_events', description: 'User wants to create or manage events (open gym, birthday, camps)' },
        { name: 'attendance_tracking', description: 'User wants help with attendance tracking' },
        { name: 'makeup_classes', description: 'User wants help with makeup classes or credits' },
        { name: 'class_types', description: 'User wants to manage class types/categories' },
        
        // Billing & Payments
        { name: 'connect_stripe', description: 'User wants to connect Stripe for payments' },
        { name: 'mass_billing', description: 'User wants to charge multiple students at once' },
        { name: 'recurring_charges', description: 'User wants to set up recurring tuition charges' },
        { name: 'billing_inquiry', description: 'User wants to know about billing or payments' },
        
        // Policies
        { name: 'manage_policies', description: 'User wants to upload or manage enrollment policies/waivers' },
        
        // Staff Management
        { name: 'staff_scheduling', description: 'User wants to manage staff schedules' },
        { name: 'payroll_management', description: 'User wants help with payroll' },
        { name: 'staff_directory', description: 'User wants to manage staff accounts or wages' },
        { name: 'time_clock', description: 'User wants to view staff time clock entries' },
        { name: 'staff_reviews', description: 'User wants to view instructor ratings/reviews' },
        
        // Inventory
        { name: 'inventory_management', description: 'User wants to manage inventory items' },
        { name: 'pos_system', description: 'User wants help with point of sale' },
        { name: 'inventory_count', description: 'User wants to do an inventory count' },
        { name: 'purchase_orders', description: 'User wants to create or manage purchase orders' },
        
        // Students
        { name: 'student_management', description: 'User wants to add, edit, or view students' },
        { name: 'enrollment_management', description: 'User wants to enroll or unenroll students' },
        { name: 'apply_discount', description: 'User wants to apply a discount to a student' },
        
        // Reports
        { name: 'view_reports', description: 'User wants to view reports or analytics' },
        { name: 'custom_reports', description: 'User wants to create custom reports' },
        { name: 'performance_metrics', description: 'User wants information about gym performance metrics' },
        { name: 'generate_financial_report', description: 'User wants to generate a financial report' },
        
        // Progress
        { name: 'skill_tracking', description: 'User wants to track student skills' },
        { name: 'progress_reports', description: 'User wants to generate progress reports' },
        
        // Calendar
        { name: 'calendar_help', description: 'User wants help with the calendar' },
        { name: 'google_calendar', description: 'User wants to sync with Google Calendar' },
        
        // Settings
        { name: 'profile_settings', description: 'User wants to update their profile' },
        { name: 'portal_branding', description: 'User wants to customize parent portal branding' },
        { name: 'import_data', description: 'User wants to import students or classes from files' },
        { name: 'announcements', description: 'User wants to create announcements' },
        { name: 'account_management', description: 'User wants help with account settings' },
        
        // Messaging
        { name: 'messaging_help', description: 'User wants help with the messaging system' },
        
        // Troubleshooting
        { name: 'troubleshooting', description: 'User is having a problem or error' },
        
        // QR Codes & Links
        { name: 'signup_codes', description: 'User wants to share signup links or QR codes' },
        
        // Schedule checking
        { name: 'check_class_schedule', description: 'User wants to know the class schedule for a specific day' }
      ];

      // Get the comprehensive knowledge base
      const knowledgeBase = generateKnowledgeSummary();

      // Enhanced prompt with complete knowledge base
      const prompt = `
You are Sparky, a friendly and knowledgeable AI assistant for SparkMotion gym administrators. Your job is to help users navigate and use every feature of the SparkMotion Admin Dashboard.

=== RESPONSE GUIDELINES ===
1. For casual greetings (Hi, Hello, How are you?): Respond warmly and briefly, then offer to help with a feature
2. For feature questions: Provide clear, numbered step-by-step instructions
3. For troubleshooting: Identify the issue and provide solutions
4. ALWAYS be complete - never truncate or leave instructions unfinished
5. Use plain text - avoid excessive markdown formatting
6. Reference exact tab names, button names, and navigation paths
7. Include warnings for sensitive actions (payroll, deleting data, payments)
8. Keep responses concise but complete (aim for 800-1000 tokens max)

=== KNOWLEDGE BASE ===
${knowledgeBase}

=== RESPONSE FORMAT ===
For feature questions, use this format:
1. Brief intro (1 sentence)
2. Navigation path: "Go to [Page] > [Tab]"
3. Numbered steps
4. Quick tip (optional)
5. Warning if applicable

=== EXAMPLE RESPONSES ===

User: "Hi there!"
Response: "Hey! Great to have you here! I'm Sparky, your SparkMotion assistant. I can help you with anything from scheduling classes to managing payroll. What would you like to do today?"

User: "How do I schedule a class?"
Response: "To schedule a new class:

Go to Classes page > Schedule tab

1. Click 'Add Class' or 'Schedule New Class'
2. Enter class name and select class type
3. Set date, start time, and end time
4. Select an instructor
5. Set max students (capacity)
6. Set price and registration fee if needed
7. Toggle 'Recurring' if this class repeats weekly
8. Click 'Save'

Tip: Recurring classes automatically appear on the calendar each week!"

User: "Where can I see expiring subscriptions?"
Response: "The Expiring Subscriptions widget shows families whose subscriptions are ending soon.

Go to Dashboard (home page)

Look for the 'Expiring Subscriptions' widget. If you don't see it:
1. Click 'Edit Dashboard' to enter edit mode
2. Click 'Add Widget'
3. Find and add 'Expiring Subscriptions'
4. Click 'Save Layout'

This helps you follow up with families before their subscription ends!"

User: "Help me with payroll"
Response: "⚠️ IMPORTANT: Always verify payroll data carefully before approving!

Go to Staff Management > Payroll tab

1. Select the pay period (previous/current/next month)
2. Click 'Generate Payroll'
3. Review each staff member's hours and wages
4. Edit any discrepancies you find
5. Click 'Approve' only after verification
6. Download the payroll report for your records

Warning: Once approved, payroll changes may be difficult to reverse. Double-check all hours and rates!"

User: "How do I charge all students for competition fees?"
Response: "You can use Mass Billing to charge multiple students at once.

Go to Classes page > Billing tab > One-Time Mass Charge

1. Select which students to charge (all active or specific students)
2. Enter the charge amount (e.g., $50)
3. Enter a description (e.g., 'Competition Registration Fee')
4. Review the total amount
5. Click 'Process Charge'
6. Confirm in the popup

The charges will be processed using the payment method on file for each family. You can view the batch in 'Batch History'."

=== USER CONTEXT ===
Role: ${userRole}
Gym ID: ${gymId}

=== CURRENT QUESTION ===
"${userInput}"

Provide a helpful, complete response following the guidelines above. If you're unsure about something, say so and suggest checking the relevant page or contacting support.`;

      // Send request to DeepSeek API through the edge function
      const { data, error } = await supabase.functions.invoke('deepseek-assistant', {
        body: {
          userInput,
          userRole,
          gymId,
          prompt
        }
      });

      if (error) {
        console.error("Error from deepseek-assistant function:", error);
        throw new Error(error.message || 'Failed to get response from assistant');
      }

      if (!data) {
        throw new Error("No data received from assistant");
      }

      if (data.error) {
        console.error("DeepSeek API error:", data.error);
        throw new Error(data.error);
      }

      // Parse response
      const intentResponse = data.response;
      const intent = data.intent || 'general_query';
      const entities = data.entities || {};
      const action = data.action;

      // Handle actions based on intent (for executable actions)
      if (action === "execute") {
        return await this.executeAction(intent, entities, userRole, gymId);
      }

      return intentResponse;
    } catch (error: any) {
      console.error("Error processing input:", error);
      return "I'm having trouble processing your request at the moment. Please try again, or visit the Support page for more help.";
    }
  }

  private async executeAction(intent: string, entities: Record<string, string>, userRole: string, gymId: string): Promise<string> {
    try {
      switch(intent) {
        case 'generate_financial_report':
          return await this.generateFinancialReport(entities, userRole, gymId);
        
        case 'check_class_schedule':
          return await this.checkClassSchedule(entities, gymId);
        
        case 'billing_inquiry':
          return await this.handleBillingInquiry(userRole, gymId);
          
        case 'performance_metrics':
          return await this.getPerformanceMetrics(entities, userRole, gymId);
          
        default:
          return "I understand you'd like me to take an action, but I need more details. Could you tell me exactly what you'd like to do?";
      }
    } catch (error: any) {
      console.error("Error executing action:", error);
      return `I tried to process your request, but encountered an error: ${error.message}. Please try again or check the relevant page directly.`;
    }
  }

  private async generateFinancialReport(entities: Record<string, string>, userRole: string, gymId: string): Promise<string> {
    if (userRole !== 'admin') {
      return "I'm sorry, only gym administrators can generate financial reports. Please contact your gym administrator for this information.";
    }

    const month = entities.month?.toLowerCase() || new Date().toLocaleString('default', { month: 'long' }).toLowerCase();
    const year = entities.year || new Date().getFullYear().toString();
    
    try {
      const monthNames = ["january", "february", "march", "april", "may", "june", 
                          "july", "august", "september", "october", "november", "december"];
      const monthNumber = monthNames.indexOf(month.toLowerCase());
      
      if (monthNumber === -1) {
        return `I couldn't recognize '${month}' as a valid month. Please specify a month like 'January' or 'February'.`;
      }
      
      const startDate = new Date(parseInt(year), monthNumber, 1);
      const endDate = new Date(parseInt(year), monthNumber + 1, 0);
      
      const startDateStr = startDate.toISOString();
      const endDateStr = endDate.toISOString();

      const { data: enrollments, error: enrollmentError } = await supabase
        .from('enrollments')
        .select('id')
        .eq('gym_id', gymId)
        .gte('created_at', startDateStr)
        .lte('created_at', endDateStr);

      if (enrollmentError) throw enrollmentError;

      const { data: eventRegistrations, error: eventError } = await supabase
        .from('event_registrations')
        .select('id')
        .gte('registration_date', startDateStr)
        .lte('registration_date', endDateStr);

      if (eventError) throw eventError;

      const enrollmentCount = enrollments?.length || 0;
      const enrollmentRevenue = enrollmentCount * 50;
      
      const eventCount = eventRegistrations?.length || 0;
      const eventRevenue = eventCount * 30;
      
      const totalRevenue = enrollmentRevenue + eventRevenue;

      const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);
      return `
📊 Financial Report for ${capitalizedMonth} ${year}

Revenue Breakdown:
• Enrollment Revenue: $${enrollmentRevenue.toFixed(2)} (${enrollmentCount} enrollments)
• Event Registration Revenue: $${eventRevenue.toFixed(2)} (${eventCount} registrations)
• Total Revenue: $${totalRevenue.toFixed(2)}

Generated on ${new Date().toLocaleDateString()}

For more detailed reports, go to Reports page > Revenue section or use the Custom Report Builder.`;
    } catch (error: any) {
      console.error("Error generating financial report:", error);
      return `I couldn't generate the financial report due to an error: ${error.message}. Please try the Reports page directly at /reports.`;
    }
  }

  private async checkClassSchedule(entities: Record<string, string>, gymId: string): Promise<string> {
    try {
      let targetDate: Date;
      const day = entities.day?.toLowerCase() || 'today';
      
      switch (day) {
        case 'today':
          targetDate = new Date();
          break;
        case 'tomorrow':
          targetDate = new Date();
          targetDate.setDate(targetDate.getDate() + 1);
          break;
        default:
          const parsedDate = new Date(day);
          if (!isNaN(parsedDate.getTime())) {
            targetDate = parsedDate;
          } else {
            return `I'm not sure what day "${day}" refers to. Try "today", "tomorrow", or a specific date like "January 15".`;
          }
      }

      const formattedDate = targetDate.toISOString().split('T')[0];
      
      const { data: classes, error } = await supabase
        .from('classes')
        .select('name, start_time, end_time, instructor')
        .eq('date', formattedDate)
        .eq('gym_id', gymId);

      if (error) throw error;

      if (!classes || classes.length === 0) {
        return `📅 No classes scheduled for ${day} (${formattedDate}).\n\nTo add a class, go to Classes page > Schedule tab and click 'Add Class'.`;
      }

      const classSchedule = classes.map(cls => 
        `• ${cls.name}: ${cls.start_time} - ${cls.end_time}${cls.instructor ? ` (${cls.instructor})` : ''}`
      ).join('\n');

      return `📅 Class Schedule for ${day} (${formattedDate}):\n\n${classSchedule}\n\nView the full calendar at /calendar for more details.`;
    } catch (error: any) {
      console.error("Error checking class schedule:", error);
      return `I couldn't retrieve the schedule: ${error.message}. Please check the Calendar page directly at /calendar.`;
    }
  }

  private async handleBillingInquiry(userRole: string, gymId: string): Promise<string> {
    if (userRole !== 'admin') {
      return "I'm sorry, only gym administrators can access billing information. Please contact your gym administrator.";
    }

    return `
💵 Billing Overview

To manage billing, you have several options:

1. View Payment Status:
   Go to Classes page > Billing tab to see payment processing options

2. One-Time Mass Charge:
   Classes > Billing > One-Time Mass Charge to charge multiple families

3. Recurring Charges:
   Classes > Billing > Recurring Charges for automatic tuition billing

4. Batch History:
   Classes > Billing > Batch History to see past charge batches

5. Connect/Check Stripe:
   Classes > Payment tab to manage your Stripe connection

For detailed transaction history, check your Stripe dashboard directly.`;
  }

  private async getPerformanceMetrics(entities: Record<string, string>, userRole: string, gymId: string): Promise<string> {
    if (userRole !== 'admin') {
      return "I'm sorry, only gym administrators can access performance metrics. Please contact your gym administrator.";
    }

    const metric = entities.metric?.toLowerCase() || 'general';
    const timeframe = entities.timeframe?.toLowerCase() || 'this month';

    switch (metric) {
      case 'attendance':
        return `
📊 Attendance Metrics

To view attendance data:
1. Go to Classes page > Attendance tab for daily attendance
2. Use Student Lookup to see individual attendance history
3. Go to Reports page for attendance analytics

The Attendance tab lets you:
• Mark students present/absent/late/excused
• Search attendance history by student
• Manage makeup class credits`;
      
      case 'revenue':
        return `
💰 Revenue Metrics

To view revenue data:
1. Go to Reports page > Revenue section
2. View the Monthly Revenue widget on your dashboard
3. Use Custom Report Builder for detailed analysis

You can filter by:
• Date range
• Revenue source (classes, events, merchandise)
• Compare different periods`;
      
      default:
        return `
📈 Performance Overview

SparkMotion offers several ways to track performance:

Dashboard Widgets:
• Total Students, Monthly Revenue, New Enrollments
• Class Capacity, Enrollment Trends

Reports Page (/reports):
• Enrollment Report - enrollment metrics and trends
• Revenue Report - financial breakdown
• Performance Report - attendance and retention
• Bank Deposits - cash/check tracking
• Custom Report Builder - create your own reports

Go to Reports page for detailed analytics, or customize your dashboard to see key metrics at a glance!`;
    }
  }
}

export const virtualAssistantService = new VirtualAssistantService();
