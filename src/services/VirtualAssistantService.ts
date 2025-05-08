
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

      // Knowledge base for common queries
      const knowledgeBase = `
        **Knowledge Base**:
        - "Where do I find my financial reports?": "You can find your financial reports on the Reports page. Navigate to /reports to view them."
        - "How do I register for a class?": "To register for a class, navigate to the Classes page at /classes, select a class, and click 'Register'."
        - "What classes are available tomorrow?": "I can check the class schedule for you. Let me fetch tomorrow's classes."
        - "How do I reset my password?": "To reset your password, go to the Account Settings page at /settings and click 'Reset Password'."
        - "How do I add a new student?": "To add a new student, go to the Students page at /students and click the 'Add Student' button."
        - "How much do I owe?": "I can check your billing details for you. Let me fetch your payment information."
        - "How do I view my gym's performance?": "You can view your gym's performance metrics on the Dashboard page at /dashboard."
        - "How do I track student progress?": "You can track student progress on the Progress page at /progress."
        - "How do I manage inventory?": "You can manage inventory on the Inventory page at /inventory."
        - "How do I schedule a class?": "To schedule a class, go to the Class Scheduling page at /class-scheduling and click 'Add Class'."
      `;

      // Build the prompt for the AI
      const prompt = `
        You are Sparky, an AI assistant for the SparkMotion gym management application. Your job is to provide helpful, accurate responses to user queries and commands. Based on the user's input, identify the most appropriate intent, extract relevant entities, and provide a helpful response.

        ${knowledgeBase}

        **Intents**:
        ${intents.map(intent => `- ${intent.name}: ${intent.description}`).join('\n')}

        **User Information**:
        - Role: ${userRole}
        - Gym ID: ${gymId}
        
        **User Input**: "${userInput}"

        **Output Format**:
        - Intent: <intent_name>
        - Entities: <key-value pairs of extracted entities, e.g., month: June, day: tomorrow>
        - Response: <clear, helpful response to the user, or a clarifying question if input is ambiguous>
        - Action: <"execute" if an action is needed, otherwise "none">

        **Examples**:
        User Input: "Where do I find my financial reports?"
        - Intent: find_financial_report
        - Entities: {}
        - Response: You can find your financial reports on the Reports page. Navigate to /reports to view them.
        - Action: none

        User Input: "Sparky, make me a financial report for the month of June."
        - Intent: generate_financial_report
        - Entities: { "month": "June" }
        - Response: I'll generate a financial report for June. Please wait a moment.
        - Action: execute

        User Input: "What classes are available tomorrow?"
        - Intent: check_class_schedule
        - Entities: { "day": "tomorrow" }
        - Response: I can check the class schedule for you. Let me fetch tomorrow's classes.
        - Action: execute

        User Input: "Can you help with my account?"
        - Intent: account_management
        - Entities: {}
        - Response: Can you specify what you need help with regarding your account? For example, do you want to reset your password, update your profile, or something else?
        - Action: none

        User Input: "How many students attended classes last week?"
        - Intent: performance_metrics
        - Entities: { "timeframe": "last week", "metric": "attendance" }
        - Response: Let me check how many students attended classes last week. I'll gather that attendance data for you.
        - Action: execute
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
