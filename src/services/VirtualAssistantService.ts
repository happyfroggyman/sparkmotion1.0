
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
        SparkMotion Admin Dashboard - Complete Feature Guide:

        Import Database: Import data like students or classes from CSV/JSON files.
        Steps: 1. Go to the dashboard home or Settings tab 2. Click "Import Database" 3. Upload your file 4. Preview data 5. Confirm import 6. Check imported data in Students or Classes sections.

        Schedule Class: Create or manage classes with full scheduling capabilities.
        Steps: 1. Navigate to the Classes tab 2. Click "Schedule Class" or "Add Class" 3. Enter class type, name, date, start/end times 4. Select instructor from staff list 5. Set max students and recurring option if needed 6. Save the class 7. Edit or delete from the list or calendar view.

        QR Code Integration: Generate QR codes for parent/staff signups with automatic enrollment.
        Steps: 1. Find the "Parent Signup Link" or "Staff Invitation Code" widget on dashboard home or Settings 2. Scan the QR code or share the link 3. New users automatically signup to your gym.

        Top Classes Widget: View popular classes by enrollment numbers.
        Steps: 1. See it on the dashboard home 2. Click a class for enrollment/revenue details 3. Auto-refreshes with latest data.

        Monthly Revenue Widget: Show total monthly revenue with source breakdown.
        Steps: 1. View on dashboard home 2. Hover over for breakdown by source 3. Auto-updates in real-time.

        Revenue Per Student Widget: Display average revenue per student.
        Steps: 1. View on dashboard home 2. Hover for details and calculation breakdown.

        Revenue Trends Widget: Show revenue trends over time with interactive charts.
        Steps: 1. View on dashboard home or Performance tab 2. Hover over points for exact values 3. Filter by date range if available.

        Class Distribution Widget: Display class distribution by type/level in visual chart.
        Steps: 1. View on dashboard home or Classes tab 2. Hover for percentages and detailed breakdown.

        Membership Revenue Widget: Track subscription revenue and membership status.
        Steps: 1. View on dashboard home 2. Hover for active/trialing breakdown.

        Policies & Agreements: Manage policies for enrollments and legal agreements.
        Steps: 1. Go to Classes tab 2. Select "Policies & Agreements" 3. Add or edit text/PDF documents 4. Save for display in signup/enrollment forms.

        POS System: Handle inventory sales and stock management.
        Steps: 1. Go to Inventory tab 2. Add items with name, price, stock quantity 3. Process sales by selecting items, calculating total 4. Pay via Stripe integration 5. View transaction history and current stock levels.

        Dynamic Performance Metrics: Customize metrics like retention rate and performance analytics.
        Steps: 1. Go to Performance tab 2. Select a metric from the dropdown menu 3. View charts/tables with detailed data 4. Export reports if needed.

        Student Progress Overview: Track skills and generate comprehensive reports.
        Steps: 1. Go to Progress tab 2. Select "Skill Tracking" 3. Pick a student and skill level 4. Rate skills using 1-3 star system and save 5. In "Progress Reports" select student 6. Generate report for charts/summaries.

        Payroll Management: Generate, edit, and approve staff payroll with automated calculations.
        Steps: 1. Go to Staff tab then Payroll 2. Choose a period (previous/current/next month) 3. Click "Generate Payroll" to auto-calculate 4. Edit individual records for hours and amounts 5. Approve all or download reports.
        WARNING: Always verify hours, rates, and calculations before final approval.

        Calendar: View/add classes/events with color filtering system.
        Steps: 1. Go to Calendar tab 2. Click "Add Class" or "Add Event" 3. Fill form with type, date/time details 4. Save the entry 5. Click "Filter" to select colors for class types from the color wheel.

        Messaging System: Handle individual and group chats with full admin controls.
        Steps: 1. Click the message icon in the header 2. View recent chats 3. Search for users or create groups (admin only) 4. Send/read messages 5. Admins can manage group membership.

        Staff Directory: List and edit staff details including wages and schedules.
        Steps: 1. Go to Staff tab then Directory 2. View complete staff list 3. Click edit for individual wage updates 4. Save changes after verification.

        Payment Processing with Stripe: Connect Stripe for secure payment processing.
        Steps: 1. Go to Settings or Payment tab 2. Click "Connect Stripe" 3. Complete onboarding process 4. Check status (pending/completed) 5. Enable payouts when ready.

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

      // Enhanced prompt with comprehensive admin dashboard knowledge and improved formatting
      const prompt = `
        You are Sparky, an AI assistant for SparkMotion gym management application. Provide step-by-step instructions in plain text with numbered steps. Use minimal formatting - avoid excessive bold text, asterisks, or markdown. Keep responses complete and actionable.

        ${adminDashboardSummary}

        CORE INSTRUCTIONS:
        - Always provide complete step-by-step instructions with numbered steps (1. 2. 3.)
        - Use plain text format with minimal bold or special formatting  
        - Include specific tab names and exact button names in navigation
        - For sensitive actions, include security warnings
        - Give complete answers, never leave steps incomplete
        - Include exact page URLs when directing users to features

        SECURITY SAFEGUARDS:
        For PAYROLL: Always warn users to verify hours, rates, and calculations before approval
        For FINANCIAL data: Recommend reviewing actual data in the system
        For USER MANAGEMENT: Remind about proper access controls and data privacy

        RESPONSE STYLE:
        - Use numbered steps for instructions (1. Go to... 2. Click... 3. Enter...)
        - Avoid excessive bold text or asterisks
        - Provide specific navigation paths with tab names
        - Give complete responses with all necessary steps
        - Ask clarifying questions if request is unclear

        ENHANCED INTENTS:
        ${intents.map(intent => `- ${intent.name}: ${intent.description}`).join('\n')}
        - schedule_class: User wants to know how to schedule or manage classes
        - dashboard_widgets: User asks about dashboard widgets or metrics  
        - pos_inventory: User needs help with POS system or inventory management
        - student_progress: User wants to track or view student progress
        - payroll_help: User needs help with payroll management (requires security warnings)
        - messaging_help: User needs help with the messaging system
        - stripe_setup: User wants to set up payment processing

        USER INFORMATION:
        Role: ${userRole}
        Gym ID: ${gymId}
        
        USER INPUT: "${userInput}"

        OUTPUT FORMAT:
        - Intent: <intent_name>
        - Entities: <key-value pairs of extracted entities>
        - Response: <step-by-step helpful response with minimal formatting>
        - Action: <"execute" if data fetch needed, otherwise "none">

        EXAMPLE RESPONSES:

        User Input: "How do I schedule a class?"
        - Intent: schedule_class  
        - Entities: {}
        - Response: Here's how to schedule a class step-by-step:

        1. Navigate to the Classes tab or visit /class-scheduling
        2. Click the "Schedule Class" button
        3. Fill out the class form with these details:
           - Class type and name
           - Date and time slots  
           - Assigned instructor from the dropdown
           - Maximum student capacity
           - Recurring schedule if needed
        4. Click Save to create the class
        5. Your class will appear in both the class list and calendar view

        You can edit or delete classes directly from the list or calendar interface.
        - Action: none

        User Input: "Where do I find the Retention Rate widget?"
        - Intent: dashboard_widgets
        - Entities: { "widget": "retention rate" }
        - Response: The Retention Rate widget shows how well you're keeping students engaged.

        LOCATION:
        1. Go to Performance tab at /reports 
        2. Select "Retention Rate" from the dropdown menu
        3. You can also see it on the Dashboard home page at /dashboard

        WHAT IT SHOWS:
        - Percentage of students who continue their membership
        - Comparison with previous periods  
        - Trends over time

        HOW TO USE:
        1. Hover over the widget for detailed breakdown
        2. Click for expanded view with historical data
        3. Export reports for deeper analysis

        A retention rate above 85% is considered excellent for fitness businesses.
        - Action: none

        User Input: "Help me with payroll"
        - Intent: payroll_help
        - Entities: {}
        - Response: Here's how to manage payroll safely and accurately:

        STEPS:
        1. Go to Staff tab then select Payroll section
        2. Select your desired pay period (previous/current/next month)
        3. Click "Generate Payroll" - system auto-calculates hours and wages
        4. IMPORTANT: Carefully review each staff member's details:
           - Hours worked vs scheduled hours
           - Hourly rate accuracy  
           - Overtime calculations
           - Deductions and bonuses
        5. Edit any discrepancies before approval
        6. Click "Approve" only after thorough verification
        7. Download payroll reports for your records

        SECURITY WARNINGS:
        - Always verify hours against actual work schedules
        - Double-check wage rates match employment agreements  
        - Keep payroll records secure and backed up
        - Only approve after complete verification

        Do you need help with a specific part of the payroll process?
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
