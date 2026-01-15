// SparkMotion Sparky AI Knowledge Base
// Last Updated: January 2025
// Comprehensive documentation of all admin dashboard features

export const sparkyKnowledgeBase = {
  // ============================================
  // NAVIGATION & ROUTES
  // ============================================
  navigation: {
    routes: {
      dashboard: { path: '/dashboard', description: 'Main dashboard with customizable widgets' },
      classes: { path: '/class-scheduling', description: 'Class scheduling, attendance, billing, and policies' },
      calendar: { path: '/calendar', description: 'Calendar view of all classes and events' },
      students: { path: '/students', description: 'Student management and enrollment' },
      staffManagement: { path: '/staff-management', description: 'Staff scheduling, payroll, and directory' },
      progress: { path: '/progress', description: 'Skill tracking and progress reports' },
      reports: { path: '/reports', description: 'Analytics and custom report builder' },
      inventory: { path: '/inventory', description: 'POS system and inventory management' },
      settings: { path: '/settings', description: 'System configuration and customization' },
      support: { path: '/support', description: 'AI assistant (Sparky)' },
      messages: { path: '/messages', description: 'Messaging system for communication' }
    }
  },

  // ============================================
  // DASHBOARD & WIDGETS
  // ============================================
  dashboard: {
    overview: 'The dashboard is your command center with customizable widgets showing key metrics and quick actions.',
    
    widgets: {
      totalStudents: {
        name: 'Total Students',
        description: 'Shows the total number of active students with trend indicator',
        location: 'Dashboard home'
      },
      classesThisWeek: {
        name: 'Classes This Week',
        description: 'Shows the number of classes scheduled for the current week',
        location: 'Dashboard home'
      },
      monthlyRevenue: {
        name: 'Monthly Revenue',
        description: 'Displays total revenue for the current month with trend',
        location: 'Dashboard home'
      },
      newEnrollments: {
        name: 'New Enrollments',
        description: 'Shows recent enrollment count with trend indicator',
        location: 'Dashboard home'
      },
      quickActions: {
        name: 'Quick Actions',
        description: 'Shortcut buttons for common tasks like scheduling classes, adding students, and viewing reports',
        location: 'Dashboard home'
      },
      staffInvitationCode: {
        name: 'Staff Invitation Code',
        description: 'Displays the unique code staff members use to register. Click to copy.',
        location: 'Dashboard home'
      },
      parentSignupLink: {
        name: 'Parent Signup Link',
        description: 'Shows the QR code and link parents use to register. Share for easy onboarding.',
        location: 'Dashboard home'
      },
      classDistribution: {
        name: 'Class Distribution',
        description: 'Pie chart showing the breakdown of classes by type',
        location: 'Dashboard home'
      },
      topClasses: {
        name: 'Top Classes',
        description: 'Bar chart showing the 5 most popular classes by enrollment',
        location: 'Dashboard home'
      },
      enrollmentTrends: {
        name: 'Enrollment Trends',
        description: 'Line chart showing enrollment patterns over time',
        location: 'Dashboard home'
      },
      classCapacity: {
        name: 'Class Capacity',
        description: 'Shows average class utilization as a percentage',
        location: 'Dashboard home'
      },
      expiringSubscriptions: {
        name: 'Expiring Subscriptions',
        description: 'Lists subscriptions expiring soon so you can follow up with families',
        location: 'Dashboard home'
      }
    },
    
    customization: {
      editMode: {
        description: 'Enable edit mode to customize your dashboard layout',
        steps: [
          'Click the "Edit Dashboard" button in the top right corner',
          'Dashboard enters edit mode with drag handles visible',
          'Make your changes (drag, resize, add, remove)',
          'Click "Save Layout" when done'
        ]
      },
      dragAndDrop: {
        description: 'Rearrange widgets by dragging them',
        steps: [
          'Enter Edit Mode',
          'Click and hold on a widget',
          'Drag to desired position',
          'Release to drop'
        ]
      },
      resizeWidgets: {
        description: 'Change widget sizes',
        steps: [
          'Enter Edit Mode',
          'Hover over widget corner or edge',
          'Drag to resize',
          'Some widgets have minimum sizes'
        ]
      },
      addWidget: {
        description: 'Add new widgets to dashboard',
        steps: [
          'Enter Edit Mode',
          'Click "Add Widget" button',
          'Browse available widgets',
          'Click "Add" on desired widget'
        ]
      },
      removeWidget: {
        description: 'Remove widgets from dashboard',
        steps: [
          'Enter Edit Mode',
          'Click the X or remove icon on the widget',
          'Widget is removed (can be added back later)'
        ]
      }
    }
  },

  // ============================================
  // CLASSES & SCHEDULING (7 tabs)
  // ============================================
  classesScheduling: {
    overview: 'The Classes page (Class Scheduling) has 7 tabs: Schedule, Events, Attendance, Class Types, Payment, Billing, and Policies.',
    
    scheduleTab: {
      description: 'Create and manage recurring and one-time classes',
      features: {
        createClass: {
          steps: [
            'Go to Classes page (Class Scheduling)',
            'Click "Schedule" tab (default)',
            'Click "Add Class" or "Schedule New Class" button',
            'Fill in class details: Name, Description, Class Type',
            'Set Date, Start Time, and End Time',
            'Select Instructor from dropdown',
            'Set Max Students (capacity)',
            'Set Price and Registration Fee (optional)',
            'Toggle "Recurring" if class repeats weekly',
            'Select Day of Week for recurring classes',
            'Add Payment Plans if needed',
            'Click "Save" or "Create Class"'
          ],
          tips: [
            'Recurring classes automatically appear each week on the calendar',
            'You can edit a class later by clicking on it',
            'Delete a class by clicking the delete/trash icon'
          ]
        },
        editClass: {
          steps: [
            'Find the class in the list or calendar',
            'Click on the class or the edit icon',
            'Modify the desired fields',
            'Click "Save Changes"'
          ]
        },
        deleteClass: {
          steps: [
            'Find the class in the list',
            'Click the delete/trash icon',
            'Confirm deletion in the popup'
          ],
          warning: 'Deleting a class will remove all associated enrollments. This cannot be undone.'
        }
      }
    },

    eventsTab: {
      description: 'Schedule special events like open gym, birthday parties, camps, and workshops',
      features: {
        createEvent: {
          steps: [
            'Go to Classes page',
            'Click "Events" tab',
            'Click "Add Event" or "Create Event" button',
            'Select Event Type (Open Gym, Birthday Party, Camp, etc.)',
            'Enter Event Name and Description',
            'Set Date, Start Time, and End Time',
            'Enter Location',
            'Set Max Participants',
            'Set Price (optional)',
            'Toggle "Recurring" if event repeats',
            'Click "Save"'
          ],
          tips: [
            'Events appear on the calendar alongside classes',
            'Parents can register their children for events through the parent portal',
            'Track attendance just like regular classes'
          ]
        }
      }
    },

    attendanceTab: {
      description: 'Track daily attendance and manage makeup classes',
      features: {
        dailyAttendance: {
          steps: [
            'Go to Classes page',
            'Click "Attendance" tab',
            'Select a class from the dropdown',
            'Select the date',
            'View enrolled students',
            'Mark each student as: Present, Absent, Late, or Excused',
            'Add notes if needed',
            'Attendance auto-saves'
          ],
          statuses: [
            'Present - Student attended the class',
            'Absent - Student did not attend (creates makeup credit if enabled)',
            'Late - Student arrived late',
            'Excused - Excused absence (may or may not create makeup credit based on settings)'
          ]
        },
        studentLookup: {
          description: 'Search for any student to see their complete attendance history',
          steps: [
            'Go to Attendance tab',
            'Use the search box to find a student',
            'View their attendance record (attended vs missed)',
            'See makeup credits available'
          ]
        },
        makeupClasses: {
          description: 'Manage the makeup class system',
          steps: [
            'Go to Attendance tab',
            'Click "Makeup Classes" section',
            'View available makeup credits by student',
            'Schedule a makeup by selecting a class and date',
            'Confirm the makeup class'
          ],
          settings: [
            'Enable/disable makeup system in Settings or Makeup Settings',
            'Set expiration days for makeup credits',
            'Set maximum makeups per month',
            'Automatic credit creation when marking absences'
          ]
        }
      }
    },

    classTypesTab: {
      description: 'Create and manage categories for your classes',
      features: {
        createClassType: {
          steps: [
            'Go to Classes page',
            'Click "Class Types" tab',
            'Click "Add Class Type" button',
            'Enter the class type name (e.g., "Recreational", "Competitive", "Preschool")',
            'Click "Save"'
          ],
          tips: [
            'Class types help organize your schedule',
            'They also appear in reports for filtering',
            'Calendar colors can be set per class type'
          ]
        }
      }
    },

    paymentTab: {
      description: 'Configure payment processing with Stripe',
      features: {
        connectStripe: {
          steps: [
            'Go to Classes page',
            'Click "Payment" tab',
            'Click "Connect Stripe" button',
            'Complete Stripe onboarding (create or link account)',
            'Return to SparkMotion',
            'Verify connection status shows "Connected"'
          ],
          tips: [
            'Stripe handles all payment processing securely',
            'You can view your Stripe dashboard for detailed transaction info',
            'Payouts are managed in your Stripe account'
          ]
        }
      }
    },

    billingTab: {
      description: 'Mass billing features for charging multiple families at once',
      features: {
        oneTimeMassCharge: {
          description: 'Charge multiple students at once for fees like competition fees, uniforms, etc.',
          steps: [
            'Go to Classes page',
            'Click "Billing" tab',
            'Select "One-Time Mass Charge" section',
            'Select which students to charge (all or specific)',
            'Enter charge amount',
            'Enter description (what the charge is for)',
            'Review the total',
            'Click "Process Charge"',
            'Confirm in the popup'
          ],
          tips: [
            'Great for annual fees, equipment costs, or special events',
            'Charges go to the payment method on file',
            'View batch history to see past charges'
          ]
        },
        recurringCharges: {
          description: 'Set up automatic recurring charges like monthly tuition',
          steps: [
            'Go to Classes page',
            'Click "Billing" tab',
            'Select "Recurring Charges" section',
            'Click "Create Recurring Charge"',
            'Enter charge name (e.g., "Monthly Tuition")',
            'Set amount',
            'Choose frequency (weekly, monthly, annually)',
            'Select students to include',
            'Set start date',
            'Click "Create"'
          ],
          tips: [
            'Recurring charges process automatically on schedule',
            'Pause or cancel anytime',
            'View upcoming charges in the list'
          ]
        },
        batchHistory: {
          description: 'View history of all mass charge batches',
          steps: [
            'Go to Classes page',
            'Click "Billing" tab',
            'Select "Batch History" section',
            'View all past batches with status',
            'Click on a batch for details'
          ]
        }
      }
    },

    policiesTab: {
      description: 'Manage enrollment policies and waivers that parents must accept',
      features: {
        uploadPolicy: {
          steps: [
            'Go to Classes page',
            'Click "Policies" tab',
            'Click "Add Policy" or "Upload Policy"',
            'Enter policy title',
            'Upload PDF or enter policy text',
            'Set if required for enrollment',
            'Click "Save"'
          ]
        },
        manageWaivers: {
          steps: [
            'View all policies in the list',
            'Edit or delete existing policies',
            'View which parents have accepted',
            'Resend policy requests if needed'
          ],
          tips: [
            'Required policies must be accepted before enrollment',
            'Track acceptance status for compliance',
            'Update policies anytime - existing acceptances remain on file'
          ]
        }
      }
    }
  },

  // ============================================
  // STAFF MANAGEMENT (5 tabs)
  // ============================================
  staffManagement: {
    overview: 'The Staff Management page has 5 tabs: Scheduling, Payroll, Staff, Time Clock, and Reviews.',

    schedulingTab: {
      description: 'Manage staff work schedules',
      features: {
        weeklyView: {
          steps: [
            'Go to Staff Management page',
            'Click "Scheduling" tab',
            'View the weekly calendar',
            'Navigate between weeks using arrows',
            'Click on a time slot to add a shift'
          ]
        },
        addShift: {
          steps: [
            'Click on a day/time slot',
            'Select staff member',
            'Set start and end time',
            'Add notes if needed',
            'Click "Save"'
          ]
        },
        recurringSchedule: {
          steps: [
            'When adding a shift, toggle "Recurring"',
            'Select which days it repeats',
            'Set end date (optional)',
            'Save to create recurring shifts'
          ]
        },
        substituteRequests: {
          description: 'Handle staff substitute requests',
          steps: [
            'View pending substitute requests',
            'Assign a replacement staff member',
            'Notify both parties',
            'Update the schedule'
          ]
        }
      }
    },

    payrollTab: {
      description: 'Generate and manage staff payroll',
      features: {
        generatePayroll: {
          steps: [
            'Go to Staff Management page',
            'Click "Payroll" tab',
            'Select pay period (previous/current/next month)',
            'Click "Generate Payroll"',
            'Review hours and wages for each staff',
            'Edit any discrepancies',
            'Click "Approve" to finalize',
            'Download payroll report'
          ],
          warning: 'Be careful with payroll data! Always verify hours and wages before approving.'
        }
      }
    },

    staffDirectoryTab: {
      description: 'View and manage staff accounts',
      features: {
        viewStaff: {
          steps: [
            'Go to Staff Management page',
            'Click "Staff" tab',
            'View all staff members in the list',
            'See their role, email, and status'
          ]
        },
        editStaff: {
          steps: [
            'Find staff member in the list',
            'Click the edit icon',
            'Update hourly wage or details',
            'Click "Save"'
          ]
        },
        addStaff: {
          steps: [
            'Staff members self-register using the Staff Invitation Code',
            'They create their own account',
            'Admin can then edit their wage and permissions'
          ]
        }
      }
    },

    timeClockTab: {
      description: 'Monitor staff clock-in and clock-out records',
      features: {
        viewTimeEntries: {
          steps: [
            'Go to Staff Management page',
            'Click "Time Clock" tab',
            'View all clock entries',
            'Filter by staff member or date range',
            'See total hours worked'
          ]
        }
      }
    },

    reviewsTab: {
      description: 'View parent ratings and feedback for instructors',
      features: {
        viewReviews: {
          steps: [
            'Go to Staff Management page',
            'Click "Reviews" tab',
            'See average ratings by instructor',
            'Read individual feedback comments',
            'Use insights to improve training'
          ]
        }
      }
    }
  },

  // ============================================
  // INVENTORY MANAGEMENT (11 tabs)
  // ============================================
  inventoryManagement: {
    overview: 'The Inventory page has 11 tabs for complete inventory and point-of-sale management.',

    inventoryTab: {
      description: 'Manage your merchandise inventory',
      features: {
        addItem: {
          steps: [
            'Go to Inventory page',
            'Click "Inventory" tab',
            'Click "Add Item" button',
            'Enter item name',
            'Set price and cost',
            'Enter initial quantity',
            'Select category',
            'Set reorder point (optional)',
            'Add SKU/barcode (optional)',
            'Click "Save"'
          ]
        },
        editItem: {
          steps: [
            'Find item in the list',
            'Click edit icon',
            'Update fields as needed',
            'Click "Save"'
          ]
        }
      }
    },

    posTab: {
      description: 'Point of Sale system for processing sales',
      features: {
        processSale: {
          steps: [
            'Go to Inventory page',
            'Click "POS" tab',
            'Browse or search for items',
            'Click item to add to cart',
            'Adjust quantities if needed',
            'View total',
            'Select payment method',
            'Process payment with Stripe',
            'Print or email receipt'
          ]
        },
        viewTransactions: {
          steps: [
            'Scroll down on POS tab',
            'View recent transactions',
            'Click on transaction for details'
          ]
        }
      }
    },

    countTab: {
      description: 'Perform physical inventory counts',
      features: {
        startCount: {
          steps: [
            'Go to Inventory page',
            'Click "Count" tab',
            'Click "Start New Count"',
            'Select count type (full or partial)',
            'Go through each item',
            'Enter physical count',
            'Submit count for review'
          ]
        }
      }
    },

    variancesTab: {
      description: 'Review and resolve count discrepancies',
      features: {
        resolveVariance: {
          steps: [
            'Go to Inventory page',
            'Click "Variances" tab',
            'View items with discrepancies',
            'Investigate the cause',
            'Enter resolution reason',
            'Approve adjustment or recount'
          ]
        }
      }
    },

    historyTab: {
      description: 'View past inventory counts and results'
    },

    transactionsTab: {
      description: 'View all inventory transactions (sales, adjustments, receipts)'
    },

    suppliersTab: {
      description: 'Manage vendor contacts',
      features: {
        addSupplier: {
          steps: [
            'Go to Inventory page',
            'Click "Suppliers" tab',
            'Click "Add Supplier"',
            'Enter company name, contact, email, phone',
            'Add notes',
            'Click "Save"'
          ]
        }
      }
    },

    reorderTab: {
      description: 'View low stock alerts and reorder points'
    },

    valuationTab: {
      description: 'View total inventory value and cost analysis'
    },

    adjustTab: {
      description: 'Make manual stock adjustments',
      features: {
        adjustStock: {
          steps: [
            'Go to Inventory page',
            'Click "Adjust" tab',
            'Select item',
            'Enter adjustment amount (+/-)',
            'Select reason',
            'Add notes',
            'Submit adjustment'
          ]
        }
      }
    },

    purchaseOrdersTab: {
      description: 'Create and track purchase orders',
      features: {
        createPO: {
          steps: [
            'Go to Inventory page',
            'Click "Purchase Orders" tab',
            'Click "Create PO"',
            'Select supplier',
            'Add items and quantities',
            'Review total',
            'Submit PO',
            'Track status until received'
          ]
        },
        receivePO: {
          steps: [
            'Find PO in the list',
            'Click "Receive"',
            'Enter quantities received',
            'Note any discrepancies',
            'Complete receiving'
          ]
        }
      }
    }
  },

  // ============================================
  // REPORTS & ANALYTICS
  // ============================================
  reports: {
    overview: 'The Reports page provides analytics and a custom report builder.',

    enrollmentReport: {
      description: 'View enrollment metrics and trends',
      steps: [
        'Go to Reports page',
        'Click "Enrollment" tab or section',
        'View current enrollment numbers',
        'See trends over time',
        'Filter by date range or class type'
      ]
    },

    revenueReport: {
      description: 'View revenue breakdown and trends',
      steps: [
        'Go to Reports page',
        'Click "Revenue" section',
        'View monthly/yearly revenue',
        'See breakdown by source (classes, events, merchandise)',
        'Compare periods'
      ]
    },

    performanceReport: {
      description: 'View attendance rates and retention metrics',
      steps: [
        'Go to Reports page',
        'Click "Performance" section',
        'View attendance rates',
        'See student retention metrics',
        'Analyze instructor performance'
      ]
    },

    bankDepositsReport: {
      description: 'Track cash and check deposits',
      steps: [
        'Go to Reports page',
        'Click "Bank Deposits" section',
        'Record new deposits',
        'View deposit history',
        'Reconcile with bank statements'
      ]
    },

    customReportBuilder: {
      description: 'Create custom reports with your own filters and visualizations',
      steps: [
        'Go to Reports page',
        'Click "Report Builder" or navigate to /report-builder',
        'Click "Create New Report"',
        'Select data sources (students, enrollments, payments, etc.)',
        'Choose columns to include',
        'Add filters',
        'Configure visualization (chart type, grouping)',
        'Preview results',
        'Save report',
        'Schedule automatic delivery (optional)'
      ],
      tips: [
        'Save frequently used reports as favorites',
        'Schedule reports to run automatically',
        'Export to CSV or PDF'
      ]
    }
  },

  // ============================================
  // PROGRESS TRACKING
  // ============================================
  progress: {
    overview: 'Track student skills and generate progress reports.',

    skillTracking: {
      description: 'Rate and track student skills over time',
      steps: [
        'Go to Progress page',
        'Click "Skill Tracking" tab',
        'Select a skill level or category',
        'View students at that level',
        'Click on a student',
        'Rate skills (1-3 stars)',
        'Add notes',
        'Save progress'
      ],
      tips: [
        'Skills auto-save when you rate them',
        'View skill history over time',
        'Parents can see skill progress in their portal'
      ]
    },

    progressReports: {
      description: 'Generate formal progress reports for students',
      steps: [
        'Go to Progress page',
        'Click "Progress Reports" tab',
        'Select a student',
        'Choose report type or date range',
        'Generate report',
        'Review content',
        'Share with parents or download'
      ]
    }
  },

  // ============================================
  // CALENDAR
  // ============================================
  calendar: {
    overview: 'Visual calendar showing all classes and events.',
    
    features: {
      views: {
        description: 'Switch between different calendar views',
        options: ['Month view', 'Week view', 'Day view', 'Agenda view']
      },
      filtering: {
        description: 'Filter calendar by instructor or class type',
        steps: [
          'Go to Calendar page',
          'Use the filter dropdown',
          'Select instructor or class type',
          'Calendar updates to show only matching items'
        ]
      },
      colorCoding: {
        description: 'Classes are color-coded by type',
        steps: [
          'Colors are set in Settings > Calendar Colors or Calendar Settings',
          'Each class type can have its own color',
          'Makes it easy to identify class types at a glance'
        ]
      },
      addFromCalendar: {
        description: 'Add classes or events directly from the calendar',
        steps: [
          'Click on a date/time slot',
          'Choose "Add Class" or "Add Event"',
          'Fill in details',
          'Save'
        ]
      },
      googleCalendarSync: {
        description: 'Sync with Google Calendar',
        steps: [
          'Go to Calendar page',
          'Click "Google Calendar Integration" or settings icon',
          'Connect your Google account',
          'Select which calendars to sync',
          'Classes will appear in your Google Calendar'
        ]
      }
    }
  },

  // ============================================
  // STUDENTS
  // ============================================
  students: {
    overview: 'Manage all student information and enrollments.',
    
    features: {
      viewStudents: {
        steps: [
          'Go to Students page',
          'View all students in the list',
          'Use search to find specific students',
          'Click on a student for details'
        ]
      },
      addStudent: {
        steps: [
          'Go to Students page',
          'Click "Add Student" button',
          'Enter student name, age, gender',
          'Add parent contact information',
          'Add emergency contacts',
          'Save student'
        ],
        tip: 'Parents can also add students through the parent portal'
      },
      editStudent: {
        steps: [
          'Find student in the list',
          'Click on their name or edit icon',
          'Update information',
          'Save changes'
        ]
      },
      manageEnrollment: {
        steps: [
          'Open student details',
          'View current enrollments',
          'Add to a class',
          'Remove from a class',
          'View payment status'
        ]
      },
      parentContacts: {
        steps: [
          'Open student details',
          'View linked parent accounts',
          'See contact information',
          'Send messages'
        ]
      },
      applyDiscount: {
        steps: [
          'Open student details',
          'Click "Apply Discount"',
          'Select discount type (percentage or fixed)',
          'Enter amount',
          'Add reason',
          'Save'
        ]
      }
    }
  },

  // ============================================
  // SETTINGS (9 tabs)
  // ============================================
  settings: {
    overview: 'Configure all aspects of your SparkMotion gym.',

    profileTab: {
      description: 'Update your personal profile information',
      steps: [
        'Go to Settings page',
        'Click "Profile" tab',
        'Update name, email, phone',
        'Change profile picture',
        'Save changes'
      ]
    },

    subscriptionTab: {
      description: 'Manage your SparkMotion subscription',
      steps: [
        'Go to Settings page',
        'Click "Subscription" tab',
        'View current plan details',
        'Upgrade or change plan if needed',
        'View billing history'
      ]
    },

    billingTab: {
      description: 'Manage payment methods for your SparkMotion subscription',
      steps: [
        'Go to Settings page',
        'Click "Billing" tab',
        'View current payment method',
        'Add or update payment method',
        'View invoices'
      ]
    },

    notificationsTab: {
      description: 'Configure notification preferences',
      steps: [
        'Go to Settings page',
        'Click "Notifications" tab',
        'Toggle email notifications on/off',
        'Configure push notifications',
        'Set notification types'
      ]
    },

    appearanceTab: {
      description: 'Customize the look of your dashboard',
      steps: [
        'Go to Settings page',
        'Click "Appearance" tab',
        'Switch between light and dark theme',
        'Customize accent colors'
      ]
    },

    securityTab: {
      description: 'Manage account security',
      steps: [
        'Go to Settings page',
        'Click "Security" tab',
        'Change password',
        'Enable two-factor authentication',
        'View login history'
      ]
    },

    customizationTab: {
      description: 'Customize the parent portal branding',
      features: {
        portalBranding: {
          steps: [
            'Go to Settings page',
            'Click "Customization" tab',
            'Upload your gym logo',
            'Set brand colors (primary, secondary)',
            'Upload custom images for the portal',
            'Preview changes',
            'Save'
          ],
          tips: [
            'Logo appears in parent portal header',
            'Brand colors apply to buttons and accents',
            'Custom images appear on the portal landing page'
          ]
        }
      }
    },

    importDatabaseTab: {
      description: 'Import students and classes from files',
      steps: [
        'Go to Settings page',
        'Click "Import Database" tab',
        'Choose data type (students or classes)',
        'Upload CSV or JSON file',
        'Map columns to fields',
        'Preview data',
        'Confirm import'
      ],
      tips: [
        'Download template files for correct format',
        'Review data carefully before confirming',
        'Duplicate records are handled automatically'
      ]
    },

    announcementsTab: {
      description: 'Create announcements for parents',
      steps: [
        'Go to Settings page',
        'Click "Announcements" tab',
        'Click "Create Announcement"',
        'Enter title and content',
        'Set publish date',
        'Save and publish'
      ],
      tips: [
        'Announcements appear in the parent portal',
        'Schedule announcements in advance',
        'Edit or unpublish anytime'
      ]
    }
  },

  // ============================================
  // MESSAGING
  // ============================================
  messaging: {
    overview: 'Communicate with staff and parents through the messaging system.',
    
    features: {
      accessMessages: {
        steps: [
          'Click the message icon in the header',
          'View your conversations',
          'Click on a conversation to open'
        ]
      },
      sendMessage: {
        steps: [
          'Open a conversation',
          'Type your message',
          'Press Enter or click Send'
        ]
      },
      createGroup: {
        description: 'Admin can create group chats for announcements or team communication',
        steps: [
          'Go to Messages',
          'Click "New Group" or "+"',
          'Enter group name',
          'Select members',
          'Create group'
        ]
      },
      searchUsers: {
        steps: [
          'Go to Messages',
          'Use the search box',
          'Find users by name',
          'Click to start conversation'
        ]
      }
    }
  },

  // ============================================
  // TROUBLESHOOTING
  // ============================================
  troubleshooting: {
    cantSeeStudents: {
      problem: "I can't see my students",
      solutions: [
        'Check that you are logged in with the correct admin account',
        'Verify students are associated with your gym',
        'Refresh the page',
        'Clear browser cache and try again'
      ]
    },
    stripeNotConnecting: {
      problem: 'Stripe is not connecting',
      solutions: [
        'Make sure popup blockers are disabled',
        'Complete the Stripe onboarding fully',
        'Check Stripe dashboard for account status',
        'Try disconnecting and reconnecting',
        'Contact support if issues persist'
      ]
    },
    calendarEmpty: {
      problem: 'Calendar is showing empty',
      solutions: [
        'Check the date filters (make sure you are viewing the correct month)',
        'Clear any instructor filters',
        'Verify classes have been scheduled',
        'Refresh the page'
      ]
    },
    paymentFailing: {
      problem: 'Payments are failing',
      solutions: [
        'Verify Stripe is properly connected',
        'Check that the customer has a valid payment method',
        'Review error message in Stripe dashboard',
        'Ensure card is not expired or declined'
      ]
    },
    cantLogin: {
      problem: "Can't log in to account",
      solutions: [
        'Click "Forgot Password" to reset',
        'Check for correct email address',
        'Clear browser cache and cookies',
        'Try a different browser',
        'Contact support for account recovery'
      ]
    }
  },

  // ============================================
  // QUICK TIPS
  // ============================================
  quickTips: {
    general: [
      'Use the sidebar to navigate between main sections',
      'The dashboard gives you a quick overview of your gym',
      'Most actions auto-save, but look for Save buttons on forms',
      'Use the search function to quickly find students or classes',
      'Check the Support page (Sparky) for help anytime'
    ],
    efficiency: [
      'Set up recurring classes to save time',
      'Use recurring charges for consistent tuition billing',
      'Schedule reports to run automatically',
      'Use the QR code for quick parent signups',
      'Customize your dashboard widgets to see what matters most'
    ],
    security: [
      'Keep your password secure and unique',
      'Enable two-factor authentication for extra security',
      'Review payroll carefully before approving',
      'Check Stripe dashboard regularly for fraud alerts',
      'Log out when using shared computers'
    ]
  }
};

