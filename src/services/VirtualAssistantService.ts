
// ZNE - 08/30/2025
import { supabase } from "@/integrations/supabase/client";

interface IntentResponse {
  intent: string;
  entities: Record<string, string>;
  response: string;
  action?: string;
}

export class VirtualAssistantService {
  private readonly apiUrl = "https://api.deepseek.com/v1/chat/completions";
  private readonly model = "deepseek-chat"; // Using deepseek-chat model

  async processInput(userInput: string, userRole: string, gymId: string): Promise<string> {
    try {
      // Define possible intents
      const intents = [
        { name: 'find_financial_report', description: 'User wants to know where to find financial reports.' },
        { name: 'generate_financial_report', description: 'User wants to generate a financial report for a specific month.' },
        { name: 'register_for_class', description: 'User wants to register for a class or know how to do so.' },
        { name: 'check_class_schedule', description: 'User wants to know the class schedule, e.g., for a specific day.' },
        { name: 'account_management', description: 'User wants help with their account, e.g., resetting password.' },
        { name: 'billing_inquiry', description: 'User wants to know about billing or payments.' },
        { name: 'performance_metrics', description: 'User wants information about gym performance metrics.' },
        { name: 'student_management', description: 'User wants to add, update, or view student information.' },
        { name: 'general_query', description: 'User has a general question about the application.' }
      ];

      // Concise Knowledge Base for SparkMotion Admin Dashboard Features
      const adminDashboardSummary = `
        SparkMotion Admin Dashboard - Feature Guide:

        Import Database: Import data (students, classes) from CSV/JSON. Steps: Go to dashboard home/Settings, click "Import Database", upload file, preview, confirm, check Students/Classes.

        Schedule Class: Create/manage classes. Steps: Go to Classes tab, click "Schedule Class", enter type, name, date, times, instructor, max students, recurring if needed, save, edit/delete from list/calendar.

        QR Code Integration: Generate QR for signups. Steps: Find "Parent Signup Link" or "Staff Invitation Code" on home/Settings, scan/share for signup.

        Top Classes Widget: View popular classes. Steps: See on home, click for details, auto-refreshes.

        Monthly Revenue Widget: Show monthly revenue. Steps: View on home, hover for breakdown, auto-updates.

        Revenue Per Student Widget: Show average revenue/student. Steps: View on home, hover for details.

        Revenue Trends Widget: Show revenue trends. Steps: View on home/Performance, hover points, filter dates.

        Class Distribution Widget: Show class distribution. Steps: View on home/Classes, hover for percentages.

        Membership Revenue Widget: Track subscription revenue. Steps: View on home, hover for active/trialing.

        Policies & Agreements: Manage enrollment policies. Steps: Go to Classes > "Policies & Agreements", add/edit text/PDF, save.

        POS System: Handle sales/stock. Steps: Go to Inventory, add items, process sales (select, total, pay via Stripe), view transactions/stock.

        Dynamic Performance Metrics: Customize metrics. Steps: Go to Performance, select metric, view charts/tables, export.

        Student Progress Overview: Track skills/reports. Steps: Go to Progress > "Skill Tracking", pick student/level, rate (1-3 stars), save; "Progress Reports" > select student, generate.

        Payroll Management: Manage payroll. Steps: Go to Staff > Payroll, pick period, click "Generate Payroll", edit records, approve/download. (Careful with payroll data)

        Calendar: View/add classes/events. Steps: Go to Calendar, click "Add Class"/"Add Event", fill form, save, filter colors.

        Messaging System: Handle chats. Steps: Click header message icon, view chats, search users/groups, send/read, admins manage groups.

        Staff Directory: Edit staff. Steps: Go to Staff > Directory, click edit for wage, update/save.

        Payment Processing with Stripe: Connect Stripe. Steps: Go to Settings/Payment, click "Connect Stripe", complete onboarding, check status.

        Navigation Quick Reference:
        Dashboard: /dashboard (main overview with widgets)
        Classes: /class-scheduling (schedule and manage classes)  
        Calendar: /calendar (calendar view with filtering)
        Students: /students (student management)
        Staff: /staff-management (staff directory and payroll)
        Progress: /progress (skill tracking and reports)
        Reports: /reports (performance metrics and analytics)
        Inventory: /inventory (POS system and stock management)
        Settings: /settings (system configuration and Stripe setup)
        Support: /support (AI assistant)
      `;

      // Enhanced prompt focused on concise, actionable responses
      const prompt = `
        You are Sparky, a friendly AI assistant for SparkMotion gym admins. 

        RESPONSE GUIDELINES:
        - For casual questions (like "How are you?", "Hello", "Hi"): Reply warmly but briefly (e.g., "Great, thanks! How can I help you today?") and suggest a feature question
        - For gym feature questions: Give short, numbered steps in plain text (e.g., "1. Go to Classes tab, 2. Click Schedule Class...") 
        - NEVER leave responses incomplete with phrases like "Here's how to..." without the actual steps
        - Use plain text format - avoid Markdown like "**"
        - Keep responses concise but complete, with 1000-token limit
        - Use specific tab names and exact button names from the summary
        - Warn on sensitive actions (e.g., "Careful with payroll")

        KNOWLEDGE BASE:
        ${adminDashboardSummary}

        RESPONSE FORMAT RULES:
        - Keep responses concise but complete (1000-token max)
        - For feature questions: Brief intro + numbered steps + quick tips
        - Use exact tab names from the knowledge base
        - Include warnings for sensitive actions (e.g., "Careful with payroll")

        EXAMPLE CONCISE RESPONSES:

        For casual greetings like "How are you?" or "Hello":
        Great, thanks! How can I help you today? Try asking about scheduling classes or managing payroll!

        For "How do I schedule a class?":
        1. Go to Classes tab
        2. Click "Schedule Class"
        3. Enter type, name, date, times, instructor
        4. Set max students, recurring if needed
        5. Save

        For "Where do I find the Retention Rate widget?":
        1. Go to Performance tab
        2. Select "Retention Rate" from dropdown
        3. View charts/tables, export if needed

        For "Help me with payroll":
        Careful with payroll data! 
        1. Go to Staff > Payroll
        2. Pick period, click "Generate Payroll"
        3. Edit records, approve/download

        STEPS:
        1. Go to Staff tab then select Payroll section
        2. Choose your desired pay period (previous/current/next month)
        3. Click "Generate Payroll" button - system will auto-calculate hours and wages
        4. SECURITY WARNING: Carefully review each staff member's details:
           - Hours worked versus scheduled hours
           - Hourly rate accuracy
           - Overtime calculations
           - Deductions and bonuses
        5. Edit any discrepancies you find before approval
        6. Click "Approve" only after thorough verification of all data
        7. Download payroll reports for your records and backup

        SECURITY REMINDERS:
        - Always verify hours against actual work schedules
        - Double-check wage rates match employment agreements
        - Keep payroll records secure and properly backed up
        - Only approve payroll after complete verification

        USER CONTEXT:
        Role: ${userRole}
        Gym ID: ${gymId}
        
        USER QUESTION: "${userInput}"

        Provide a complete, detailed response following the format above. Include ALL steps from the knowledge base - never truncate or summarize. If the question involves sensitive data, include appropriate warnings.
      `;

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

      // Handle actions based on intent
      if (action === "execute") {
        return await this.executeAction(intent, entities, userRole, gymId);
      }

      return intentResponse;
    } catch (error: any) {
      console.error("Error processing input:", error);
      return "I'm having trouble processing your request at the moment. Please try again later.";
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
          return "I understand you'd like me to take an action, but I'm not sure how to proceed with this particular request. Could you please provide more details?";
      }
    } catch (error: any) {
      console.error("Error executing action:", error);
      return `I tried to execute your request, but encountered an error: ${error.message}`;
    }
  }

  private async generateFinancialReport(entities: Record<string, string>, userRole: string, gymId: string): Promise<string> {
    if (userRole !== 'admin') {
      return "I'm sorry, only gym administrators can generate financial reports.";
    }

    const month = entities.month?.toLowerCase() || new Date().toLocaleString('default', { month: 'long' }).toLowerCase();
    const year = entities.year || new Date().getFullYear().toString();
    
    try {
      // Get month number (0-indexed)
      const monthNames = ["january", "february", "march", "april", "may", "june", 
                          "july", "august", "september", "october", "november", "december"];
      const monthNumber = monthNames.indexOf(month.toLowerCase());
      
      if (monthNumber === -1) {
        return `I couldn't recognize '${month}' as a valid month. Please specify a month like 'January' or 'February'.`;
      }
      
      const startDate = new Date(parseInt(year), monthNumber, 1);
      const endDate = new Date(parseInt(year), monthNumber + 1, 0);
      
      // Format dates for Supabase queries
      const startDateStr = startDate.toISOString();
      const endDateStr = endDate.toISOString();

      // Get enrollment data
      const { data: enrollments, error: enrollmentError } = await supabase
        .from('enrollments')
        .select('id')
        .eq('gym_id', gymId)
        .gte('created_at', startDateStr)
        .lte('created_at', endDateStr);

      if (enrollmentError) throw enrollmentError;

      // Get event registration data
      const { data: eventRegistrations, error: eventError } = await supabase
        .from('event_registrations')
        .select('id')
        .gte('registration_date', startDateStr)
        .lte('registration_date', endDateStr);

      if (eventError) throw eventError;

      // Calculate revenue (this is simplified, in a real app you would have actual pricing data)
      const enrollmentCount = enrollments?.length || 0;
      const enrollmentRevenue = enrollmentCount * 50; // Assuming $50 per enrollment
      
      const eventCount = eventRegistrations?.length || 0;
      const eventRevenue = eventCount * 30; // Assuming $30 per event registration
      
      const totalRevenue = enrollmentRevenue + eventRevenue;

      // Generate report
      const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);
      const report = `
📊 Financial Report for ${capitalizedMonth} ${year} 📊

Revenue Breakdown:
- Enrollment Revenue: $${enrollmentRevenue.toFixed(2)} (${enrollmentCount} enrollments)
- Event Registration Revenue: $${eventRevenue.toFixed(2)} (${eventCount} registrations)
- Total Revenue: $${totalRevenue.toFixed(2)}

This report was generated on ${new Date().toLocaleDateString()} for gym ID: ${gymId}.
      `;

      return report;
    } catch (error: any) {
      console.error("Error generating financial report:", error);
      return `I was unable to generate a complete financial report due to an error: ${error.message}`;
    }
  }

  private async checkClassSchedule(entities: Record<string, string>, gymId: string): Promise<string> {
    try {
      // Determine the target date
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
          // Try to parse the day as a specific date
          const parsedDate = new Date(day);
          if (!isNaN(parsedDate.getTime())) {
            targetDate = parsedDate;
          } else {
            return `I'm not sure what day "${day}" refers to. Can you specify "today", "tomorrow", or a specific date?`;
          }
      }

      // Format the date for display and query
      const formattedDate = targetDate.toISOString().split('T')[0];
      
      // Query for classes on the target date
      const { data: classes, error } = await supabase
        .from('classes')
        .select('name, start_time, end_time, instructor')
        .eq('date', formattedDate)
        .eq('gym_id', gymId);

      if (error) throw error;

      if (!classes || classes.length === 0) {
        return `No classes are scheduled for ${day} (${formattedDate}).`;
      }

      // Format the response
      const classSchedule = classes.map(cls => 
        `- ${cls.name}: ${cls.start_time} - ${cls.end_time} (Instructor: ${cls.instructor})`
      ).join('\n');

      return `📅 Class Schedule for ${day} (${formattedDate}):\n\n${classSchedule}`;
    } catch (error: any) {
      console.error("Error checking class schedule:", error);
      return `I was unable to check the class schedule due to an error: ${error.message}`;
    }
  }

  private async handleBillingInquiry(userRole: string, gymId: string): Promise<string> {
    if (userRole !== 'admin') {
      return "I'm sorry, only gym administrators can access billing information.";
    }

    // In a real app, you would fetch actual billing data here
    return `
💵 Billing Summary 💵

Current Month:
- Pending Payments: 4
- Overdue Payments: 2
- Total Expected Revenue: $3,450.00

To view detailed billing information, please visit the Billing page at /billing.
    `;
  }

  private async getPerformanceMetrics(entities: Record<string, string>, userRole: string, gymId: string): Promise<string> {
    if (userRole !== 'admin') {
      return "I'm sorry, only gym administrators can access performance metrics.";
    }

    const metric = entities.metric?.toLowerCase() || 'general';
    const timeframe = entities.timeframe?.toLowerCase() || 'this month';

    // In a real app, you would fetch actual metrics data based on the requested metric and timeframe
    switch (metric) {
      case 'attendance':
        return `
📊 Attendance Metrics (${timeframe})
- Total Classes: 45
- Average Attendance: 8.2 students per class
- Highest Attendance: 15 students (Advanced Yoga, Thursday)
- Lowest Attendance: 3 students (Early Morning HIIT, Monday)
        `;
      
      case 'revenue':
        return `
💰 Revenue Metrics (${timeframe})
- Total Revenue: $12,450.00
- New Enrollments: 8 ($1,600.00)
- Recurring Memberships: 35 ($10,500.00)
- Additional Services: $350.00
        `;
      
      default:
        return `
📈 Performance Summary (${timeframe})
- Active Students: 87 (+3% from last month)
- Class Attendance Rate: 76%
- Revenue: $12,450.00 (+5% from last month)
- New Enrollments: 8
- Student Retention Rate: 94%

To view detailed metrics, please visit the Reports page at /reports.
        `;
    }
  }
}

export const virtualAssistantService = new VirtualAssistantService();
