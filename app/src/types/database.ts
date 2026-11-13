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
    PostgrestVersion: "14.17"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admin_divisions: {
        Row: {
          code: string
          country_code: string
          id: string
          level: number
          name: string
          parent_id: string | null
        }
        Insert: {
          code: string
          country_code: string
          id?: string
          level: number
          name: string
          parent_id?: string | null
        }
        Update: {
          code?: string
          country_code?: string
          id?: string
          level?: number
          name?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_divisions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "admin_divisions"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_events: {
        Row: {
          actor_id: string | null
          contract_id: string
          created_at: string
          description: string | null
          event_code: string | null
          event_data: Json | null
          event_type: Database["public"]["Enums"]["contract_event_type"]
          id: string
          occurred_on: string
          related_id: string | null
          title: string | null
        }
        Insert: {
          actor_id?: string | null
          contract_id: string
          created_at?: string
          description?: string | null
          event_code?: string | null
          event_data?: Json | null
          event_type: Database["public"]["Enums"]["contract_event_type"]
          id?: string
          occurred_on?: string
          related_id?: string | null
          title?: string | null
        }
        Update: {
          actor_id?: string | null
          contract_id?: string
          created_at?: string
          description?: string | null
          event_code?: string | null
          event_data?: Json | null
          event_type?: Database["public"]["Enums"]["contract_event_type"]
          id?: string
          occurred_on?: string
          related_id?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_events_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_requests: {
        Row: {
          contract_id: string | null
          created_at: string
          end_date: string | null
          id: string
          monthly_amount: number
          payment_day: number
          property_id: string
          requested_by: string
          responded_at: string | null
          start_date: string
          status: Database["public"]["Enums"]["contract_request_status"]
          tenant_id: string
        }
        Insert: {
          contract_id?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          monthly_amount: number
          payment_day: number
          property_id: string
          requested_by?: string
          responded_at?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["contract_request_status"]
          tenant_id: string
        }
        Update: {
          contract_id?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          monthly_amount?: number
          payment_day?: number
          property_id?: string
          requested_by?: string
          responded_at?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["contract_request_status"]
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_requests_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          created_at: string
          end_date: string | null
          ended_at: string | null
          id: string
          monthly_amount: number
          payment_day: number
          property_id: string
          review_deadline: string | null
          start_date: string
          status: Database["public"]["Enums"]["contract_status"]
          tenant_id: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          ended_at?: string | null
          id?: string
          monthly_amount: number
          payment_day: number
          property_id: string
          review_deadline?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["contract_status"]
          tenant_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          ended_at?: string | null
          id?: string
          monthly_amount?: number
          payment_day?: number
          property_id?: string
          review_deadline?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["contract_status"]
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address_line: string | null
          admin_area_1: string | null
          admin_area_2: string | null
          admin_area_3: string | null
          admin_division_id: string | null
          country: string
          created_at: string
          formatted_address: string | null
          google_place_id: string | null
          id: string
          latitude: number | null
          locality: string | null
          longitude: number | null
        }
        Insert: {
          address_line?: string | null
          admin_area_1?: string | null
          admin_area_2?: string | null
          admin_area_3?: string | null
          admin_division_id?: string | null
          country: string
          created_at?: string
          formatted_address?: string | null
          google_place_id?: string | null
          id?: string
          latitude?: number | null
          locality?: string | null
          longitude?: number | null
        }
        Update: {
          address_line?: string | null
          admin_area_1?: string | null
          admin_area_2?: string | null
          admin_area_3?: string | null
          admin_division_id?: string | null
          country?: string
          created_at?: string
          formatted_address?: string | null
          google_place_id?: string | null
          id?: string
          latitude?: number | null
          locality?: string | null
          longitude?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "locations_admin_division_id_fkey"
            columns: ["admin_division_id"]
            isOneToOne: false
            referencedRelation: "admin_divisions"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          code: string | null
          created_at: string
          data: Json | null
          id: string
          is_read: boolean
          related_id: string | null
          related_type: string | null
          title: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          body?: string | null
          code?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          related_id?: string | null
          related_type?: string | null
          title?: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string | null
          code?: string | null
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          related_id?: string | null
          related_type?: string | null
          title?: string | null
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          billing_month: string
          contract_id: string
          due_date: string
          id: string
          paid_at: string | null
          reference: string | null
          reported_at: string | null
          status: Database["public"]["Enums"]["payment_record_status"]
        }
        Insert: {
          amount: number
          billing_month: string
          contract_id: string
          due_date: string
          id?: string
          paid_at?: string | null
          reference?: string | null
          reported_at?: string | null
          status?: Database["public"]["Enums"]["payment_record_status"]
        }
        Update: {
          amount?: number
          billing_month?: string
          contract_id?: string
          due_date?: string
          id?: string
          paid_at?: string | null
          reference?: string | null
          reported_at?: string | null
          status?: Database["public"]["Enums"]["payment_record_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          billing_days_interval: number
          created_at: string
          description: string | null
          extra_unit_price: number
          id: string
          included_units: number
          is_active: boolean
          name: string
          price: number
        }
        Insert: {
          billing_days_interval: number
          created_at?: string
          description?: string | null
          extra_unit_price?: number
          id?: string
          included_units?: number
          is_active?: boolean
          name: string
          price: number
        }
        Update: {
          billing_days_interval?: number
          created_at?: string
          description?: string | null
          extra_unit_price?: number
          id?: string
          included_units?: number
          is_active?: boolean
          name?: string
          price?: number
        }
        Relationships: []
      }
      properties: {
        Row: {
          capacity: number
          created_at: string
          description: string | null
          featured_until: string | null
          id: string
          is_featured: boolean
          is_managed: boolean
          location_id: string
          monthly_price: number
          owner_id: string
          published_at: string | null
          status: Database["public"]["Enums"]["property_status"]
          title: string
          type: Database["public"]["Enums"]["property_type"]
        }
        Insert: {
          capacity: number
          created_at?: string
          description?: string | null
          featured_until?: string | null
          id?: string
          is_featured?: boolean
          is_managed?: boolean
          location_id: string
          monthly_price: number
          owner_id: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["property_status"]
          title: string
          type: Database["public"]["Enums"]["property_type"]
        }
        Update: {
          capacity?: number
          created_at?: string
          description?: string | null
          featured_until?: string | null
          id?: string
          is_featured?: boolean
          is_managed?: boolean
          location_id?: string
          monthly_price?: number
          owner_id?: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["property_status"]
          title?: string
          type?: Database["public"]["Enums"]["property_type"]
        }
        Relationships: [
          {
            foreignKeyName: "properties_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      property_manager_roles: {
        Row: {
          description: string | null
          id: string
          name: string
          permissions: string[]
        }
        Insert: {
          description?: string | null
          id: string
          name: string
          permissions?: string[]
        }
        Update: {
          description?: string | null
          id?: string
          name?: string
          permissions?: string[]
        }
        Relationships: []
      }
      property_managers: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          manager_id: string
          property_id: string
          responded_at: string | null
          role_id: string
          status: Database["public"]["Enums"]["manager_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          manager_id: string
          property_id: string
          responded_at?: string | null
          role_id: string
          status?: Database["public"]["Enums"]["manager_status"]
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          manager_id?: string
          property_id?: string
          responded_at?: string | null
          role_id?: string
          status?: Database["public"]["Enums"]["manager_status"]
        }
        Relationships: [
          {
            foreignKeyName: "property_managers_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_managers_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_managers_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "property_manager_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      property_photos: {
        Row: {
          id: string
          property_id: string
          sort_order: number
          url: string
        }
        Insert: {
          id?: string
          property_id: string
          sort_order?: number
          url: string
        }
        Update: {
          id?: string
          property_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_photos_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_id: string
          comment: string | null
          contract_id: string
          created_at: string
          id: string
          rating: number
          recipient_id: string
        }
        Insert: {
          author_id: string
          comment?: string | null
          contract_id: string
          created_at?: string
          id?: string
          rating: number
          recipient_id: string
        }
        Update: {
          author_id?: string
          comment?: string | null
          contract_id?: string
          created_at?: string
          id?: string
          rating?: number
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          end_date: string
          extra_units: number
          id: string
          owner_id: string
          plan_id: string
          start_date: string
          status: Database["public"]["Enums"]["subscription_status"]
        }
        Insert: {
          created_at?: string
          end_date: string
          extra_units?: number
          id?: string
          owner_id: string
          plan_id: string
          start_date?: string
          status?: Database["public"]["Enums"]["subscription_status"]
        }
        Update: {
          created_at?: string
          end_date?: string
          extra_units?: number
          id?: string
          owner_id?: string
          plan_id?: string
          start_date?: string
          status?: Database["public"]["Enums"]["subscription_status"]
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_attachments: {
        Row: {
          created_at: string
          id: string
          sort_order: number
          storage_path: string
          ticket_id: string
          update_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          sort_order?: number
          storage_path: string
          ticket_id: string
          update_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          sort_order?: number
          storage_path?: string
          ticket_id?: string
          update_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_attachments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_attachments_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "ticket_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_updates: {
        Row: {
          author_id: string
          body: string | null
          created_at: string
          id: string
          new_status: Database["public"]["Enums"]["ticket_status"] | null
          scheduled_for: string | null
          ticket_id: string
        }
        Insert: {
          author_id?: string
          body?: string | null
          created_at?: string
          id?: string
          new_status?: Database["public"]["Enums"]["ticket_status"] | null
          scheduled_for?: string | null
          ticket_id: string
        }
        Update: {
          author_id?: string
          body?: string | null
          created_at?: string
          id?: string
          new_status?: Database["public"]["Enums"]["ticket_status"] | null
          scheduled_for?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_updates_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_updates_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          assignee_id: string | null
          category: Database["public"]["Enums"]["ticket_category"]
          contract_id: string
          created_at: string
          description: string | null
          id: string
          number: number
          priority: Database["public"]["Enums"]["ticket_priority"]
          reporter_id: string | null
          resolved_at: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["ticket_status"]
          title: string
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          category: Database["public"]["Enums"]["ticket_category"]
          contract_id: string
          created_at?: string
          description?: string | null
          id?: string
          number?: number
          priority?: Database["public"]["Enums"]["ticket_priority"]
          reporter_id?: string | null
          resolved_at?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          category?: Database["public"]["Enums"]["ticket_category"]
          contract_id?: string
          created_at?: string
          description?: string | null
          id?: string
          number?: number
          priority?: Database["public"]["Enums"]["ticket_priority"]
          reporter_id?: string | null
          resolved_at?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          extra_units: number
          gateway_reference: string | null
          id: string
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          plan_id: string | null
          property_id: string | null
          subscription_id: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          extra_units?: number
          gateway_reference?: string | null
          id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          plan_id?: string | null
          property_id?: string | null
          subscription_id?: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          extra_units?: number
          gateway_reference?: string | null
          id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          plan_id?: string | null
          property_id?: string | null
          subscription_id?: string | null
          type?: Database["public"]["Enums"]["transaction_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_saved_properties: {
        Row: {
          created_at: string
          id: string
          property_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_saved_properties_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_saved_properties_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          id: string
          last_name: string
          name: string
          phone: string | null
          profile_photo: string | null
          role: Database["public"]["Enums"]["user_role"]
          role_selected: boolean
        }
        Insert: {
          created_at?: string
          id: string
          last_name: string
          name: string
          phone?: string | null
          profile_photo?: string | null
          role: Database["public"]["Enums"]["user_role"]
          role_selected?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          last_name?: string
          name?: string
          phone?: string | null
          profile_photo?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          role_selected?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      are_reviews_revealed: {
        Args: { p_contract_id: string }
        Returns: boolean
      }
      can_view_contract: { Args: { p_contract_id: string }; Returns: boolean }
      can_view_property: { Args: { p_property_id: string }; Returns: boolean }
      can_view_ticket: { Args: { p_ticket_id: string }; Returns: boolean }
      can_view_user: { Args: { p_user_id: string }; Returns: boolean }
      cancel_contract_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      complete_checkout: {
        Args: {
          p_gateway_reference?: string
          p_paid: boolean
          p_transaction_id: string
        }
        Returns: undefined
      }
      contract_property_members: {
        Args: { p_contract_id: string; p_permission: string }
        Returns: string[]
      }
      contract_review_counterpart: {
        Args: { p_contract_id: string }
        Returns: string
      }
      create_checkout: {
        Args: {
          p_extra_units: number
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_plan_id: string
        }
        Returns: {
          amount: number
          transaction_id: string
        }[]
      }
      ensure_contract_payments: {
        Args: { p_contract_id: string }
        Returns: undefined
      }
      find_user_by_email: {
        Args: {
          p_email: string
          p_role: Database["public"]["Enums"]["user_role"]
        }
        Returns: {
          id: string
          last_name: string
          name: string
          profile_photo: string
        }[]
      }
      generate_contract_payments: {
        Args: { p_contract_id: string; p_from: string }
        Returns: undefined
      }
      get_user_emails: {
        Args: { p_user_ids: string[] }
        Returns: {
          email: string
          id: string
        }[]
      }
      has_contract_permission: {
        Args: { p_contract_id: string; p_permission: string }
        Returns: boolean
      }
      has_contract_property_permission: {
        Args: { p_contract_id: string; p_permission: string }
        Returns: boolean
      }
      has_counterpart_reviewed: {
        Args: { p_contract_id: string }
        Returns: boolean
      }
      has_property_permission: {
        Args: { p_permission: string; p_property_id: string }
        Returns: boolean
      }
      has_ticket_permission: { Args: { p_ticket_id: string }; Returns: boolean }
      is_contract_active: { Args: { p_contract_id: string }; Returns: boolean }
      is_contract_open: { Args: { p_contract_id: string }; Returns: boolean }
      is_property_active: { Args: { p_property_id: string }; Returns: boolean }
      is_property_member: { Args: { p_property_id: string }; Returns: boolean }
      is_ticket_active: { Args: { p_ticket_id: string }; Returns: boolean }
      is_ticket_open: { Args: { p_ticket_id: string }; Returns: boolean }
      notify: {
        Args: {
          p_code: string
          p_data: Json
          p_related_id: string
          p_related_type: string
          p_type: Database["public"]["Enums"]["notification_type"]
          p_user_id: string
        }
        Returns: undefined
      }
      owner_active_units: { Args: { p_owner_id: string }; Returns: number }
      report_payment: {
        Args: { p_paid_at: string; p_payment_id: string; p_reference?: string }
        Returns: undefined
      }
      respond_contract_request: {
        Args: { p_accept: boolean; p_request_id: string }
        Returns: string
      }
      search_properties: {
        Args: {
          p_division_id?: string
          p_east?: number
          p_limit?: number
          p_max_price?: number
          p_min_capacity?: number
          p_min_price?: number
          p_north?: number
          p_offset?: number
          p_south?: number
          p_types?: Database["public"]["Enums"]["property_type"][]
          p_west?: number
        }
        Returns: {
          canton: string
          capacity: number
          id: string
          is_featured: boolean
          latitude: number
          locality: string
          longitude: number
          monthly_price: number
          photo_url: string
          title: string
          total_count: number
          type: Database["public"]["Enums"]["property_type"]
        }[]
      }
      set_initial_role: {
        Args: {
          p_last_name: string
          p_name: string
          p_phone: string
          p_role: Database["public"]["Enums"]["user_role"]
        }
        Returns: undefined
      }
      ticket_assignees: {
        Args: { p_contract_id: string }
        Returns: {
          id: string
          last_name: string
          name: string
        }[]
      }
      user_full_name: { Args: { p_user_id: string }; Returns: string }
      user_role_of: {
        Args: { p_user_id: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
    }
    Enums: {
      contract_event_type: "pago" | "ticket" | "evento" | "contrato"
      contract_request_status:
        | "pendiente"
        | "aceptada"
        | "rechazada"
        | "cancelada"
      contract_status: "activo" | "finalizado" | "cancelado"
      manager_status: "pendiente" | "activo" | "rechazado" | "revocado"
      notification_type:
        | "pago"
        | "ticket"
        | "contrato"
        | "reseña"
        | "sistema"
        | "gestor"
      payment_method: "tarjeta" | "sinpe_movil"
      payment_record_status:
        | "pendiente"
        | "pagado"
        | "atrasado"
        | "por_confirmar"
      payment_status: "pendiente" | "completado" | "fallido"
      property_status: "inactiva" | "publicada" | "ocupada" | "pausada"
      property_type: "cuarto" | "apartamento" | "casa"
      subscription_status: "activa" | "vencida" | "cancelada"
      ticket_category: "mantenimiento" | "pago" | "convivencia" | "otro"
      ticket_priority: "baja" | "media" | "alta"
      ticket_status: "abierto" | "en_progreso" | "resuelto"
      transaction_type: "suscripcion" | "destacado"
      user_role: "propietario" | "inquilino" | "gestor"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      contract_event_type: ["pago", "ticket", "evento", "contrato"],
      contract_request_status: [
        "pendiente",
        "aceptada",
        "rechazada",
        "cancelada",
      ],
      contract_status: ["activo", "finalizado", "cancelado"],
      manager_status: ["pendiente", "activo", "rechazado", "revocado"],
      notification_type: [
        "pago",
        "ticket",
        "contrato",
        "reseña",
        "sistema",
        "gestor",
      ],
      payment_method: ["tarjeta", "sinpe_movil"],
      payment_record_status: [
        "pendiente",
        "pagado",
        "atrasado",
        "por_confirmar",
      ],
      payment_status: ["pendiente", "completado", "fallido"],
      property_status: ["inactiva", "publicada", "ocupada", "pausada"],
      property_type: ["cuarto", "apartamento", "casa"],
      subscription_status: ["activa", "vencida", "cancelada"],
      ticket_category: ["mantenimiento", "pago", "convivencia", "otro"],
      ticket_priority: ["baja", "media", "alta"],
      ticket_status: ["abierto", "en_progreso", "resuelto"],
      transaction_type: ["suscripcion", "destacado"],
      user_role: ["propietario", "inquilino", "gestor"],
    },
  },
} as const