// Helper function to get a feature by path
export function getFeatureHelp(category: string, feature: string): string | null {
  try {
    const categoryData = (sparkyKnowledgeBase as any)[category];
    if (!categoryData) return null;
    
    if (categoryData[feature]) {
      return JSON.stringify(categoryData[feature], null, 2);
    }
    
    // Check in features sub-object
    if (categoryData.features && categoryData.features[feature]) {
      return JSON.stringify(categoryData.features[feature], null, 2);
    }
    
    return null;
  } catch {
    return null;
  }
}

// Generate a condensed knowledge summary for the prompt
export function generateKnowledgeSummary(): string {
  return `
SparkMotion Admin Dashboard - Complete Feature Guide

=== NAVIGATION ===
Dashboard: /dashboard - Main overview with customizable widgets
Classes: /class-scheduling - 7 tabs: Schedule, Events, Attendance, Class Types, Payment, Billing, Policies
Calendar: /calendar - Visual calendar with filtering and Google sync
Students: /students - Student management and enrollment
Staff Management: /staff-management - 5 tabs: Scheduling, Payroll, Staff, Time Clock, Reviews
Progress: /progress - Skill tracking and progress reports
Reports: /reports - Analytics and custom report builder
Inventory: /inventory - 11 tabs for POS and inventory management
Settings: /settings - 9 tabs for system configuration

=== DASHBOARD WIDGETS ===
- Total Students, Classes This Week, Monthly Revenue, New Enrollments
- Quick Actions, Staff Invitation Code, Parent Signup Link (QR)
- Class Distribution (pie), Top Classes (bar), Enrollment Trends (line)
- Class Capacity, Expiring Subscriptions
- Edit Mode: Click "Edit Dashboard" to drag, resize, add/remove widgets

=== CLASSES PAGE (7 TABS) ===
Schedule: Create/edit classes (recurring or one-time), set instructor, capacity, price
Events: Schedule open gym, birthday parties, camps, workshops
Attendance: Daily attendance (Present/Absent/Late/Excused), Student Lookup, Makeup Classes
Class Types: Create categories like Recreational, Competitive, Preschool
Payment: Connect Stripe for payment processing
Billing: One-Time Mass Charge, Recurring Charges, Batch History
Policies: Upload PDF policies/waivers for enrollment

=== STAFF MANAGEMENT (5 TABS) ===
Scheduling: Weekly calendar, add/edit shifts, recurring schedules, substitute requests
Payroll: Generate payroll by period, review hours/wages, approve, download (CAREFUL!)
Staff: View directory, edit wages
Time Clock: View clock-in/out records
Reviews: See parent ratings and feedback for instructors

=== INVENTORY (11 TABS) ===
Inventory: Add/edit merchandise items
POS: Process sales with Stripe, view transactions
Count: Physical inventory counts
Variances: Resolve discrepancies
History: Past count records
Transactions: All inventory movements
Suppliers: Vendor management
Reorder: Low stock alerts
Valuation: Total inventory value
Adjust: Manual stock adjustments
Purchase Orders: Create/track POs

=== REPORTS ===
Enrollment Report: Metrics and trends
Revenue Report: Breakdown by source, compare periods
Performance Report: Attendance rates, retention
Bank Deposits: Track cash/check deposits
Custom Report Builder: Create custom reports with filters, charts, scheduling

=== PROGRESS TRACKING ===
Skill Tracking: Rate skills 1-3 stars, add notes, view history
Progress Reports: Generate and share formal reports

=== CALENDAR ===
Views: Month, Week, Day, Agenda
Filtering: By instructor or class type
Color Coding: Set colors per class type
Google Calendar Sync: Connect for two-way sync

=== STUDENTS ===
View/search students, add new students, edit details
Manage enrollments, view parent contacts
Apply discounts (percentage or fixed)

=== SETTINGS (9 TABS) ===
Profile: Update personal info
Subscription: Manage SparkMotion plan
Billing: Payment methods for subscription
Notifications: Email/push preferences
Appearance: Light/dark theme
Security: Password, 2FA
Customization: Parent portal branding (logo, colors)
Import Database: Upload CSV/JSON for students/classes
Announcements: Create parent announcements

=== MESSAGING ===
Access via header icon, send messages, create groups (admin only), search users

=== TROUBLESHOOTING ===
- Can't see students: Check login, gym association, refresh
- Stripe not connecting: Disable popup blockers, complete onboarding
- Calendar empty: Check date/instructor filters
- Payment failing: Verify Stripe connection, check card status
- Can't login: Reset password, clear cache
  `;
}
