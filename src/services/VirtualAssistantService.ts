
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

      // Comprehensive Knowledge Base for SparkMotion Admin Dashboard Features
      const adminDashboardSummary = `
        **SparkMotion Admin Dashboard - Comprehensive Feature Guide**:

        🗃️ **Import Database**: Allows admins to import data (students, classes, staff) from CSV/JSON.
        📍 Steps: Navigate to Settings → click "Import Database" → upload file → preview/confirm → verify in relevant sections.

        📅 **Schedule Class**: Create and manage classes with full scheduling capabilities.
        📍 Steps: Go to Classes tab → click "Schedule Class" → fill form (type, name, date, times, instructor, max students, recurring) → save. Edit/delete from list/calendar view.

        🔗 **QR Code Integration**: Generates QR codes for parent/staff signups with auto-enrollment.
        📍 Steps: View in dashboard widgets → scan/share QR code for automatic signup to gym.

        📊 **Top Classes Widget**: Shows most popular classes by enrollment numbers.
        📍 Steps: View on dashboard home → click for detailed analytics → auto-refreshes with latest data.

        💰 **Monthly Revenue Widget**: Displays total monthly revenue with source breakdown.
        📍 Steps: View on dashboard home → hover for revenue sources → auto-updates in real-time.

        👥 **Revenue Per Student Widget**: Shows average revenue generated per student.
        📍 Steps: View on dashboard home → hover for calculation details and trends.

        📈 **Revenue Trends Widget**: Interactive line chart showing revenue trends over time.
        📍 Steps: View on dashboard home/Performance tab → hover data points → filter date ranges for analysis.

        🎯 **Class Distribution Widget**: Visual chart showing class breakdown by type and level.
        📍 Steps: View on dashboard home/Classes tab → hover segments for percentages and details.

        💳 **Membership Revenue Widget**: Tracks subscription revenue and membership status.
        📍 Steps: View on dashboard home → hover for active vs trialing membership breakdown.

        📜 **Policies & Agreements**: Manage enrollment policies and legal agreements.
        📍 Steps: Classes tab → Policies section → add/edit text or upload PDF → save for display in enrollment forms.

        🏪 **POS System**: Complete inventory sales and stock management system.
        📍 Steps: Inventory tab → add items with pricing → process sales (select items, calculate total, pay via Stripe) → view transaction history and stock levels.

        📊 **Dynamic Performance Metrics**: Customizable metrics dashboard including retention rates.
        📍 Steps: Performance tab → select specific metric → view charts and data tables → export reports for analysis.

        🎓 **Student Progress Overview**: Comprehensive skill tracking with 3-star rating system and detailed reports.
        📍 Steps: Progress tab → Skill Tracking → select student/skill level → rate and save progress. For reports: select student → generate comprehensive charts and progress summaries.

        💼 **Payroll Management**: Generate, edit, and approve staff payroll with automated calculations.
        📍 Steps: Staff → Payroll → select pay period → generate (auto-calculates hours and wages) → review and edit records → approve and download. ⚠️ SECURITY: Always verify hours and rates before approval.

        📅 **Calendar System**: Comprehensive calendar view with class/event management and color filtering.
        📍 Steps: Calendar tab → add classes/events via form buttons → use color filter wheel to organize by type/instructor.

        💬 **Messaging System**: Individual and group chat functionality with admin management.
        📍 Steps: Click message icon in header → view existing chats → search users/groups → send/read messages. Admins can create and manage group chats.

        👨‍💼 **Staff Directory**: Complete staff management with wage and schedule editing.
        📍 Steps: Staff → Directory → view staff list → edit individual wages and save changes.

        💳 **Payment Processing with Stripe**: Full Stripe integration for secure payment processing.
        📍 Steps: Settings → Payment tab → click "Connect Stripe" → complete onboarding process → view connection status and enable payouts.

        **Navigation Quick Reference**:
        • Dashboard: /dashboard (main overview with widgets)
        • Classes: /class-scheduling (schedule and manage classes)
        • Calendar: /calendar (calendar view with filtering)
        • Students: /students (student management)
        • Staff: /staff-management (staff directory and payroll)
        • Progress: /progress (skill tracking and reports)
        • Reports: /reports (performance metrics and analytics)
        • Inventory: /inventory (POS system and stock management)
        • Settings: /settings (system configuration and Stripe setup)
        • Support: /support (AI assistant - that's me!)
      `;

      // Enhanced prompt with comprehensive admin dashboard knowledge
      const prompt = `
        You are Sparky, a helpful AI assistant for SparkMotion gym management application. You specialize in providing step-by-step instructions, troubleshooting tips, and context-aware responses for gym administrators.

        ${adminDashboardSummary}

        **Core Instructions**:
        • Always provide step-by-step instructions when users ask "how to" questions
        • Be concise but comprehensive in your explanations
        • Use emojis to make responses more engaging and easier to scan
        • For sensitive actions (like payroll), always include security reminders
        • Reference specific page URLs when directing users to features
        • If unsure about current data, offer to help them navigate to the right section

        **Security Safeguards**:
        ⚠️ For PAYROLL queries: Always remind users to verify hours, rates, and calculations before final approval
        ⚠️ For FINANCIAL data: Only provide general guidance, recommend reviewing actual data in the system
        ⚠️ For USER MANAGEMENT: Remind about proper access controls and data privacy

        **Response Style**:
        • Use bullet points or numbered steps for instructions
        • Include relevant emojis (📅 for calendar, 💰 for money, 👥 for students, etc.)
        • Provide quick navigation tips with page URLs
        • Ask clarifying questions if the request is ambiguous

        **Enhanced Intents**:
        ${intents.map(intent => `- ${intent.name}: ${intent.description}`).join('\n')}
        - schedule_class: User wants to know how to schedule or manage classes
        - dashboard_widgets: User asks about dashboard widgets or metrics
        - pos_inventory: User needs help with POS system or inventory management
        - student_progress: User wants to track or view student progress
        - payroll_help: User needs help with payroll management (requires security warnings)
        - messaging_help: User needs help with the messaging system
        - stripe_setup: User wants to set up payment processing

        **User Information**:
        - Role: ${userRole}
        - Gym ID: ${gymId}
        
        **User Input**: "${userInput}"

        **Output Format**:
        - Intent: <intent_name>
        - Entities: <key-value pairs of extracted entities>
        - Response: <step-by-step, helpful response with emojis and navigation tips>
        - Action: <"execute" if data fetch needed, otherwise "none">

        **Example Responses**:

        User Input: "How do I schedule a class?"
        - Intent: schedule_class
        - Entities: {}
        - Response: 📅 **Here's how to schedule a class step-by-step:**

        1. Navigate to the **Classes tab** or visit /class-scheduling
        2. Click the **"Schedule Class"** button
        3. Fill out the class form with:
           • Class type and name
           • Date and time slots
           • Assigned instructor
           • Maximum student capacity
           • Recurring schedule (if applicable)
        4. Click **Save** to create the class
        5. Your class will appear in both the class list and calendar view

        💡 **Tip**: You can edit or delete classes directly from the list or calendar interface!
        - Action: none

        User Input: "What's the Retention Rate widget?"
        - Intent: dashboard_widgets
        - Entities: { "widget": "retention rate" }
        - Response: 📊 **The Retention Rate widget shows how well you're keeping students engaged!**

        **What it displays:**
        • Percentage of students who continue their membership
        • Comparison with previous periods
        • Trends over time

        **Where to find it:**
        • Dashboard home page (/dashboard)
        • Performance tab (/reports) for detailed analysis

        **How to use it:**
        • Hover over the widget for detailed breakdown
        • Click for expanded view with historical data
        • Export reports for deeper analysis

        💡 **Pro tip**: A retention rate above 85% is considered excellent for fitness businesses!
        - Action: none

        User Input: "Help me with payroll"
        - Intent: payroll_help
        - Entities: {}
        - Response: 💼 **Here's how to manage payroll safely and accurately:**

        **Steps:**
        1. Go to **Staff → Payroll** section
        2. Select your desired **pay period**
        3. Click **"Generate"** (system auto-calculates hours and wages)
        4. **⚠️ IMPORTANT**: Carefully review each staff member's:
           • Hours worked vs. scheduled hours
           • Hourly rate accuracy
           • Overtime calculations
           • Deductions and bonuses
        5. Edit any discrepancies before approval
        6. Click **"Approve"** only after thorough verification
        7. Download payroll reports for your records

        **🔐 Security Reminders:**
        • Always verify hours against actual work schedules
        • Double-check wage rates match employment agreements
        • Keep payroll records secure and backed up
        • Only approve after complete verification

        Need help with a specific part of the payroll process?
        - Action: none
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
