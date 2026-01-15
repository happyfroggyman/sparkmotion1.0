export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          content: string
          created_at: string
          gym_id: string
          id: string
          is_active: boolean
          publish_date: string
          title: string
        }
        Insert: {
          content: string
          created_at?: string
          gym_id: string
          id?: string
          is_active?: boolean
          publish_date?: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          gym_id?: string
          id?: string
          is_active?: boolean
          publish_date?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          class_id: string | null
          created_at: string
          date: string
          gym_id: string
          id: string
          notes: string | null
          present: boolean | null
          status: string
          student_id: string | null
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          date: string
          gym_id: string
          id?: string
          notes?: string | null
          present?: boolean | null
          status: string
          student_id?: string | null
        }
        Update: {
          class_id?: string | null
          created_at?: string
          date?: string
          gym_id?: string
          id?: string
          notes?: string | null
          present?: boolean | null
          status?: string
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_attendance_class_id"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_deposits: {
        Row: {
          cash_amount: number
          check_amount: number
          created_at: string | null
          created_by: string | null
          deposit_date: string
          gym_id: string
          id: string
          notes: string | null
          payment_ids: string[] | null
          sale_ids: string[] | null
          total_amount: number
        }
        Insert: {
          cash_amount?: number
          check_amount?: number
          created_at?: string | null
          created_by?: string | null
          deposit_date: string
          gym_id: string
          id?: string
          notes?: string | null
          payment_ids?: string[] | null
          sale_ids?: string[] | null
          total_amount?: number
        }
        Update: {
          cash_amount?: number
          check_amount?: number
          created_at?: string | null
          created_by?: string | null
          deposit_date?: string
          gym_id?: string
          id?: string
          notes?: string | null
          payment_ids?: string[] | null
          sale_ids?: string[] | null
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "bank_deposits_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_deposits_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_settings: {
        Row: {
          color: string
          created_at: string | null
          gym_id: string
          id: string
          type_id: string | null
          updated_at: string | null
        }
        Insert: {
          color: string
          created_at?: string | null
          gym_id: string
          id?: string
          type_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string
          created_at?: string | null
          gym_id?: string
          id?: string
          type_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      camps: {
        Row: {
          capacity: number
          created_at: string | null
          description: string | null
          end_date: string
          enrolled: number | null
          gym_id: string
          id: string
          name: string
          start_date: string
        }
        Insert: {
          capacity?: number
          created_at?: string | null
          description?: string | null
          end_date: string
          enrolled?: number | null
          gym_id: string
          id?: string
          name: string
          start_date: string
        }
        Update: {
          capacity?: number
          created_at?: string | null
          description?: string | null
          end_date?: string
          enrolled?: number | null
          gym_id?: string
          id?: string
          name?: string
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "camps_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      charge_batches: {
        Row: {
          batch_name: string
          charge_amount: number
          charge_description: string
          charge_type: string
          created_at: string
          created_by: string
          gym_id: string
          id: string
          recurring_charge_id: string | null
          status: string
          student_count: number
          student_ids: string[]
          total_amount: number
        }
        Insert: {
          batch_name: string
          charge_amount: number
          charge_description: string
          charge_type?: string
          created_at?: string
          created_by: string
          gym_id: string
          id?: string
          recurring_charge_id?: string | null
          status?: string
          student_count?: number
          student_ids: string[]
          total_amount: number
        }
        Update: {
          batch_name?: string
          charge_amount?: number
          charge_description?: string
          charge_type?: string
          created_at?: string
          created_by?: string
          gym_id?: string
          id?: string
          recurring_charge_id?: string | null
          status?: string
          student_count?: number
          student_ids?: string[]
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "charge_batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "charge_batches_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "charge_batches_recurring_charge_id_fkey"
            columns: ["recurring_charge_id"]
            isOneToOne: false
            referencedRelation: "recurring_charges"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_logs: {
        Row: {
          created_at: string
          id: string
          message: string
          sender: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          sender: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          sender?: string
          user_id?: string
        }
        Relationships: []
      }
      class_sessions: {
        Row: {
          class_id: string | null
          created_at: string
          date: string
          id: string
          notes: string | null
          status: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          status?: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          status?: string
        }
        Relationships: []
      }
      class_types: {
        Row: {
          created_at: string | null
          gym_id: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          gym_id: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          gym_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_types_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          class_type_id: string | null
          created_at: string | null
          date: string
          day_of_week: string | null
          description: string | null
          end_time: string
          gender: string | null
          gym_id: string
          id: string
          instructor: string | null
          is_recurring: boolean | null
          max_age: number | null
          max_students: number
          min_age: number | null
          name: string
          payment_plans: Json | null
          price: number | null
          program_id: string | null
          registration_fee: number | null
          registration_fee_description: string | null
          registration_fee_required: boolean | null
          start_time: string
        }
        Insert: {
          class_type_id?: string | null
          created_at?: string | null
          date: string
          day_of_week?: string | null
          description?: string | null
          end_time: string
          gender?: string | null
          gym_id: string
          id?: string
          instructor?: string | null
          is_recurring?: boolean | null
          max_age?: number | null
          max_students?: number
          min_age?: number | null
          name: string
          payment_plans?: Json | null
          price?: number | null
          program_id?: string | null
          registration_fee?: number | null
          registration_fee_description?: string | null
          registration_fee_required?: boolean | null
          start_time: string
        }
        Update: {
          class_type_id?: string | null
          created_at?: string | null
          date?: string
          day_of_week?: string | null
          description?: string | null
          end_time?: string
          gender?: string | null
          gym_id?: string
          id?: string
          instructor?: string | null
          is_recurring?: boolean | null
          max_age?: number | null
          max_students?: number
          min_age?: number | null
          name?: string
          payment_plans?: Json | null
          price?: number | null
          program_id?: string | null
          registration_fee?: number | null
          registration_fee_description?: string | null
          registration_fee_required?: boolean | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_class_type_id_fkey"
            columns: ["class_type_id"]
            isOneToOne: false
            referencedRelation: "class_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_classes_instructor_id"
            columns: ["instructor"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_reports: {
        Row: {
          chart_config: Json | null
          columns: Json
          created_at: string
          created_by: string
          data_sources: Json
          description: string | null
          filters: Json
          grouping: Json | null
          gym_id: string
          id: string
          is_favorite: boolean
          is_template: boolean
          last_run_at: string | null
          name: string
          report_type: string
          schedule: Json | null
          sorting: Json | null
          updated_at: string
        }
        Insert: {
          chart_config?: Json | null
          columns?: Json
          created_at?: string
          created_by: string
          data_sources?: Json
          description?: string | null
          filters?: Json
          grouping?: Json | null
          gym_id: string
          id?: string
          is_favorite?: boolean
          is_template?: boolean
          last_run_at?: string | null
          name: string
          report_type?: string
          schedule?: Json | null
          sorting?: Json | null
          updated_at?: string
        }
        Update: {
          chart_config?: Json | null
          columns?: Json
          created_at?: string
          created_by?: string
          data_sources?: Json
          description?: string | null
          filters?: Json
          grouping?: Json | null
          gym_id?: string
          id?: string
          is_favorite?: boolean
          is_template?: boolean
          last_run_at?: string | null
          name?: string
          report_type?: string
          schedule?: Json | null
          sorting?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_reports_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_payment_methods: {
        Row: {
          card_brand: string | null
          card_exp_month: number | null
          card_exp_year: number | null
          card_last4: string | null
          created_at: string | null
          id: string
          is_default: boolean | null
          stripe_customer_id: string
          stripe_payment_method_id: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          card_brand?: string | null
          card_exp_month?: number | null
          card_exp_year?: number | null
          card_last4?: string | null
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          stripe_customer_id: string
          stripe_payment_method_id: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          card_brand?: string | null
          card_exp_month?: number | null
          card_exp_year?: number | null
          card_last4?: string | null
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          stripe_customer_id?: string
          stripe_payment_method_id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      dashboard_config: {
        Row: {
          config: Json
          created_at: string | null
          id: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          config: Json
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          config?: Json
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          active: boolean | null
          cancel_at_period_end: boolean | null
          class_id: string
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          discount_amount: number | null
          discount_reason: string | null
          discount_type: string | null
          drop_date: string | null
          drop_reason: string | null
          end_date: string | null
          gym_id: string
          id: string
          payment_plan: string | null
          payment_status: string | null
          start_date: string
          stripe_subscription_id: string | null
          student_id: string
          will_renew: boolean | null
        }
        Insert: {
          active?: boolean | null
          cancel_at_period_end?: boolean | null
          class_id: string
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_amount?: number | null
          discount_reason?: string | null
          discount_type?: string | null
          drop_date?: string | null
          drop_reason?: string | null
          end_date?: string | null
          gym_id: string
          id?: string
          payment_plan?: string | null
          payment_status?: string | null
          start_date?: string
          stripe_subscription_id?: string | null
          student_id: string
          will_renew?: boolean | null
        }
        Update: {
          active?: boolean | null
          cancel_at_period_end?: boolean | null
          class_id?: string
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_amount?: number | null
          discount_reason?: string | null
          discount_type?: string | null
          drop_date?: string | null
          drop_reason?: string | null
          end_date?: string | null
          gym_id?: string
          id?: string
          payment_plan?: string | null
          payment_status?: string | null
          start_date?: string
          stripe_subscription_id?: string | null
          student_id?: string
          will_renew?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_enrollments_class_id"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      event_instances: {
        Row: {
          created_at: string | null
          date: string
          end_time: string
          event_id: string
          id: string
          start_time: string
        }
        Insert: {
          created_at?: string | null
          date: string
          end_time: string
          event_id: string
          id?: string
          start_time: string
        }
        Update: {
          created_at?: string | null
          date?: string
          end_time?: string
          event_id?: string
          id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_instances_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registrations: {
        Row: {
          attended: boolean | null
          discount_amount: number | null
          discount_reason: string | null
          discount_type: string | null
          event_instance_id: string
          id: string
          notes: string | null
          registration_date: string
          student_id: string
        }
        Insert: {
          attended?: boolean | null
          discount_amount?: number | null
          discount_reason?: string | null
          discount_type?: string | null
          event_instance_id: string
          id?: string
          notes?: string | null
          registration_date?: string
          student_id: string
        }
        Update: {
          attended?: boolean | null
          discount_amount?: number | null
          discount_reason?: string | null
          discount_type?: string | null
          event_instance_id?: string
          id?: string
          notes?: string | null
          registration_date?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_instance_id_fkey"
            columns: ["event_instance_id"]
            isOneToOne: false
            referencedRelation: "event_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_registrations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string | null
          date: string | null
          day_of_week: string | null
          description: string | null
          end_time: string
          gym_id: string
          id: string
          is_recurring: boolean
          location: string
          max_participants: number
          name: string
          price: number | null
          start_time: string
          type: string
        }
        Insert: {
          created_at?: string | null
          date?: string | null
          day_of_week?: string | null
          description?: string | null
          end_time: string
          gym_id: string
          id?: string
          is_recurring?: boolean
          location: string
          max_participants: number
          name: string
          price?: number | null
          start_time: string
          type: string
        }
        Update: {
          created_at?: string | null
          date?: string | null
          day_of_week?: string | null
          description?: string | null
          end_time?: string
          gym_id?: string
          id?: string
          is_recurring?: boolean
          location?: string
          max_participants?: number
          name?: string
          price?: number | null
          start_time?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string | null
          user_id: string
        }
        Insert: {
          group_id: string
          id?: string
          joined_at?: string | null
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_group_members_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string | null
          creator_id: string
          gym_id: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          creator_id: string
          gym_id: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          creator_id?: string
          gym_id?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      gym_credits: {
        Row: {
          admin_reason: string | null
          admin_user_id: string | null
          amount: number
          created_at: string
          description: string | null
          gym_id: string
          id: string
          order_id: string | null
          source: string
          type: string
          user_id: string
        }
        Insert: {
          admin_reason?: string | null
          admin_user_id?: string | null
          amount: number
          created_at?: string
          description?: string | null
          gym_id: string
          id?: string
          order_id?: string | null
          source: string
          type: string
          user_id: string
        }
        Update: {
          admin_reason?: string | null
          admin_user_id?: string | null
          amount?: number
          created_at?: string
          description?: string | null
          gym_id?: string
          id?: string
          order_id?: string | null
          source?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_credits_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_credits_balance: {
        Row: {
          balance: number
          gym_id: string
          parent_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          gym_id: string
          parent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          gym_id?: string
          parent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_credits_balance_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_paypal_accounts: {
        Row: {
          account_status: string | null
          created_at: string | null
          gym_id: string | null
          id: string
          onboarding_completed: boolean | null
          payouts_enabled: boolean | null
          paypal_account_id: string | null
          updated_at: string | null
        }
        Insert: {
          account_status?: string | null
          created_at?: string | null
          gym_id?: string | null
          id?: string
          onboarding_completed?: boolean | null
          payouts_enabled?: boolean | null
          paypal_account_id?: string | null
          updated_at?: string | null
        }
        Update: {
          account_status?: string | null
          created_at?: string | null
          gym_id?: string | null
          id?: string
          onboarding_completed?: boolean | null
          payouts_enabled?: boolean | null
          paypal_account_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gym_paypal_accounts_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_quickbooks_accounts: {
        Row: {
          account_status: string | null
          created_at: string
          gym_id: string
          id: string
          onboarding_completed: boolean
          payouts_enabled: boolean | null
          quickbooks_account_id: string | null
          updated_at: string
        }
        Insert: {
          account_status?: string | null
          created_at?: string
          gym_id: string
          id?: string
          onboarding_completed?: boolean
          payouts_enabled?: boolean | null
          quickbooks_account_id?: string | null
          updated_at?: string
        }
        Update: {
          account_status?: string | null
          created_at?: string
          gym_id?: string
          id?: string
          onboarding_completed?: boolean
          payouts_enabled?: boolean | null
          quickbooks_account_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      gym_settings: {
        Row: {
          class_types: Json
          created_at: string
          id: string
          policies: Json
          pricing_options: Json
          updated_at: string
        }
        Insert: {
          class_types?: Json
          created_at?: string
          id?: string
          policies?: Json
          pricing_options?: Json
          updated_at?: string
        }
        Update: {
          class_types?: Json
          created_at?: string
          id?: string
          policies?: Json
          pricing_options?: Json
          updated_at?: string
        }
        Relationships: []
      }
      gym_stripe_accounts: {
        Row: {
          account_status: string | null
          created_at: string
          gym_id: string
          id: string
          onboarding_completed: boolean | null
          payouts_enabled: boolean | null
          stripe_account_id: string
          updated_at: string
        }
        Insert: {
          account_status?: string | null
          created_at?: string
          gym_id: string
          id?: string
          onboarding_completed?: boolean | null
          payouts_enabled?: boolean | null
          stripe_account_id: string
          updated_at?: string
        }
        Update: {
          account_status?: string | null
          created_at?: string
          gym_id?: string
          id?: string
          onboarding_completed?: boolean | null
          payouts_enabled?: boolean | null
          stripe_account_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_stripe_accounts_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: true
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      gyms: {
        Row: {
          address: string | null
          billing_anchor_day: number | null
          billing_anchor_enabled: boolean | null
          city: string | null
          code: string | null
          created_at: string
          created_by: string | null
          id: string
          makeup_expiration_days: number | null
          makeup_system_enabled: boolean | null
          max_makeups_per_month: number | null
          name: string
          parent_signup_code: string | null
          phone_number: string | null
          postal_code: string | null
          preferred_processor: string | null
          signup_code: string | null
          slug: string
          state: string | null
          street: string | null
          stripe_account_id: string | null
        }
        Insert: {
          address?: string | null
          billing_anchor_day?: number | null
          billing_anchor_enabled?: boolean | null
          city?: string | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          makeup_expiration_days?: number | null
          makeup_system_enabled?: boolean | null
          max_makeups_per_month?: number | null
          name: string
          parent_signup_code?: string | null
          phone_number?: string | null
          postal_code?: string | null
          preferred_processor?: string | null
          signup_code?: string | null
          slug: string
          state?: string | null
          street?: string | null
          stripe_account_id?: string | null
        }
        Update: {
          address?: string | null
          billing_anchor_day?: number | null
          billing_anchor_enabled?: boolean | null
          city?: string | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          makeup_expiration_days?: number | null
          makeup_system_enabled?: boolean | null
          max_makeups_per_month?: number | null
          name?: string
          parent_signup_code?: string | null
          phone_number?: string | null
          postal_code?: string | null
          preferred_processor?: string | null
          signup_code?: string | null
          slug?: string
          state?: string | null
          street?: string | null
          stripe_account_id?: string | null
        }
        Relationships: []
      }
      inventory_categories: {
        Row: {
          created_at: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      inventory_count_items: {
        Row: {
          count_id: string
          counted_at: string
          counted_by: string | null
          counted_quantity: number
          id: string
          item_id: string
          notes: string | null
          system_quantity: number
          variance: number | null
          variance_reason: string | null
        }
        Insert: {
          count_id: string
          counted_at?: string
          counted_by?: string | null
          counted_quantity: number
          id?: string
          item_id: string
          notes?: string | null
          system_quantity: number
          variance?: number | null
          variance_reason?: string | null
        }
        Update: {
          count_id?: string
          counted_at?: string
          counted_by?: string | null
          counted_quantity?: number
          id?: string
          item_id?: string
          notes?: string | null
          system_quantity?: number
          variance?: number | null
          variance_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_count_items_count_id_fkey"
            columns: ["count_id"]
            isOneToOne: false
            referencedRelation: "inventory_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_count_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_counts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          count_date: string
          count_time: string | null
          count_type: string
          created_at: string
          gym_id: string
          id: string
          notes: string | null
          performed_by: string | null
          status: string
          total_items_counted: number | null
          updated_at: string
          variances_found: number | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          count_date: string
          count_time?: string | null
          count_type?: string
          created_at?: string
          gym_id: string
          id?: string
          notes?: string | null
          performed_by?: string | null
          status?: string
          total_items_counted?: number | null
          updated_at?: string
          variances_found?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          count_date?: string
          count_time?: string | null
          count_type?: string
          created_at?: string
          gym_id?: string
          id?: string
          notes?: string | null
          performed_by?: string | null
          status?: string
          total_items_counted?: number | null
          updated_at?: string
          variances_found?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_counts_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          barcode: string | null
          category_id: string | null
          cost_price: number | null
          created_at: string | null
          gym_id: string | null
          id: string
          last_counted_at: string | null
          last_counted_quantity: number | null
          name: string
          price: number
          quantity: number
          reorder_point: number | null
          reorder_quantity: number | null
          sku: string | null
          supplier_id: string | null
          threshold: number
        }
        Insert: {
          barcode?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          gym_id?: string | null
          id?: string
          last_counted_at?: string | null
          last_counted_quantity?: number | null
          name: string
          price: number
          quantity?: number
          reorder_point?: number | null
          reorder_quantity?: number | null
          sku?: string | null
          supplier_id?: string | null
          threshold?: number
        }
        Update: {
          barcode?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string | null
          gym_id?: string | null
          id?: string
          last_counted_at?: string | null
          last_counted_quantity?: number | null
          name?: string
          price?: number
          quantity?: number
          reorder_point?: number | null
          reorder_quantity?: number | null
          sku?: string | null
          supplier_id?: string | null
          threshold?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "inventory_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "inventory_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_po_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          po_id: string
          quantity_ordered: number
          quantity_received: number
          unit_cost: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          po_id: string
          quantity_ordered: number
          quantity_received?: number
          unit_cost: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          po_id?: string
          quantity_ordered?: number
          quantity_received?: number
          unit_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_po_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_po_items_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "inventory_purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_purchase_orders: {
        Row: {
          actual_delivery_date: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          expected_delivery_date: string | null
          gym_id: string
          id: string
          notes: string | null
          order_date: string
          po_number: string
          received_by: string | null
          shipping_cost: number
          status: string
          subtotal: number
          supplier_id: string
          tax_amount: number
          total_amount: number
          updated_at: string
        }
        Insert: {
          actual_delivery_date?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          expected_delivery_date?: string | null
          gym_id: string
          id?: string
          notes?: string | null
          order_date?: string
          po_number: string
          received_by?: string | null
          shipping_cost?: number
          status?: string
          subtotal?: number
          supplier_id: string
          tax_amount?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          actual_delivery_date?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          expected_delivery_date?: string | null
          gym_id?: string
          id?: string
          notes?: string | null
          order_date?: string
          po_number?: string
          received_by?: string | null
          shipping_cost?: number
          status?: string
          subtotal?: number
          supplier_id?: string
          tax_amount?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_purchase_orders_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "inventory_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_sales: {
        Row: {
          created_at: string
          deposit_batch_id: string | null
          deposit_date: string | null
          deposited: boolean | null
          gym_id: string
          id: string
          payment_method: string | null
          sale_amount: number
          sale_date: string
        }
        Insert: {
          created_at?: string
          deposit_batch_id?: string | null
          deposit_date?: string | null
          deposited?: boolean | null
          gym_id: string
          id?: string
          payment_method?: string | null
          sale_amount: number
          sale_date?: string
        }
        Update: {
          created_at?: string
          deposit_batch_id?: string | null
          deposit_date?: string | null
          deposited?: boolean | null
          gym_id?: string
          id?: string
          payment_method?: string | null
          sale_amount?: number
          sale_date?: string
        }
        Relationships: []
      }
      inventory_suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          gym_id: string
          id: string
          is_active: boolean
          name: string
          notes: string | null
          payment_terms: string | null
          phone: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          gym_id: string
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          gym_id?: string
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_suppliers_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_transactions: {
        Row: {
          cost_per_unit: number | null
          created_at: string
          gym_id: string
          id: string
          item_id: string
          new_quantity: number
          notes: string | null
          performed_by: string | null
          previous_quantity: number
          quantity_change: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          transaction_date: string
          transaction_type: string
        }
        Insert: {
          cost_per_unit?: number | null
          created_at?: string
          gym_id: string
          id?: string
          item_id: string
          new_quantity: number
          notes?: string | null
          performed_by?: string | null
          previous_quantity: number
          quantity_change: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          transaction_date?: string
          transaction_type: string
        }
        Update: {
          cost_per_unit?: number | null
          created_at?: string
          gym_id?: string
          id?: string
          item_id?: string
          new_quantity?: number
          notes?: string | null
          performed_by?: string | null
          previous_quantity?: number
          quantity_change?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          transaction_date?: string
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      makeup_classes: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string | null
          gym_id: string
          id: string
          makeup_class_id: string | null
          makeup_date: string | null
          notes: string | null
          original_attendance_id: string | null
          original_class_id: string | null
          original_date: string
          status: string
          student_id: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          gym_id: string
          id?: string
          makeup_class_id?: string | null
          makeup_date?: string | null
          notes?: string | null
          original_attendance_id?: string | null
          original_class_id?: string | null
          original_date: string
          status?: string
          student_id: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          gym_id?: string
          id?: string
          makeup_class_id?: string | null
          makeup_date?: string | null
          notes?: string | null
          original_attendance_id?: string | null
          original_class_id?: string | null
          original_date?: string
          status?: string
          student_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "makeup_classes_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "makeup_classes_makeup_class_id_fkey"
            columns: ["makeup_class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "makeup_classes_original_attendance_id_fkey"
            columns: ["original_attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "makeup_classes_original_class_id_fkey"
            columns: ["original_class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "makeup_classes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          amount: number
          created_at: string
          gym_id: string
          id: string
          start_date: string
          type: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          gym_id: string
          id?: string
          start_date?: string
          type?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          gym_id?: string
          id?: string
          start_date?: string
          type?: string | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string
          group_id: string | null
          gym_id: string | null
          id: string
          media_filename: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          parent_id: string | null
          read: boolean
          recipient_id: string | null
          sender_id: string
          thread_id: string | null
          thumbnail_url: string | null
        }
        Insert: {
          content: string
          created_at?: string
          group_id?: string | null
          gym_id?: string | null
          id?: string
          media_filename?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          parent_id?: string | null
          read?: boolean
          recipient_id?: string | null
          sender_id: string
          thread_id?: string | null
          thumbnail_url?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          group_id?: string | null
          gym_id?: string | null
          id?: string
          media_filename?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          parent_id?: string | null
          read?: boolean
          recipient_id?: string | null
          sender_id?: string
          thread_id?: string | null
          thumbnail_url?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount_total: number | null
          created_at: string | null
          gym_id: string | null
          id: string
          status: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string | null
        }
        Insert: {
          amount_total?: number | null
          created_at?: string | null
          gym_id?: string | null
          id?: string
          status?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Update: {
          amount_total?: number | null
          created_at?: string | null
          gym_id?: string | null
          id?: string
          status?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          batch_id: string | null
          class_id: string | null
          created_at: string
          deposit_batch_id: string | null
          deposit_date: string | null
          deposited: boolean | null
          description: string | null
          due_date: string | null
          event_id: string | null
          gym_id: string
          id: string
          is_balance_charge: boolean | null
          notes: string | null
          paid: boolean | null
          parent_id: string | null
          payment_date: string
          payment_method: string | null
          payment_notes: string | null
          recurring: boolean | null
          recurring_charge_id: string | null
          stripe_customer_id: string | null
          stripe_payment_intent_id: string | null
          student_id: string | null
        }
        Insert: {
          amount: number
          batch_id?: string | null
          class_id?: string | null
          created_at?: string
          deposit_batch_id?: string | null
          deposit_date?: string | null
          deposited?: boolean | null
          description?: string | null
          due_date?: string | null
          event_id?: string | null
          gym_id: string
          id?: string
          is_balance_charge?: boolean | null
          notes?: string | null
          paid?: boolean | null
          parent_id?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_notes?: string | null
          recurring?: boolean | null
          recurring_charge_id?: string | null
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          student_id?: string | null
        }
        Update: {
          amount?: number
          batch_id?: string | null
          class_id?: string | null
          created_at?: string
          deposit_batch_id?: string | null
          deposit_date?: string | null
          deposited?: boolean | null
          description?: string | null
          due_date?: string | null
          event_id?: string | null
          gym_id?: string
          id?: string
          is_balance_charge?: boolean | null
          notes?: string | null
          paid?: boolean | null
          parent_id?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_notes?: string | null
          recurring?: boolean | null
          recurring_charge_id?: string | null
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "charge_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll: {
        Row: {
          created_at: string
          deductions: number
          gross_amount: number
          gym_id: string | null
          hours_worked: number
          id: string
          net_amount: number
          pay_period_end: string
          pay_period_start: string
          payment_date: string | null
          staff_id: string
          status: string
        }
        Insert: {
          created_at?: string
          deductions?: number
          gross_amount?: number
          gym_id?: string | null
          hours_worked?: number
          id?: string
          net_amount?: number
          pay_period_end: string
          pay_period_start: string
          payment_date?: string | null
          staff_id: string
          status?: string
        }
        Update: {
          created_at?: string
          deductions?: number
          gross_amount?: number
          gym_id?: string | null
          hours_worked?: number
          id?: string
          net_amount?: number
          pay_period_end?: string
          pay_period_start?: string
          payment_date?: string | null
          staff_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_enrollments: {
        Row: {
          class_id: string
          created_at: string
          enrollment_token: string | null
          gym_id: string
          id: string
          parent_id: string
          session_id: string | null
          student_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          enrollment_token?: string | null
          gym_id: string
          id?: string
          parent_id: string
          session_id?: string | null
          student_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          enrollment_token?: string | null
          gym_id?: string
          id?: string
          parent_id?: string
          session_id?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_enrollments_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      policies: {
        Row: {
          accepted_by: Json | null
          created_at: string | null
          file_path: string
          gym_id: string
          id: string
          title: string
          updated_at: string | null
          uploaded_at: string | null
        }
        Insert: {
          accepted_by?: Json | null
          created_at?: string | null
          file_path: string
          gym_id: string
          id?: string
          title: string
          updated_at?: string | null
          uploaded_at?: string | null
        }
        Update: {
          accepted_by?: Json | null
          created_at?: string | null
          file_path?: string
          gym_id?: string
          id?: string
          title?: string
          updated_at?: string | null
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policies_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_branding: {
        Row: {
          background_image_url: string | null
          background_transparency: number | null
          created_at: string | null
          gym_id: string
          id: string
          logo_url: string | null
          mobile_color: string
          primary_color: string
          secondary_color: string
          splash_image_url: string | null
          splash_title: string | null
          updated_at: string | null
        }
        Insert: {
          background_image_url?: string | null
          background_transparency?: number | null
          created_at?: string | null
          gym_id: string
          id?: string
          logo_url?: string | null
          mobile_color?: string
          primary_color?: string
          secondary_color?: string
          splash_image_url?: string | null
          splash_title?: string | null
          updated_at?: string | null
        }
        Update: {
          background_image_url?: string | null
          background_transparency?: number | null
          created_at?: string | null
          gym_id?: string
          id?: string
          logo_url?: string | null
          mobile_color?: string
          primary_color?: string
          secondary_color?: string
          splash_image_url?: string | null
          splash_title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_branding_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: true
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          city: string | null
          first_name: string | null
          id: string
          last_name: string | null
          phone: string | null
          role: string | null
          state: string | null
          zip: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          city?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          phone?: string | null
          role?: string | null
          state?: string | null
          zip?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          city?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          role?: string | null
          state?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      programs: {
        Row: {
          created_at: string | null
          gym_id: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          gym_id: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          gym_id?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      progress_reports: {
        Row: {
          created_at: string | null
          id: string
          milestones: Json | null
          report_date: string
          skill_progress: Json
          student_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          milestones?: Json | null
          report_date: string
          skill_progress: Json
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          milestones?: Json | null
          report_date?: string
          skill_progress?: Json
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "progress_reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          class_id: string | null
          created_at: string
          feedback: string | null
          gym_id: string
          id: string
          instructor_id: string | null
          instructor_rating: number
          parent_id: string
          satisfaction_rating: number
          student_id: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          feedback?: string | null
          gym_id: string
          id?: string
          instructor_id?: string | null
          instructor_rating: number
          parent_id: string
          satisfaction_rating: number
          student_id: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          feedback?: string | null
          gym_id?: string
          id?: string
          instructor_id?: string | null
          instructor_rating?: number
          parent_id?: string
          satisfaction_rating?: number
          student_id?: string
        }
        Relationships: []
      }
      recurring_charges: {
        Row: {
          amount: number
          charge_name: string
          created_at: string
          created_by: string
          custom_interval_days: number | null
          description: string | null
          end_date: string | null
          frequency: string
          gym_id: string
          id: string
          is_active: boolean
          last_charged_date: string | null
          next_charge_date: string
          start_date: string
          student_ids: string[]
          updated_at: string
        }
        Insert: {
          amount: number
          charge_name: string
          created_at?: string
          created_by: string
          custom_interval_days?: number | null
          description?: string | null
          end_date?: string | null
          frequency: string
          gym_id: string
          id?: string
          is_active?: boolean
          last_charged_date?: string | null
          next_charge_date: string
          start_date: string
          student_ids?: string[]
          updated_at?: string
        }
        Update: {
          amount?: number
          charge_name?: string
          created_at?: string
          created_by?: string
          custom_interval_days?: number | null
          description?: string | null
          end_date?: string | null
          frequency?: string
          gym_id?: string
          id?: string
          is_active?: boolean
          last_charged_date?: string | null
          next_charge_date?: string
          start_date?: string
          student_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_charges_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      registrations: {
        Row: {
          event_id: string
          gym_id: string
          id: string
          registration_date: string | null
          status: string | null
          student_id: string
        }
        Insert: {
          event_id: string
          gym_id: string
          id?: string
          registration_date?: string | null
          status?: string | null
          student_id: string
        }
        Update: {
          event_id?: string
          gym_id?: string
          id?: string
          registration_date?: string | null
          status?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      report_builder_settings: {
        Row: {
          chart_color_scheme: Json | null
          created_at: string
          currency_format: string
          data_source_preferences: Json | null
          date_format: string
          default_chart_type: string | null
          default_date_range: string
          default_email_recipients: string[] | null
          default_report_type: string
          default_result_limit: number
          email_format: string | null
          gym_id: string
          id: string
          include_report_link: boolean | null
          number_decimals: number
          time_format: string
          updated_at: string
        }
        Insert: {
          chart_color_scheme?: Json | null
          created_at?: string
          currency_format?: string
          data_source_preferences?: Json | null
          date_format?: string
          default_chart_type?: string | null
          default_date_range?: string
          default_email_recipients?: string[] | null
          default_report_type?: string
          default_result_limit?: number
          email_format?: string | null
          gym_id: string
          id?: string
          include_report_link?: boolean | null
          number_decimals?: number
          time_format?: string
          updated_at?: string
        }
        Update: {
          chart_color_scheme?: Json | null
          created_at?: string
          currency_format?: string
          data_source_preferences?: Json | null
          date_format?: string
          default_chart_type?: string | null
          default_date_range?: string
          default_email_recipients?: string[] | null
          default_report_type?: string
          default_result_limit?: number
          email_format?: string | null
          gym_id?: string
          id?: string
          include_report_link?: boolean | null
          number_decimals?: number
          time_format?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_builder_settings_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: true
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      report_schedules: {
        Row: {
          created_at: string
          custom_report_id: string
          day_of_month: number | null
          day_of_week: number | null
          email_recipients: string[]
          frequency: string
          gym_id: string
          id: string
          is_active: boolean
          last_run_at: string | null
          next_run_at: string | null
          time_of_day: string
        }
        Insert: {
          created_at?: string
          custom_report_id: string
          day_of_month?: number | null
          day_of_week?: number | null
          email_recipients?: string[]
          frequency: string
          gym_id: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string | null
          time_of_day?: string
        }
        Update: {
          created_at?: string
          custom_report_id?: string
          day_of_month?: number | null
          day_of_week?: number | null
          email_recipients?: string[]
          frequency?: string
          gym_id?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string | null
          time_of_day?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_schedules_custom_report_id_fkey"
            columns: ["custom_report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_schedules_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_report_results: {
        Row: {
          created_at: string
          custom_report_id: string
          generated_at: string
          generated_by: string
          gym_id: string
          id: string
          parameters: Json | null
          result_data: Json
        }
        Insert: {
          created_at?: string
          custom_report_id: string
          generated_at?: string
          generated_by: string
          gym_id: string
          id?: string
          parameters?: Json | null
          result_data: Json
        }
        Update: {
          created_at?: string
          custom_report_id?: string
          generated_at?: string
          generated_by?: string
          gym_id?: string
          id?: string
          parameters?: Json | null
          result_data?: Json
        }
        Relationships: [
          {
            foreignKeyName: "saved_report_results_custom_report_id_fkey"
            columns: ["custom_report_id"]
            isOneToOne: false
            referencedRelation: "custom_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_report_results_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_ratings: {
        Row: {
          created_at: string
          gym_id: string | null
          id: string
          notes: string | null
          rating: number
          skill_id: string | null
          student_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          gym_id?: string | null
          id?: string
          notes?: string | null
          rating: number
          skill_id?: string | null
          student_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          gym_id?: string | null
          id?: string
          notes?: string | null
          rating?: number
          skill_id?: string | null
          student_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_ratings_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_ratings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          created_at: string
          description: string | null
          gym_id: string | null
          has_image: boolean | null
          has_video: boolean | null
          id: string
          level: string
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          gym_id?: string | null
          has_image?: boolean | null
          has_video?: boolean | null
          id?: string
          level: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          gym_id?: string | null
          has_image?: boolean | null
          has_video?: boolean | null
          id?: string
          level?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "skills_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          created_at: string
          email: string
          first_name: string
          gym_id: string | null
          hourly_rate: number
          id: string
          last_name: string
          phone: string | null
          role: string
          weekly_hours: number
        }
        Insert: {
          created_at?: string
          email: string
          first_name: string
          gym_id?: string | null
          hourly_rate?: number
          id?: string
          last_name: string
          phone?: string | null
          role: string
          weekly_hours?: number
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          gym_id?: string | null
          hourly_rate?: number
          id?: string
          last_name?: string
          phone?: string | null
          role?: string
          weekly_hours?: number
        }
        Relationships: []
      }
      staff_reviews: {
        Row: {
          created_at: string | null
          feedback: string | null
          gym_id: string | null
          id: string
          parent_id: string | null
          rating: number
          review_text: string | null
          satisfaction_rating: number | null
          staff_id: string | null
          submitted_at: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          feedback?: string | null
          gym_id?: string | null
          id?: string
          parent_id?: string | null
          rating: number
          review_text?: string | null
          satisfaction_rating?: number | null
          staff_id?: string | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          feedback?: string | null
          gym_id?: string | null
          id?: string
          parent_id?: string | null
          rating?: number
          review_text?: string | null
          satisfaction_rating?: number | null
          staff_id?: string | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_reviews_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_reviews_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_schedules: {
        Row: {
          class_id: string | null
          created_at: string
          date: string
          day_of_week: number
          end_time: string
          gym_id: string
          id: string
          staff_id: string
          start_date: string
          start_time: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          date: string
          day_of_week?: number
          end_time?: string
          gym_id: string
          id?: string
          staff_id: string
          start_date?: string
          start_time?: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          date?: string
          day_of_week?: number
          end_time?: string
          gym_id?: string
          id?: string
          staff_id?: string
          start_date?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_schedules_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_schedules_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_customers: {
        Row: {
          created_at: string | null
          gym_id: string
          id: string
          stripe_customer_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          gym_id: string
          id?: string
          stripe_customer_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          gym_id?: string
          id?: string
          stripe_customer_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stripe_customers_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      student_class_registrations: {
        Row: {
          amount_paid: number
          class_id: string
          created_at: string
          gym_id: string
          id: string
          paid_at: string
          session_id: string | null
          student_id: string
        }
        Insert: {
          amount_paid: number
          class_id: string
          created_at?: string
          gym_id: string
          id?: string
          paid_at?: string
          session_id?: string | null
          student_id: string
        }
        Update: {
          amount_paid?: number
          class_id?: string
          created_at?: string
          gym_id?: string
          id?: string
          paid_at?: string
          session_id?: string | null
          student_id?: string
        }
        Relationships: []
      }
      student_skills: {
        Row: {
          created_at: string | null
          gym_id: string
          id: string
          level: number
          notes: string | null
          skill_id: string | null
          student_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          gym_id: string
          id?: string
          level: number
          notes?: string | null
          skill_id?: string | null
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          gym_id?: string
          id?: string
          level?: number
          notes?: string | null
          skill_id?: string | null
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_skills_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          avatar_url: string | null
          city: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          first_name: string
          gender: string | null
          gym_id: string
          id: string
          last_name: string
          medical_info: string | null
          notes: string | null
          parent_id: string | null
          parent_name: string | null
          phone: string | null
          relationship: string | null
          skill_level: string | null
          state: string | null
          zip: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          city?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name: string
          gender?: string | null
          gym_id: string
          id?: string
          last_name: string
          medical_info?: string | null
          notes?: string | null
          parent_id?: string | null
          parent_name?: string | null
          phone?: string | null
          relationship?: string | null
          skill_level?: string | null
          state?: string | null
          zip?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          city?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name?: string
          gender?: string | null
          gym_id?: string
          id?: string
          last_name?: string
          medical_info?: string | null
          notes?: string | null
          parent_id?: string | null
          parent_name?: string | null
          phone?: string | null
          relationship?: string | null
          skill_level?: string | null
          state?: string | null
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          gym_id: string
          id: string
          plan: string
          status: string
          stripe_subscription_id: string | null
          trial_end: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          gym_id: string
          id?: string
          plan: string
          status: string
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          gym_id?: string
          id?: string
          plan?: string
          status?: string
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      substitute_requests: {
        Row: {
          class_id: string
          created_at: string | null
          gym_id: string
          id: string
          notes: string | null
          requested_substitute_id: string | null
          staff_id: string
          status: string
        }
        Insert: {
          class_id: string
          created_at?: string | null
          gym_id: string
          id?: string
          notes?: string | null
          requested_substitute_id?: string | null
          staff_id: string
          status?: string
        }
        Update: {
          class_id?: string
          created_at?: string | null
          gym_id?: string
          id?: string
          notes?: string | null
          requested_substitute_id?: string | null
          staff_id?: string
          status?: string
        }
        Relationships: []
      }
      time_clock_entries: {
        Row: {
          clock_in: string
          clock_out: string | null
          created_at: string | null
          date: string
          gym_id: string
          id: string
          location_in: Json | null
          location_out: Json | null
          notes: string | null
          staff_id: string
          status: string
        }
        Insert: {
          clock_in: string
          clock_out?: string | null
          created_at?: string | null
          date: string
          gym_id: string
          id?: string
          location_in?: Json | null
          location_out?: Json | null
          notes?: string | null
          staff_id: string
          status: string
        }
        Update: {
          clock_in?: string
          clock_out?: string | null
          created_at?: string | null
          date?: string
          gym_id?: string
          id?: string
          location_in?: Json | null
          location_out?: Json | null
          notes?: string | null
          staff_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_clock_entries_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string | null
          date: string | null
          description: string | null
          gym_id: string | null
          id: string
          student_id: string | null
          type: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          date?: string | null
          description?: string | null
          gym_id?: string | null
          id?: string
          student_id?: string | null
          type?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          date?: string | null
          description?: string | null
          gym_id?: string | null
          id?: string
          student_id?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          first_name: string
          gym_id: string | null
          hourly_rate: number | null
          id: string
          is_new_user: boolean | null
          last_name: string
          notification_preferences: Json | null
          phone_number: string | null
          role: Database["public"]["Enums"]["user_role"]
          weekly_hours: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          first_name: string
          gym_id?: string | null
          hourly_rate?: number | null
          id: string
          is_new_user?: boolean | null
          last_name: string
          notification_preferences?: Json | null
          phone_number?: string | null
          role: Database["public"]["Enums"]["user_role"]
          weekly_hours?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          first_name?: string
          gym_id?: string | null
          hourly_rate?: number | null
          id?: string
          is_new_user?: boolean | null
          last_name?: string
          notification_preferences?: Json | null
          phone_number?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          weekly_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "users_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_next_charge_date: {
        Args: {
          p_custom_interval_days: number
          p_date: string
          p_frequency: string
        }
        Returns: string
      }
      day_name_to_number: { Args: { day_name: string }; Returns: number }
      delete_event_registration: {
        Args: { registration_id: string }
        Returns: undefined
      }
      generate_event_instances: {
        Args: { end_date_param: string; start_date_param: string }
        Returns: number
      }
      generate_slug: { Args: { input_text: string }; Returns: string }
      generate_unique_code: { Args: never; Returns: string }
      get_current_gym_id: { Args: never; Returns: string }
      get_current_user_gym_id: { Args: never; Returns: string }
      get_current_user_gym_id_safe: { Args: never; Returns: string }
      get_current_user_id: { Args: never; Returns: string }
      get_current_user_role: { Args: never; Returns: string }
      get_current_user_role_safe: { Args: never; Returns: string }
      get_gym_by_parent_code: {
        Args: { parent_code_param: string }
        Returns: {
          code: string
          id: string
          name: string
        }[]
      }
      get_gym_by_signup_code: {
        Args: { code_param: string }
        Returns: {
          id: string
          name: string
          parent_signup_code: string
          signup_code: string
        }[]
      }
      get_gym_members: {
        Args: { gym_id_param: string }
        Returns: {
          created_at: string
          email: string
          first_name: string
          gym_id: string
          hourly_rate: number
          id: string
          last_name: string
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      get_public_gym_list: {
        Args: never
        Returns: {
          id: string
          name: string
        }[]
      }
      get_student_parent_balance: {
        Args: { student_uuid: string }
        Returns: number
      }
      get_user_credit_balance: { Args: { user_uuid: string }; Returns: number }
      get_user_gym_id: { Args: never; Returns: string }
      get_user_role: { Args: { user_id: string }; Returns: string }
      get_user_role_safe: { Args: { user_id: string }; Returns: string }
      is_group_admin: { Args: { group_id_param: string }; Returns: boolean }
      is_group_member: { Args: { group_id_param: string }; Returns: boolean }
      is_user_admin: { Args: { user_id: string }; Returns: boolean }
      is_user_staff_or_admin: { Args: { user_id: string }; Returns: boolean }
      migrate_event_registrations_to_instances: { Args: never; Returns: number }
      process_all_due_recurring_charges: {
        Args: never
        Returns: {
          batch_id: string
          charge_name: string
          error_message: string
          recurring_charge_id: string
          success: boolean
        }[]
      }
      process_mass_charge: {
        Args: {
          p_amount: number
          p_created_by: string
          p_description: string
          p_due_date?: string
          p_gym_id: string
          p_student_ids: string[]
        }
        Returns: string
      }
      process_recurring_charge: {
        Args: { p_recurring_charge_id: string }
        Returns: string
      }
      test_staff_access: {
        Args: { test_gym_id: string; test_role: string }
        Returns: {
          access_allowed: boolean
          first_name: string
          gym_id: string
          last_name: string
          role: string
          user_id: string
        }[]
      }
      user_id_is_group_member: {
        Args: { group_uuid: string; user_uuid: string }
        Returns: boolean
      }
      user_is_admin: { Args: { user_id: string }; Returns: boolean }
      users_in_same_gym: {
        Args: { user1_id: string; user2_id: string }
        Returns: boolean
      }
    }
    Enums: {
      user_role: "admin" | "staff" | "parent"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      user_role: ["admin", "staff", "parent"],
    },
  },
} as const
