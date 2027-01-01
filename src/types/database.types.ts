export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      activity_categories: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          name_en: string;
          name_zh: string;
          parent_id: string | null;
          slug: string;
          sort_order: number;
          status: Database["public"]["Enums"]["taxonomy_status"];
          successor_id: string | null;
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          name_en: string;
          name_zh: string;
          parent_id?: string | null;
          slug: string;
          sort_order?: number;
          status?: Database["public"]["Enums"]["taxonomy_status"];
          successor_id?: string | null;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          name_en?: string;
          name_zh?: string;
          parent_id?: string | null;
          slug?: string;
          sort_order?: number;
          status?: Database["public"]["Enums"]["taxonomy_status"];
          successor_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "activity_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_categories_successor_id_fkey";
            columns: ["successor_id"];
            isOneToOne: false;
            referencedRelation: "activity_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_audit_events: {
        Row: {
          action: string;
          actor_profile_id: string | null;
          correlation_id: string;
          created_at: string;
          id: string;
          outcome: string;
          summary: Json;
          target_id: string | null;
          target_type: string;
        };
        Insert: {
          action: string;
          actor_profile_id?: string | null;
          correlation_id?: string;
          created_at?: string;
          id?: string;
          outcome?: string;
          summary?: Json;
          target_id?: string | null;
          target_type: string;
        };
        Update: {
          action?: string;
          actor_profile_id?: string | null;
          correlation_id?: string;
          created_at?: string;
          id?: string;
          outcome?: string;
          summary?: Json;
          target_id?: string | null;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_audit_events_actor_profile_id_fkey";
            columns: ["actor_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      admission_alerts: {
        Row: {
          created_at: string;
          key: string;
        };
        Insert: {
          created_at?: string;
          key: string;
        };
        Update: {
          created_at?: string;
          key?: string;
        };
        Relationships: [];
      };
      admission_events: {
        Row: {
          actor: string | null;
          closed: boolean;
          created_at: string;
          due: string | null;
          family_id: string;
          id: string;
          note: string;
          provider_id: string;
          slot: string | null;
        };
        Insert: {
          actor?: string | null;
          closed?: boolean;
          created_at?: string;
          due?: string | null;
          family_id: string;
          id?: string;
          note: string;
          provider_id: string;
          slot?: string | null;
        };
        Update: {
          actor?: string | null;
          closed?: boolean;
          created_at?: string;
          due?: string | null;
          family_id?: string;
          id?: string;
          note?: string;
          provider_id?: string;
          slot?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "admission_events_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "admission_events_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "admission_events_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "admission_events_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_closures: {
        Row: {
          created_at: string | null;
          operator: string | null;
          original: string;
          reason: string;
          replacement: string | null;
        };
        Insert: {
          created_at?: string | null;
          operator?: string | null;
          original: string;
          reason: string;
          replacement?: string | null;
        };
        Update: {
          created_at?: string | null;
          operator?: string | null;
          original?: string;
          reason?: string;
          replacement?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "campus_closures_operator_fkey";
            columns: ["operator"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_closures_original_fkey";
            columns: ["original"];
            isOneToOne: true;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_closures_replacement_fkey";
            columns: ["replacement"];
            isOneToOne: true;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_entries: {
        Row: {
          actor: string | null;
          cancel_policy: Json | null;
          charge_absent: boolean;
          mark: string;
          revision: string;
          slot: string;
          student: string;
        };
        Insert: {
          actor?: string | null;
          cancel_policy?: Json | null;
          charge_absent: boolean;
          mark?: string;
          revision?: string;
          slot: string;
          student: string;
        };
        Update: {
          actor?: string | null;
          cancel_policy?: Json | null;
          charge_absent?: boolean;
          mark?: string;
          revision?: string;
          slot?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_entries_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_entries_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_entries_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_leads: {
        Row: {
          granted_at: string | null;
          granted_by: string | null;
          invitation_id: string;
        };
        Insert: {
          granted_at?: string | null;
          granted_by?: string | null;
          invitation_id: string;
        };
        Update: {
          granted_at?: string | null;
          granted_by?: string | null;
          invitation_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_leads_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_leads_invitation_id_fkey";
            columns: ["invitation_id"];
            isOneToOne: true;
            referencedRelation: "provider_invitations";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_log: {
        Row: {
          action: string;
          actor: string | null;
          campus: string;
          class_id: string;
          correction_note: string | null;
          created_at: string;
          delta: number;
          id: string;
          slot: string | null;
          student: string | null;
        };
        Insert: {
          action: string;
          actor?: string | null;
          campus: string;
          class_id: string;
          correction_note?: string | null;
          created_at?: string;
          delta: number;
          id?: string;
          slot?: string | null;
          student?: string | null;
        };
        Update: {
          action?: string;
          actor?: string | null;
          campus?: string;
          class_id?: string;
          correction_note?: string | null;
          created_at?: string;
          delta?: number;
          id?: string;
          slot?: string | null;
          student?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "campus_log_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_log_campus_fkey";
            columns: ["campus"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_log_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_log_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_log_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_nudges: {
        Row: {
          day: string;
          recipient: string;
          ref: string;
        };
        Insert: {
          day?: string;
          recipient: string;
          ref: string;
        };
        Update: {
          day?: string;
          recipient?: string;
          ref?: string;
        };
        Relationships: [];
      };
      campus_options: {
        Row: {
          charge_absent: boolean;
          grace: number;
          slot: string;
          student: string;
        };
        Insert: {
          charge_absent: boolean;
          grace?: number;
          slot: string;
          student: string;
        };
        Update: {
          charge_absent?: boolean;
          grace?: number;
          slot?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_options_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_options_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_people: {
        Row: {
          child: string | null;
          code: string;
          code_digest: string | null;
          email_digest: string | null;
          expires: string | null;
          id: string;
          org: string;
          recipient: string | null;
          version: string;
        };
        Insert: {
          child?: string | null;
          code: string;
          code_digest?: string | null;
          email_digest?: string | null;
          expires?: string | null;
          id: string;
          org: string;
          recipient?: string | null;
          version?: string;
        };
        Update: {
          child?: string | null;
          code?: string;
          code_digest?: string | null;
          email_digest?: string | null;
          expires?: string | null;
          id?: string;
          org?: string;
          recipient?: string | null;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_people_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_people_org_fkey";
            columns: ["org"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_people_recipient_fkey";
            columns: ["recipient"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_queue: {
        Row: {
          child: string | null;
          deadline: string | null;
          queued_at: string;
          requested_by: string | null;
          slot: string;
          starts: string;
          student: string;
        };
        Insert: {
          child?: string | null;
          deadline?: string | null;
          queued_at?: string;
          requested_by?: string | null;
          slot: string;
          starts: string;
          student: string;
        };
        Update: {
          child?: string | null;
          deadline?: string | null;
          queued_at?: string;
          requested_by?: string | null;
          slot?: string;
          starts?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_queue_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_queue_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_queue_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_queue_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_releases: {
        Row: {
          actor: string | null;
          online_id: string | null;
          original: Json;
          reason: string;
          released_at: string;
          revision: string;
          slot: string;
          student: string;
        };
        Insert: {
          actor?: string | null;
          online_id?: string | null;
          original: Json;
          reason: string;
          released_at?: string;
          revision: string;
          slot: string;
          student: string;
        };
        Update: {
          actor?: string | null;
          online_id?: string | null;
          original?: Json;
          reason?: string;
          released_at?: string;
          revision?: string;
          slot?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_releases_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_releases_online_id_fkey";
            columns: ["online_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_releases_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_releases_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      campus_students: {
        Row: {
          campus: string;
          class_id: string;
          code: string;
          credits: number;
          id: string;
          label: string;
          org: string;
          person: string;
          revision: string;
        };
        Insert: {
          campus: string;
          class_id: string;
          code: string;
          credits: number;
          id?: string;
          label: string;
          org: string;
          person: string;
          revision?: string;
        };
        Update: {
          campus?: string;
          class_id?: string;
          code?: string;
          credits?: number;
          id?: string;
          label?: string;
          org?: string;
          person?: string;
          revision?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campus_students_class_id_campus_fkey";
            columns: ["class_id", "campus"];
            isOneToOne: false;
            referencedRelation: "session_locations";
            referencedColumns: ["session_id", "location_id"];
          },
          {
            foreignKeyName: "campus_students_org_fkey";
            columns: ["org"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campus_students_person_fkey";
            columns: ["person"];
            isOneToOne: false;
            referencedRelation: "campus_people";
            referencedColumns: ["id"];
          },
        ];
      };
      child_delegates: {
        Row: {
          accepted: string | null;
          child: string;
          expires: string;
          id: string;
          member: string;
        };
        Insert: {
          accepted?: string | null;
          child: string;
          expires?: string;
          id?: string;
          member: string;
        };
        Update: {
          accepted?: string | null;
          child?: string;
          expires?: string;
          id?: string;
          member?: string;
        };
        Relationships: [
          {
            foreignKeyName: "child_delegates_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "child_delegates_member_fkey";
            columns: ["member"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_leads: {
        Row: {
          campus_id: string;
          invitation_id: string;
          session_id: string;
        };
        Insert: {
          campus_id: string;
          invitation_id: string;
          session_id: string;
        };
        Update: {
          campus_id?: string;
          invitation_id?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "class_leads_invitation_id_fkey";
            columns: ["invitation_id"];
            isOneToOne: false;
            referencedRelation: "provider_invitations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_leads_session_id_campus_id_fkey";
            columns: ["session_id", "campus_id"];
            isOneToOne: true;
            referencedRelation: "session_locations";
            referencedColumns: ["session_id", "location_id"];
          },
        ];
      };
      closure_receipts: {
        Row: {
          acknowledged: string | null;
          child: string;
          lesson: string;
          note: string;
          student: string;
        };
        Insert: {
          acknowledged?: string | null;
          child: string;
          lesson: string;
          note: string;
          student: string;
        };
        Update: {
          acknowledged?: string | null;
          child?: string;
          lesson?: string;
          note?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "closure_receipts_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "closure_receipts_lesson_fkey";
            columns: ["lesson"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "closure_receipts_note_fkey";
            columns: ["note"];
            isOneToOne: true;
            referencedRelation: "notifications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "closure_receipts_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      commission_rules: {
        Row: {
          fee_bps: number | null;
          id: string;
          provider_id: string | null;
          revision: number;
          trial_months: number | null;
          trial_start: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          fee_bps?: number | null;
          id?: string;
          provider_id?: string | null;
          revision?: number;
          trial_months?: number | null;
          trial_start?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          fee_bps?: number | null;
          id?: string;
          provider_id?: string | null;
          revision?: number;
          trial_months?: number | null;
          trial_start?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "commission_rules_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: true;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commission_rules_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      course_packs: {
        Row: {
          child_id: string;
          created_at: string;
          expires_at: string | null;
          frozen_at: string | null;
          pack_id: string;
          program_id: string;
          revision: string;
          units: number;
        };
        Insert: {
          child_id: string;
          created_at?: string;
          expires_at?: string | null;
          frozen_at?: string | null;
          pack_id?: string;
          program_id: string;
          revision?: string;
          units: number;
        };
        Update: {
          child_id?: string;
          created_at?: string;
          expires_at?: string | null;
          frozen_at?: string | null;
          pack_id?: string;
          program_id?: string;
          revision?: string;
          units?: number;
        };
        Relationships: [
          {
            foreignKeyName: "course_packs_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_packs_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      credit_reviews: {
        Row: {
          before_units: number;
          campus: string;
          created_at: string | null;
          decided_at: string | null;
          decision: string;
          delta: number;
          id: string;
          ledger: number;
          reason: string;
          requested: string | null;
          reviewer: string | null;
          revision: string;
          student: string;
        };
        Insert: {
          before_units: number;
          campus: string;
          created_at?: string | null;
          decided_at?: string | null;
          decision?: string;
          delta: number;
          id?: string;
          ledger: number;
          reason: string;
          requested?: string | null;
          reviewer?: string | null;
          revision: string;
          student: string;
        };
        Update: {
          before_units?: number;
          campus?: string;
          created_at?: string | null;
          decided_at?: string | null;
          decision?: string;
          delta?: number;
          id?: string;
          ledger?: number;
          reason?: string;
          requested?: string | null;
          reviewer?: string | null;
          revision?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "credit_reviews_campus_fkey";
            columns: ["campus"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_reviews_requested_fkey";
            columns: ["requested"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_reviews_reviewer_fkey";
            columns: ["reviewer"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_reviews_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollment_agents: {
        Row: {
          agent: string | null;
          enrollment_id: string;
        };
        Insert: {
          agent?: string | null;
          enrollment_id: string;
        };
        Update: {
          agent?: string | null;
          enrollment_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollment_agents_agent_fkey";
            columns: ["agent"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollment_agents_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: true;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        Insert: {
          booking_rules?: Json;
          cancelled_at?: string | null;
          checkout_session_id?: string | null;
          child_id?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          currency?: string;
          family_profile_id: string;
          id?: string;
          notes?: string | null;
          occurrence_id: string;
          payment_intent_id?: string | null;
          payment_mode?: string;
          platform_fee_cents?: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents?: number;
          quantity?: number;
          review_id?: string | null;
          session_id: string;
          status?: string;
          subtotal_cents?: number;
          unit_price_cents?: number;
          updated_at?: string;
        };
        Update: {
          booking_rules?: Json;
          cancelled_at?: string | null;
          checkout_session_id?: string | null;
          child_id?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          currency?: string;
          family_profile_id?: string;
          id?: string;
          notes?: string | null;
          occurrence_id?: string;
          payment_intent_id?: string | null;
          payment_mode?: string;
          platform_fee_cents?: number;
          program_id?: string;
          provider_id?: string;
          provider_payout_cents?: number;
          quantity?: number;
          review_id?: string | null;
          session_id?: string;
          status?: string;
          subtotal_cents?: number;
          unit_price_cents?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_child_id_fkey";
            columns: ["child_id"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_family_profile_id_fkey";
            columns: ["family_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_occurrence_id_fkey";
            columns: ["occurrence_id"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      family_accounts: {
        Row: {
          assignee: string | null;
          family_id: string;
          provider_id: string;
          revision: string;
          tags: string[];
        };
        Insert: {
          assignee?: string | null;
          family_id: string;
          provider_id: string;
          revision?: string;
          tags?: string[];
        };
        Update: {
          assignee?: string | null;
          family_id?: string;
          provider_id?: string;
          revision?: string;
          tags?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "family_accounts_assignee_fkey";
            columns: ["assignee"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "family_accounts_family_id_fkey";
            columns: ["family_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "family_accounts_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      family_children: {
        Row: {
          allergies_notes: string | null;
          birth_year: number | null;
          created_at: string;
          display_name: string;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          id: string;
          profile_id: string;
          updated_at: string;
        };
        Insert: {
          allergies_notes?: string | null;
          birth_year?: number | null;
          created_at?: string;
          display_name: string;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          id?: string;
          profile_id: string;
          updated_at?: string;
        };
        Update: {
          allergies_notes?: string | null;
          birth_year?: number | null;
          created_at?: string;
          display_name?: string;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          id?: string;
          profile_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "family_children_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      family_favorites: {
        Row: {
          created_at: string;
          id: string;
          profile_id: string;
          program_id: string | null;
          provider_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          profile_id: string;
          program_id?: string | null;
          provider_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          profile_id?: string;
          program_id?: string | null;
          provider_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "family_favorites_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "family_favorites_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "family_favorites_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      identity_links: {
        Row: {
          created_at: string | null;
          id: string;
          main: string;
          operator: string | null;
          reason: string;
          registrations: string[];
          reversed_at: string | null;
          reversed_by: string | null;
          secondary: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          main: string;
          operator?: string | null;
          reason: string;
          registrations: string[];
          reversed_at?: string | null;
          reversed_by?: string | null;
          secondary: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          main?: string;
          operator?: string | null;
          reason?: string;
          registrations?: string[];
          reversed_at?: string | null;
          reversed_by?: string | null;
          secondary?: string;
        };
        Relationships: [
          {
            foreignKeyName: "identity_links_main_fkey";
            columns: ["main"];
            isOneToOne: false;
            referencedRelation: "campus_people";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "identity_links_operator_fkey";
            columns: ["operator"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "identity_links_reversed_by_fkey";
            columns: ["reversed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "identity_links_secondary_fkey";
            columns: ["secondary"];
            isOneToOne: false;
            referencedRelation: "campus_people";
            referencedColumns: ["id"];
          },
        ];
      };
      instructor_marks: {
        Row: {
          actor: string | null;
          changed_at: string;
          instructor: string;
          mark: string;
          revision: string;
          slot: string;
        };
        Insert: {
          actor?: string | null;
          changed_at?: string;
          instructor: string;
          mark: string;
          revision?: string;
          slot: string;
        };
        Update: {
          actor?: string | null;
          changed_at?: string;
          instructor?: string;
          mark?: string;
          revision?: string;
          slot?: string;
        };
        Relationships: [
          {
            foreignKeyName: "instructor_marks_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "instructor_marks_instructor_fkey";
            columns: ["instructor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "instructor_marks_slot_fkey";
            columns: ["slot"];
            isOneToOne: true;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_attendance: {
        Row: {
          enrollment_id: string;
          mark: string;
          recorded_at: string;
          recorded_by: string | null;
        };
        Insert: {
          enrollment_id: string;
          mark: string;
          recorded_at?: string;
          recorded_by?: string | null;
        };
        Update: {
          enrollment_id?: string;
          mark?: string;
          recorded_at?: string;
          recorded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_attendance_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: true;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_attendance_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_confirmations: {
        Row: {
          confirmed_at: string;
          detail: string;
          guardian: string;
        };
        Insert: {
          confirmed_at?: string;
          detail: string;
          guardian: string;
        };
        Update: {
          confirmed_at?: string;
          detail?: string;
          guardian?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_confirmations_detail_fkey";
            columns: ["detail"];
            isOneToOne: false;
            referencedRelation: "lesson_details";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_confirmations_guardian_fkey";
            columns: ["guardian"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_details: {
        Row: {
          child: string | null;
          early: boolean;
          enrollment: string | null;
          id: string;
          note: string | null;
          slot: string;
          student: string | null;
          writer: string | null;
          written_at: string | null;
        };
        Insert: {
          child?: string | null;
          early?: boolean;
          enrollment?: string | null;
          id?: string;
          note?: string | null;
          slot: string;
          student?: string | null;
          writer?: string | null;
          written_at?: string | null;
        };
        Update: {
          child?: string | null;
          early?: boolean;
          enrollment?: string | null;
          id?: string;
          note?: string | null;
          slot?: string;
          student?: string | null;
          writer?: string | null;
          written_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_details_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_details_enrollment_fkey";
            columns: ["enrollment"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_details_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_details_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_details_writer_fkey";
            columns: ["writer"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          enrollment_id: string | null;
          id: number;
          kind: string;
          occurrence_id: string;
          teacher_id: string | null;
        };
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          enrollment_id?: string | null;
          id?: never;
          kind: string;
          occurrence_id: string;
          teacher_id?: string | null;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          enrollment_id?: string | null;
          id?: never;
          kind?: string;
          occurrence_id?: string;
          teacher_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_events_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_events_occurrence_id_fkey";
            columns: ["occurrence_id"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_events_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_replies: {
        Row: {
          actor: string;
          body: string;
          created_at: string;
          detail: string;
          guardian: boolean;
          id: string;
        };
        Insert: {
          actor: string;
          body: string;
          created_at?: string;
          detail: string;
          guardian: boolean;
          id?: string;
        };
        Update: {
          actor?: string;
          body?: string;
          created_at?: string;
          detail?: string;
          guardian?: boolean;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_replies_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_replies_detail_fkey";
            columns: ["detail"];
            isOneToOne: false;
            referencedRelation: "lesson_details";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_teaching: {
        Row: {
          during: unknown;
          invitation_id: string;
          leave_pending: boolean;
          occurrence_id: string;
          override_lead: boolean;
          revision: string;
          teacher_id: string;
        };
        Insert: {
          during: unknown;
          invitation_id: string;
          leave_pending?: boolean;
          occurrence_id: string;
          override_lead?: boolean;
          revision?: string;
          teacher_id: string;
        };
        Update: {
          during?: unknown;
          invitation_id?: string;
          leave_pending?: boolean;
          occurrence_id?: string;
          override_lead?: boolean;
          revision?: string;
          teacher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_teaching_invitation_id_fkey";
            columns: ["invitation_id"];
            isOneToOne: false;
            referencedRelation: "provider_invitations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_teaching_occurrence_id_fkey";
            columns: ["occurrence_id"];
            isOneToOne: true;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_teaching_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          country: string | null;
          created_at: string;
          id: string;
          is_default: boolean;
          name: string;
          postal_code: string | null;
          provider_id: string;
          region: string | null;
          sort_order: number;
          status: Database["public"]["Enums"]["location_status"];
          updated_at: string;
        };
        Insert: {
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name: string;
          postal_code?: string | null;
          provider_id: string;
          region?: string | null;
          sort_order?: number;
          status?: Database["public"]["Enums"]["location_status"];
          updated_at?: string;
        };
        Update: {
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name?: string;
          postal_code?: string | null;
          provider_id?: string;
          region?: string | null;
          sort_order?: number;
          status?: Database["public"]["Enums"]["location_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "locations_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      makeup_requests: {
        Row: {
          applicant: string;
          at_source: string;
          at_target: string;
          booked_at: string | null;
          child: string;
          created_at: string;
          id: string;
          minutes: number;
          reviewed_at: string | null;
          reviewer: string | null;
          source: string;
          state: string;
          student: string;
          target: string;
          version: string;
        };
        Insert: {
          applicant: string;
          at_source: string;
          at_target: string;
          booked_at?: string | null;
          child: string;
          created_at?: string;
          id?: string;
          minutes: number;
          reviewed_at?: string | null;
          reviewer?: string | null;
          source: string;
          state?: string;
          student: string;
          target: string;
          version: string;
        };
        Update: {
          applicant?: string;
          at_source?: string;
          at_target?: string;
          booked_at?: string | null;
          child?: string;
          created_at?: string;
          id?: string;
          minutes?: number;
          reviewed_at?: string | null;
          reviewer?: string | null;
          source?: string;
          state?: string;
          student?: string;
          target?: string;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "makeup_requests_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "makeup_requests_source_fkey";
            columns: ["source"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "makeup_requests_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "makeup_requests_target_fkey";
            columns: ["target"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      mark_reviews: {
        Row: {
          delta: number | null;
          desired: string;
          entity: string;
          id: string;
          previous: string;
          reason: string;
          requested: string;
          requested_at: string;
          reviewed_at: string | null;
          reviewer: string | null;
          slot: string;
          src: string;
          state: string;
          version: string;
        };
        Insert: {
          delta?: number | null;
          desired: string;
          entity: string;
          id?: string;
          previous: string;
          reason: string;
          requested: string;
          requested_at?: string;
          reviewed_at?: string | null;
          reviewer?: string | null;
          slot: string;
          src: string;
          state?: string;
          version: string;
        };
        Update: {
          delta?: number | null;
          desired?: string;
          entity?: string;
          id?: string;
          previous?: string;
          reason?: string;
          requested?: string;
          requested_at?: string;
          reviewed_at?: string | null;
          reviewer?: string | null;
          slot?: string;
          src?: string;
          state?: string;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mark_reviews_requested_fkey";
            columns: ["requested"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mark_reviews_reviewer_fkey";
            columns: ["reviewer"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mark_reviews_slot_fkey";
            columns: ["slot"];
            isOneToOne: false;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      name_checks: {
        Row: {
          child: string;
          created_at: string;
          entries: Json;
          evidence: string;
          expires: string;
          id: string;
          main_version: string;
          owner_id: string | null;
          revision: string;
          secondary: string;
          source_version: string;
          state: string;
          student: string;
        };
        Insert: {
          child: string;
          created_at?: string;
          entries: Json;
          evidence: string;
          expires?: string;
          id?: string;
          main_version: string;
          owner_id?: string | null;
          revision: string;
          secondary: string;
          source_version: string;
          state?: string;
          student: string;
        };
        Update: {
          child?: string;
          created_at?: string;
          entries?: Json;
          evidence?: string;
          expires?: string;
          id?: string;
          main_version?: string;
          owner_id?: string | null;
          revision?: string;
          secondary?: string;
          source_version?: string;
          state?: string;
          student?: string;
        };
        Relationships: [
          {
            foreignKeyName: "name_checks_child_fkey";
            columns: ["child"];
            isOneToOne: false;
            referencedRelation: "family_children";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "name_checks_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "name_checks_secondary_fkey";
            columns: ["secondary"];
            isOneToOne: false;
            referencedRelation: "campus_people";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "name_checks_student_fkey";
            columns: ["student"];
            isOneToOne: false;
            referencedRelation: "campus_students";
            referencedColumns: ["id"];
          },
        ];
      };
      name_votes: {
        Row: {
          approved: boolean | null;
          guardian: string;
          request: string;
          voted_at: string | null;
        };
        Insert: {
          approved?: boolean | null;
          guardian: string;
          request: string;
          voted_at?: string | null;
        };
        Update: {
          approved?: boolean | null;
          guardian?: string;
          request?: string;
          voted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "name_votes_guardian_fkey";
            columns: ["guardian"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "name_votes_request_fkey";
            columns: ["request"];
            isOneToOne: false;
            referencedRelation: "name_checks";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body_en: string;
          body_zh: string;
          created_at: string;
          href: string | null;
          id: string;
          profile_id: string;
          read_at: string | null;
          title_en: string;
          title_zh: string;
          type: string;
        };
        Insert: {
          body_en: string;
          body_zh: string;
          created_at?: string;
          href?: string | null;
          id?: string;
          profile_id: string;
          read_at?: string | null;
          title_en: string;
          title_zh: string;
          type: string;
        };
        Update: {
          body_en?: string;
          body_zh?: string;
          created_at?: string;
          href?: string | null;
          id?: string;
          profile_id?: string;
          read_at?: string | null;
          title_en?: string;
          title_zh?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      occurrence_inventory: {
        Row: {
          capacity: number;
          confirmed_count: number;
          created_at: string;
          held_count: number;
          id: string;
          occurrence_id: string;
          reserved_count: number;
          updated_at: string;
        };
        Insert: {
          capacity?: number;
          confirmed_count?: number;
          created_at?: string;
          held_count?: number;
          id?: string;
          occurrence_id: string;
          reserved_count?: number;
          updated_at?: string;
        };
        Update: {
          capacity?: number;
          confirmed_count?: number;
          created_at?: string;
          held_count?: number;
          id?: string;
          occurrence_id?: string;
          reserved_count?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "occurrence_inventory_occurrence_id_fkey";
            columns: ["occurrence_id"];
            isOneToOne: true;
            referencedRelation: "occurrences";
            referencedColumns: ["id"];
          },
        ];
      };
      occurrences: {
        Row: {
          cancellation_reason: string | null;
          created_at: string;
          ends_at: string;
          generation_key: string | null;
          id: string;
          location_id: string | null;
          provenance: Database["public"]["Enums"]["occurrence_provenance"];
          session_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
          updated_at: string;
        };
        Insert: {
          cancellation_reason?: string | null;
          created_at?: string;
          ends_at: string;
          generation_key?: string | null;
          id?: string;
          location_id?: string | null;
          provenance?: Database["public"]["Enums"]["occurrence_provenance"];
          session_id: string;
          starts_at: string;
          status?: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
          updated_at?: string;
        };
        Update: {
          cancellation_reason?: string | null;
          created_at?: string;
          ends_at?: string;
          generation_key?: string | null;
          id?: string;
          location_id?: string | null;
          provenance?: Database["public"]["Enums"]["occurrence_provenance"];
          session_id?: string;
          starts_at?: string;
          status?: Database["public"]["Enums"]["occurrence_status"];
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "occurrences_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "occurrences_session_location_fk";
            columns: ["session_id", "location_id"];
            isOneToOne: false;
            referencedRelation: "session_locations";
            referencedColumns: ["session_id", "location_id"];
          },
        ];
      };
      pack_changes: {
        Row: {
          actor: string | null;
          added: number;
          after_expiry: string | null;
          before_expiry: string | null;
          created_at: string;
          id: string;
          kind: string;
          pack_id: string;
        };
        Insert: {
          actor?: string | null;
          added: number;
          after_expiry?: string | null;
          before_expiry?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          pack_id: string;
        };
        Update: {
          actor?: string | null;
          added?: number;
          after_expiry?: string | null;
          before_expiry?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          pack_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pack_changes_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pack_changes_pack_id_fkey";
            columns: ["pack_id"];
            isOneToOne: false;
            referencedRelation: "course_packs";
            referencedColumns: ["pack_id"];
          },
        ];
      };
      payment_records: {
        Row: {
          amount_cents: number;
          created_at: string;
          currency: string;
          enrollment_id: string;
          external_reference: string | null;
          family_profile_id: string;
          id: string;
          kind: string;
          payment_mode: string;
          platform_fee_cents: number;
          provider_id: string;
          provider_payout_cents: number;
          status: string;
        };
        Insert: {
          amount_cents: number;
          created_at?: string;
          currency?: string;
          enrollment_id: string;
          external_reference?: string | null;
          family_profile_id: string;
          id?: string;
          kind: string;
          payment_mode: string;
          platform_fee_cents?: number;
          provider_id: string;
          provider_payout_cents?: number;
          status: string;
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          currency?: string;
          enrollment_id?: string;
          external_reference?: string | null;
          family_profile_id?: string;
          id?: string;
          kind?: string;
          payment_mode?: string;
          platform_fee_cents?: number;
          provider_id?: string;
          provider_payout_cents?: number;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_records_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_records_family_profile_id_fkey";
            columns: ["family_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_records_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_role_assignments: {
        Row: {
          created_at: string;
          profile_id: string;
          role: Database["public"]["Enums"]["platform_role"];
        };
        Insert: {
          created_at?: string;
          profile_id: string;
          role: Database["public"]["Enums"]["platform_role"];
        };
        Update: {
          created_at?: string;
          profile_id?: string;
          role?: Database["public"]["Enums"]["platform_role"];
        };
        Relationships: [
          {
            foreignKeyName: "platform_role_assignments_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          contact_phone: string | null;
          country: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          postal_code: string | null;
          preferred_language: string;
          region: string | null;
          timezone: string;
          updated_at: string;
        };
        Insert: {
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          contact_phone?: string | null;
          country?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          postal_code?: string | null;
          preferred_language?: string;
          region?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          contact_phone?: string | null;
          country?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          postal_code?: string | null;
          preferred_language?: string;
          region?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      program_locations: {
        Row: {
          created_at: string;
          location_id: string;
          program_id: string;
        };
        Insert: {
          created_at?: string;
          location_id: string;
          program_id: string;
        };
        Update: {
          created_at?: string;
          location_id?: string;
          program_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_locations_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_locations_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      programs: {
        Row: {
          activity_category_id: string;
          age_max: number | null;
          age_min: number | null;
          course_kind: string;
          created_at: string;
          currency: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
          pack_size: number | null;
          price_cents: number | null;
          provider_id: string;
          short_description_en: string | null;
          short_description_zh: string | null;
          skill_level: string | null;
          slug: string;
          status: Database["public"]["Enums"]["program_status"];
          title_en: string;
          title_zh: string;
          updated_at: string;
        };
        Insert: {
          activity_category_id: string;
          age_max?: number | null;
          age_min?: number | null;
          course_kind?: string;
          created_at?: string;
          currency?: string;
          description_en?: string | null;
          description_zh?: string | null;
          id?: string;
          media?: Json;
          pack_size?: number | null;
          price_cents?: number | null;
          provider_id: string;
          short_description_en?: string | null;
          short_description_zh?: string | null;
          skill_level?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["program_status"];
          title_en: string;
          title_zh: string;
          updated_at?: string;
        };
        Update: {
          activity_category_id?: string;
          age_max?: number | null;
          age_min?: number | null;
          course_kind?: string;
          created_at?: string;
          currency?: string;
          description_en?: string | null;
          description_zh?: string | null;
          id?: string;
          media?: Json;
          pack_size?: number | null;
          price_cents?: number | null;
          provider_id?: string;
          short_description_en?: string | null;
          short_description_zh?: string | null;
          skill_level?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["program_status"];
          title_en?: string;
          title_zh?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "programs_activity_category_id_fkey";
            columns: ["activity_category_id"];
            isOneToOne: false;
            referencedRelation: "activity_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_activity_categories: {
        Row: {
          activity_category_id: string;
          created_at: string;
          provider_id: string;
        };
        Insert: {
          activity_category_id: string;
          created_at?: string;
          provider_id: string;
        };
        Update: {
          activity_category_id?: string;
          created_at?: string;
          provider_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_activity_categories_activity_category_id_fkey";
            columns: ["activity_category_id"];
            isOneToOne: false;
            referencedRelation: "activity_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_activity_categories_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_booking_rules: {
        Row: {
          allow_cancel: boolean;
          allow_leave: boolean;
          allow_makeup: boolean;
          cancel_hours: number | null;
          charge_absent: boolean;
          leave_hours: number;
          makeup_days: number | null;
          provider_id: string;
          revision: string;
          validity_days: number | null;
        };
        Insert: {
          allow_cancel?: boolean;
          allow_leave?: boolean;
          allow_makeup?: boolean;
          cancel_hours?: number | null;
          charge_absent?: boolean;
          leave_hours?: number;
          makeup_days?: number | null;
          provider_id: string;
          revision?: string;
          validity_days?: number | null;
        };
        Update: {
          allow_cancel?: boolean;
          allow_leave?: boolean;
          allow_makeup?: boolean;
          cancel_hours?: number | null;
          charge_absent?: boolean;
          leave_hours?: number;
          makeup_days?: number | null;
          provider_id?: string;
          revision?: string;
          validity_days?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "provider_booking_rules_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: true;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_claim_evidence: {
        Row: {
          claim_id: string;
          claimant_profile_id: string;
          content_type: string;
          created_at: string;
          id: string;
          original_filename: string;
          size_bytes: number;
          storage_path: string;
        };
        Insert: {
          claim_id: string;
          claimant_profile_id: string;
          content_type: string;
          created_at?: string;
          id?: string;
          original_filename: string;
          size_bytes: number;
          storage_path: string;
        };
        Update: {
          claim_id?: string;
          claimant_profile_id?: string;
          content_type?: string;
          created_at?: string;
          id?: string;
          original_filename?: string;
          size_bytes?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_claim_evidence_claim_id_fkey";
            columns: ["claim_id"];
            isOneToOne: false;
            referencedRelation: "provider_claim_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_claim_evidence_claimant_profile_id_fkey";
            columns: ["claimant_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_claim_evidence_reservations: {
        Row: {
          claim_id: string;
          claimant_profile_id: string;
          created_at: string;
          expires_at: string;
          storage_path: string;
        };
        Insert: {
          claim_id: string;
          claimant_profile_id: string;
          created_at?: string;
          expires_at?: string;
          storage_path: string;
        };
        Update: {
          claim_id?: string;
          claimant_profile_id?: string;
          created_at?: string;
          expires_at?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_claim_evidence_reservations_claim_id_fkey";
            columns: ["claim_id"];
            isOneToOne: false;
            referencedRelation: "provider_claim_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_claim_evidence_reservations_claimant_profile_id_fkey";
            columns: ["claimant_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_claim_requests: {
        Row: {
          applicant_note: string | null;
          claimant_profile_id: string;
          created_at: string;
          decision_reason: string | null;
          id: string;
          internal_note: string | null;
          provider_id: string;
          relationship_declaration: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["provider_claim_request_status"];
          updated_at: string;
        };
        Insert: {
          applicant_note?: string | null;
          claimant_profile_id: string;
          created_at?: string;
          decision_reason?: string | null;
          id?: string;
          internal_note?: string | null;
          provider_id: string;
          relationship_declaration?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["provider_claim_request_status"];
          updated_at?: string;
        };
        Update: {
          applicant_note?: string | null;
          claimant_profile_id?: string;
          created_at?: string;
          decision_reason?: string | null;
          id?: string;
          internal_note?: string | null;
          provider_id?: string;
          relationship_declaration?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["provider_claim_request_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_claim_requests_claimant_profile_id_fkey";
            columns: ["claimant_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_claim_requests_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_claim_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_import_batches: {
        Row: {
          created_at: string;
          id: string;
          source_key: string;
          source_run_id: string;
          status: Database["public"]["Enums"]["provider_import_batch_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          source_key: string;
          source_run_id: string;
          status?: Database["public"]["Enums"]["provider_import_batch_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          source_key?: string;
          source_run_id?: string;
          status?: Database["public"]["Enums"]["provider_import_batch_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      provider_import_records: {
        Row: {
          batch_id: string;
          created_at: string;
          dedupe_key: string | null;
          id: string;
          normalized_activity_types: string[] | null;
          normalized_alternate_name: string | null;
          normalized_audience_age_max: number | null;
          normalized_audience_age_min: number | null;
          normalized_category: string | null;
          normalized_category_zh: string | null;
          normalized_cover_image_url: string | null;
          normalized_description: string | null;
          normalized_description_zh: string | null;
          normalized_locality: string | null;
          normalized_logo_url: string | null;
          normalized_name: string | null;
          normalized_name_zh: string | null;
          normalized_public_address: string | null;
          normalized_public_email: string | null;
          normalized_public_phone: string | null;
          normalized_region: string | null;
          normalized_service_area: string | null;
          normalized_slug: string | null;
          normalized_social_links: Json | null;
          normalized_website_url: string | null;
          provider_id: string | null;
          raw_payload: Json;
          source_record_id: string;
          source_url: string | null;
          status: Database["public"]["Enums"]["provider_import_record_status"];
          updated_at: string;
          validation_errors: Json;
        };
        Insert: {
          batch_id: string;
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          normalized_activity_types?: string[] | null;
          normalized_alternate_name?: string | null;
          normalized_audience_age_max?: number | null;
          normalized_audience_age_min?: number | null;
          normalized_category?: string | null;
          normalized_category_zh?: string | null;
          normalized_cover_image_url?: string | null;
          normalized_description?: string | null;
          normalized_description_zh?: string | null;
          normalized_locality?: string | null;
          normalized_logo_url?: string | null;
          normalized_name?: string | null;
          normalized_name_zh?: string | null;
          normalized_public_address?: string | null;
          normalized_public_email?: string | null;
          normalized_public_phone?: string | null;
          normalized_region?: string | null;
          normalized_service_area?: string | null;
          normalized_slug?: string | null;
          normalized_social_links?: Json | null;
          normalized_website_url?: string | null;
          provider_id?: string | null;
          raw_payload?: Json;
          source_record_id: string;
          source_url?: string | null;
          status: Database["public"]["Enums"]["provider_import_record_status"];
          updated_at?: string;
          validation_errors?: Json;
        };
        Update: {
          batch_id?: string;
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          normalized_activity_types?: string[] | null;
          normalized_alternate_name?: string | null;
          normalized_audience_age_max?: number | null;
          normalized_audience_age_min?: number | null;
          normalized_category?: string | null;
          normalized_category_zh?: string | null;
          normalized_cover_image_url?: string | null;
          normalized_description?: string | null;
          normalized_description_zh?: string | null;
          normalized_locality?: string | null;
          normalized_logo_url?: string | null;
          normalized_name?: string | null;
          normalized_name_zh?: string | null;
          normalized_public_address?: string | null;
          normalized_public_email?: string | null;
          normalized_public_phone?: string | null;
          normalized_region?: string | null;
          normalized_service_area?: string | null;
          normalized_slug?: string | null;
          normalized_social_links?: Json | null;
          normalized_website_url?: string | null;
          provider_id?: string | null;
          raw_payload?: Json;
          source_record_id?: string;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["provider_import_record_status"];
          updated_at?: string;
          validation_errors?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "provider_import_records_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "provider_import_batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_import_records_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_inquiries: {
        Row: {
          created_at: string;
          family_profile_id: string;
          id: string;
          message: string;
          program_id: string | null;
          provider_id: string;
          replied_at: string | null;
          replied_by_profile_id: string | null;
          reply_message: string | null;
          status: string;
          subject: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          family_profile_id: string;
          id?: string;
          message: string;
          program_id?: string | null;
          provider_id: string;
          replied_at?: string | null;
          replied_by_profile_id?: string | null;
          reply_message?: string | null;
          status?: string;
          subject: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          family_profile_id?: string;
          id?: string;
          message?: string;
          program_id?: string | null;
          provider_id?: string;
          replied_at?: string | null;
          replied_by_profile_id?: string | null;
          reply_message?: string | null;
          status?: string;
          subject?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_inquiries_family_profile_id_fkey";
            columns: ["family_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_inquiries_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_inquiries_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_inquiries_replied_by_profile_id_fkey";
            columns: ["replied_by_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_invitations: {
        Row: {
          accepted_by_profile_id: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by_profile_id: string;
          provider_id: string;
          role: Database["public"]["Enums"]["provider_membership_role"];
          status: string;
          teacher_location_id: string | null;
          token: string;
          updated_at: string;
        };
        Insert: {
          accepted_by_profile_id?: string | null;
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by_profile_id: string;
          provider_id: string;
          role?: Database["public"]["Enums"]["provider_membership_role"];
          status?: string;
          teacher_location_id?: string | null;
          token: string;
          updated_at?: string;
        };
        Update: {
          accepted_by_profile_id?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by_profile_id?: string;
          provider_id?: string;
          role?: Database["public"]["Enums"]["provider_membership_role"];
          status?: string;
          teacher_location_id?: string | null;
          token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_invitations_accepted_by_profile_id_fkey";
            columns: ["accepted_by_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_invitations_invited_by_profile_id_fkey";
            columns: ["invited_by_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_invitations_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_invitations_teacher_location_id_fkey";
            columns: ["teacher_location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_memberships: {
        Row: {
          created_at: string;
          profile_id: string;
          provider_id: string;
          role: Database["public"]["Enums"]["provider_membership_role"];
          status: Database["public"]["Enums"]["provider_membership_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          profile_id: string;
          provider_id: string;
          role: Database["public"]["Enums"]["provider_membership_role"];
          status?: Database["public"]["Enums"]["provider_membership_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          profile_id?: string;
          provider_id?: string;
          role?: Database["public"]["Enums"]["provider_membership_role"];
          status?: Database["public"]["Enums"]["provider_membership_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_memberships_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_memberships_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_payment_accounts: {
        Row: {
          charges_enabled: boolean;
          created_at: string;
          currency: string;
          onboarding_status: string;
          payouts_enabled: boolean;
          platform_fee_bps: number;
          provider_id: string;
          stripe_connect_account_id: string | null;
          updated_at: string;
        };
        Insert: {
          charges_enabled?: boolean;
          created_at?: string;
          currency?: string;
          onboarding_status?: string;
          payouts_enabled?: boolean;
          platform_fee_bps?: number;
          provider_id: string;
          stripe_connect_account_id?: string | null;
          updated_at?: string;
        };
        Update: {
          charges_enabled?: boolean;
          created_at?: string;
          currency?: string;
          onboarding_status?: string;
          payouts_enabled?: boolean;
          platform_fee_bps?: number;
          provider_id?: string;
          stripe_connect_account_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_payment_accounts_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: true;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_provider_types: {
        Row: {
          created_at: string;
          provider_id: string;
          provider_type_id: string;
        };
        Insert: {
          created_at?: string;
          provider_id: string;
          provider_type_id: string;
        };
        Update: {
          created_at?: string;
          provider_id?: string;
          provider_type_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_provider_types_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_provider_types_provider_type_id_fkey";
            columns: ["provider_type_id"];
            isOneToOne: false;
            referencedRelation: "provider_types";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_reviews: {
        Row: {
          author_profile_id: string;
          body: string;
          created_at: string;
          id: string;
          program_id: string | null;
          provider_id: string;
          rating: number;
          status: string;
          title: string;
          updated_at: string;
          verified_enrollment: boolean;
        };
        Insert: {
          author_profile_id: string;
          body: string;
          created_at?: string;
          id?: string;
          program_id?: string | null;
          provider_id: string;
          rating: number;
          status?: string;
          title: string;
          updated_at?: string;
          verified_enrollment?: boolean;
        };
        Update: {
          author_profile_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          program_id?: string | null;
          provider_id?: string;
          rating?: number;
          status?: string;
          title?: string;
          updated_at?: string;
          verified_enrollment?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "provider_reviews_author_profile_id_fkey";
            columns: ["author_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_reviews_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "provider_reviews_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_taxonomy_legacy_review: {
        Row: {
          created_at: string;
          id: string;
          normalized_value: string;
          provider_id: string;
          raw_value: string;
          reason: string;
          source_field: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          normalized_value: string;
          provider_id: string;
          raw_value: string;
          reason?: string;
          source_field: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          normalized_value?: string;
          provider_id?: string;
          raw_value?: string;
          reason?: string;
          source_field?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_taxonomy_legacy_review_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      provider_types: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          name_en: string;
          name_zh: string;
          slug: string;
          status: Database["public"]["Enums"]["taxonomy_status"];
          successor_id: string | null;
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          name_en: string;
          name_zh: string;
          slug: string;
          status?: Database["public"]["Enums"]["taxonomy_status"];
          successor_id?: string | null;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          name_en?: string;
          name_zh?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["taxonomy_status"];
          successor_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "provider_types_successor_id_fkey";
            columns: ["successor_id"];
            isOneToOne: false;
            referencedRelation: "provider_types";
            referencedColumns: ["id"];
          },
        ];
      };
      providers: {
        Row: {
          activity_types: string[] | null;
          alternate_name: string | null;
          audience_age_max: number | null;
          audience_age_min: number | null;
          category: string | null;
          category_zh: string | null;
          cover_image_url: string | null;
          created_at: string;
          description: string | null;
          description_zh: string | null;
          id: string;
          locality: string | null;
          logo_url: string | null;
          name: string;
          name_zh: string | null;
          public_address: string | null;
          public_email: string | null;
          public_phone: string | null;
          region: string | null;
          service_area: string | null;
          slug: string;
          social_links: Json | null;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string | null;
        };
        Insert: {
          activity_types?: string[] | null;
          alternate_name?: string | null;
          audience_age_max?: number | null;
          audience_age_min?: number | null;
          category?: string | null;
          category_zh?: string | null;
          cover_image_url?: string | null;
          created_at?: string;
          description?: string | null;
          description_zh?: string | null;
          id?: string;
          locality?: string | null;
          logo_url?: string | null;
          name: string;
          name_zh?: string | null;
          public_address?: string | null;
          public_email?: string | null;
          public_phone?: string | null;
          region?: string | null;
          service_area?: string | null;
          slug: string;
          social_links?: Json | null;
          status?: Database["public"]["Enums"]["provider_status"];
          updated_at?: string;
          website_url?: string | null;
        };
        Update: {
          activity_types?: string[] | null;
          alternate_name?: string | null;
          audience_age_max?: number | null;
          audience_age_min?: number | null;
          category?: string | null;
          category_zh?: string | null;
          cover_image_url?: string | null;
          created_at?: string;
          description?: string | null;
          description_zh?: string | null;
          id?: string;
          locality?: string | null;
          logo_url?: string | null;
          name?: string;
          name_zh?: string | null;
          public_address?: string | null;
          public_email?: string | null;
          public_phone?: string | null;
          region?: string | null;
          service_area?: string | null;
          slug?: string;
          social_links?: Json | null;
          status?: Database["public"]["Enums"]["provider_status"];
          updated_at?: string;
          website_url?: string | null;
        };
        Relationships: [];
      };
      renewal_settings: {
        Row: {
          days_left: number | null;
          low_units: number | null;
          provider_id: string;
          revision: string;
        };
        Insert: {
          days_left?: number | null;
          low_units?: number | null;
          provider_id: string;
          revision?: string;
        };
        Update: {
          days_left?: number | null;
          low_units?: number | null;
          provider_id?: string;
          revision?: string;
        };
        Relationships: [
          {
            foreignKeyName: "renewal_settings_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: true;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      session_locations: {
        Row: {
          created_at: string;
          location_id: string;
          session_id: string;
        };
        Insert: {
          created_at?: string;
          location_id: string;
          session_id: string;
        };
        Update: {
          created_at?: string;
          location_id?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_locations_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_locations_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      sessions: {
        Row: {
          created_at: string;
          currency: string;
          ends_on: string | null;
          id: string;
          price_cents: number | null;
          program_id: string;
          recurrence: Json;
          slug: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["session_status"];
          term_en: string | null;
          term_zh: string | null;
          title_en: string;
          title_zh: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          currency?: string;
          ends_on?: string | null;
          id?: string;
          price_cents?: number | null;
          program_id: string;
          recurrence?: Json;
          slug: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["session_status"];
          term_en?: string | null;
          term_zh?: string | null;
          title_en: string;
          title_zh: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          ends_on?: string | null;
          id?: string;
          price_cents?: number | null;
          program_id?: string;
          recurrence?: Json;
          slug?: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["session_status"];
          term_en?: string | null;
          term_zh?: string | null;
          title_en?: string;
          title_zh?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      student_learning: {
        Row: {
          author: string | null;
          enrollment_id: string;
          feedback: string | null;
          replacement: string | null;
          revision: string;
          state: string;
        };
        Insert: {
          author?: string | null;
          enrollment_id: string;
          feedback?: string | null;
          replacement?: string | null;
          revision?: string;
          state?: string;
        };
        Update: {
          author?: string | null;
          enrollment_id?: string;
          feedback?: string | null;
          replacement?: string | null;
          revision?: string;
          state?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_learning_author_fkey";
            columns: ["author"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_learning_enrollment_id_fkey";
            columns: ["enrollment_id"];
            isOneToOne: true;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_learning_replacement_fkey";
            columns: ["replacement"];
            isOneToOne: true;
            referencedRelation: "enrollments";
            referencedColumns: ["id"];
          },
        ];
      };
      taxonomy_aliases: {
        Row: {
          activity_category_id: string | null;
          alias: string;
          created_at: string;
          id: string;
          normalized_alias: string | null;
          provider_type_id: string | null;
        };
        Insert: {
          activity_category_id?: string | null;
          alias: string;
          created_at?: string;
          id?: string;
          normalized_alias?: string | null;
          provider_type_id?: string | null;
        };
        Update: {
          activity_category_id?: string | null;
          alias?: string;
          created_at?: string;
          id?: string;
          normalized_alias?: string | null;
          provider_type_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "taxonomy_aliases_activity_category_id_fkey";
            columns: ["activity_category_id"];
            isOneToOne: false;
            referencedRelation: "activity_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "taxonomy_aliases_provider_type_id_fkey";
            columns: ["provider_type_id"];
            isOneToOne: false;
            referencedRelation: "provider_types";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_provider_invitation: {
        Args: { p_token: string };
        Returns: string;
      };
      admin_apply_activity_category_match: {
        Args: { p_category_id: string };
        Returns: number;
      };
      admin_apply_provider_type_match: {
        Args: { p_provider_type_id: string };
        Returns: number;
      };
      admin_assign_provider_taxonomy: {
        Args: {
          p_activity_category_ids?: string[];
          p_provider_id: string;
          p_provider_type_ids?: string[];
        };
        Returns: undefined;
      };
      admin_create_provider: { Args: { p_payload: Json }; Returns: string };
      admin_find_provider_by_slug: {
        Args: { p_slug: string };
        Returns: string;
      };
      admin_get_provider: {
        Args: { p_provider_id: string };
        Returns: {
          activity_types: string[] | null;
          alternate_name: string | null;
          audience_age_max: number | null;
          audience_age_min: number | null;
          category: string | null;
          category_zh: string | null;
          cover_image_url: string | null;
          created_at: string;
          description: string | null;
          description_zh: string | null;
          id: string;
          locality: string | null;
          logo_url: string | null;
          name: string;
          name_zh: string | null;
          public_address: string | null;
          public_email: string | null;
          public_phone: string | null;
          region: string | null;
          service_area: string | null;
          slug: string;
          social_links: Json | null;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "providers";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_list_inventory: {
        Args: { p_provider_id: string };
        Returns: {
          capacity: number;
          confirmed_count: number;
          created_at: string;
          held_count: number;
          id: string;
          occurrence_id: string;
          reserved_count: number;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "occurrence_inventory";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      admin_list_locations: {
        Args: { p_provider_id: string };
        Returns: {
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          country: string | null;
          created_at: string;
          id: string;
          is_default: boolean;
          name: string;
          postal_code: string | null;
          provider_id: string;
          region: string | null;
          sort_order: number;
          status: Database["public"]["Enums"]["location_status"];
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "locations";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      admin_list_occurrences: {
        Args: { p_provider_id: string };
        Returns: {
          cancellation_reason: string | null;
          created_at: string;
          ends_at: string;
          generation_key: string | null;
          id: string;
          location_id: string | null;
          provenance: Database["public"]["Enums"]["occurrence_provenance"];
          session_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "occurrences";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      admin_list_programs: {
        Args: { p_provider_id: string };
        Returns: {
          activity_category_id: string;
          age_max: number | null;
          age_min: number | null;
          course_kind: string;
          created_at: string;
          currency: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
          pack_size: number | null;
          price_cents: number | null;
          provider_id: string;
          short_description_en: string | null;
          short_description_zh: string | null;
          skill_level: string | null;
          slug: string;
          status: Database["public"]["Enums"]["program_status"];
          title_en: string;
          title_zh: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "programs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      admin_list_provider_memberships: {
        Args: { p_provider_id: string };
        Returns: {
          created_at: string;
          display_name: string;
          profile_id: string;
          provider_id: string;
          role: Database["public"]["Enums"]["provider_membership_role"];
          status: Database["public"]["Enums"]["provider_membership_status"];
          updated_at: string;
        }[];
      };
      admin_list_provider_page: {
        Args: {
          p_page?: number;
          p_page_size?: number;
          p_query?: string;
          p_sort?: string;
          p_status?: Database["public"]["Enums"]["provider_status"];
        };
        Returns: Json;
      };
      admin_list_providers: {
        Args: {
          p_page?: number;
          p_page_size?: number;
          p_query?: string;
          p_sort?: string;
          p_status?: Database["public"]["Enums"]["provider_status"];
        };
        Returns: {
          activity_types: string[] | null;
          alternate_name: string | null;
          audience_age_max: number | null;
          audience_age_min: number | null;
          category: string | null;
          category_zh: string | null;
          cover_image_url: string | null;
          created_at: string;
          description: string | null;
          description_zh: string | null;
          id: string;
          locality: string | null;
          logo_url: string | null;
          name: string;
          name_zh: string | null;
          public_address: string | null;
          public_email: string | null;
          public_phone: string | null;
          region: string | null;
          service_area: string | null;
          slug: string;
          social_links: Json | null;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "providers";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      admin_list_sessions: {
        Args: { p_provider_id: string };
        Returns: {
          created_at: string;
          currency: string;
          ends_on: string | null;
          id: string;
          price_cents: number | null;
          program_id: string;
          recurrence: Json;
          slug: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["session_status"];
          term_en: string | null;
          term_zh: string | null;
          title_en: string;
          title_zh: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "sessions";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      admin_merge_activity_category: {
        Args: {
          p_expected_updated_at: string;
          p_source_id: string;
          p_successor_id: string;
        };
        Returns: number;
      };
      admin_merge_provider_type: {
        Args: {
          p_expected_updated_at: string;
          p_source_id: string;
          p_successor_id: string;
        };
        Returns: number;
      };
      admin_normalize_activity_types: {
        Args: { p_value: Json };
        Returns: string[];
      };
      admin_normalize_social_links: { Args: { p_value: Json }; Returns: Json };
      admin_rename_activity_category: {
        Args: {
          p_category_id: string;
          p_expected_updated_at: string;
          p_name_en: string;
          p_name_zh: string;
        };
        Returns: undefined;
      };
      admin_rename_provider_type: {
        Args: {
          p_expected_updated_at: string;
          p_name_en: string;
          p_name_zh: string;
          p_provider_type_id: string;
        };
        Returns: undefined;
      };
      admin_save_commission_rule: {
        Args: {
          p_bps: number;
          p_months: number;
          p_provider: string;
          p_revision: number;
          p_start: string;
        };
        Returns: boolean;
      };
      admin_set_location_status: {
        Args: {
          p_expected_updated_at: string;
          p_location_id: string;
          p_status: Database["public"]["Enums"]["location_status"];
        };
        Returns: string;
      };
      admin_set_provider_status: {
        Args: {
          p_expected_updated_at: string;
          p_provider_id: string;
          p_status: Database["public"]["Enums"]["provider_status"];
        };
        Returns: string;
      };
      admin_update_provider: {
        Args: {
          p_expected_updated_at: string;
          p_payload: Json;
          p_provider_id: string;
        };
        Returns: string;
      };
      admin_upsert_provider_locations: {
        Args: { p_locations: Json; p_provider_id: string };
        Returns: number;
      };
      admission_base: { Args: { p_org: string }; Returns: Json };
      admission_board: { Args: { p_org: string }; Returns: Json };
      admission_followup: {
        Args: {
          p_closed: boolean;
          p_due: string;
          p_family: string;
          p_note: string;
          p_org: string;
          p_revision: string;
          p_slot: string;
        };
        Returns: undefined;
      };
      allowed_campus: { Args: { loc: string }; Returns: string };
      book_course_series: {
        Args: {
          p_child: string;
          p_notes: string;
          p_plan: Json;
          p_review: string;
          p_slot: string;
        };
        Returns: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "enrollments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      booking_settings: { Args: { p_org: string }; Returns: Json };
      booking_terms: { Args: { p_slot: string }; Returns: Json };
      campus_change: {
        Args: {
          p_action: string;
          p_class: string;
          p_data: Json;
          p_location: string;
        };
        Returns: number;
      };
      campus_cutoff: {
        Args: { org_id: string; policy: Json; starts: string };
        Returns: boolean;
      };
      campus_event: {
        Args: { kind: string; lesson: string; sid: string };
        Returns: undefined;
      };
      campus_initial_assignment: {
        Args: {
          p_class: string;
          p_destination: string;
          p_location: string;
          p_students: string[];
          p_target: string;
        };
        Returns: number;
      };
      campus_list: { Args: never; Returns: Json };
      campus_move: {
        Args: {
          p_class: string;
          p_destination: string;
          p_location: string;
          p_students: string[];
          p_target: string;
        };
        Returns: number;
      };
      campus_page: {
        Args: {
          p_class: string;
          p_location: string;
          p_month: string;
          p_online: boolean;
          p_page: number;
          p_query: string;
          p_size: number;
          p_slot: string;
        };
        Returns: Json;
      };
      campus_page_internal: {
        Args: {
          p_class: string;
          p_location: string;
          p_month: string;
          p_online: boolean;
          p_page: number;
          p_query: string;
          p_size: number;
          p_slot: string;
        };
        Returns: Json;
      };
      campus_review: { Args: { p_student: string }; Returns: Json };
      campus_space: { Args: { lesson: string }; Returns: number };
      campus_statement: {
        Args: { p_owner: boolean; p_student: string };
        Returns: Json;
      };
      campus_summary: {
        Args: { p_campus: string; p_month: string; p_org: string };
        Returns: Json;
      };
      cancel_enrollment: {
        Args: { p_enrollment_id: string };
        Returns: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "enrollments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_enrollment_internal: {
        Args: { p_enrollment_id: string };
        Returns: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "enrollments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      child_access: { Args: { k: string }; Returns: boolean };
      choose_makeup: {
        Args: { p_data: Json; p_student: string };
        Returns: undefined;
      };
      claim_evidence_storage_insert_allowed: {
        Args: { p_name: string };
        Returns: boolean;
      };
      claim_preview: { Args: { p_code: string }; Returns: Json };
      claim_student: {
        Args: { p_child: string; p_code: string };
        Returns: undefined;
      };
      cleanup_provider_claim_evidence: {
        Args: { p_claim_id: string; p_storage_path: string };
        Returns: boolean;
      };
      close_and_replace: {
        Args: { p_class: string; p_data: Json; p_site: string };
        Returns: number;
      };
      close_due_exchanges: { Args: never; Returns: number };
      closure_choices: {
        Args: { p_class: string; p_site: string };
        Returns: Json;
      };
      confirm_enrollment_payment: {
        Args: {
          p_checkout_session_id?: string;
          p_enrollment_id: string;
          p_payment_intent_id?: string;
        };
        Returns: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "enrollments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      confirm_lesson: { Args: { p_id: string }; Returns: undefined };
      confirm_receipt: { Args: { p_note: string }; Returns: undefined };
      correct_imported: {
        Args: {
          p_mark: string;
          p_note: string;
          p_revision: string;
          p_slot: string;
          p_student: string;
        };
        Returns: number;
      };
      course_balances: {
        Args: { p_provider?: string };
        Returns: {
          booked: number;
          child: string;
          course: string;
          kind: string;
          provider: string;
          tag: string;
          units: number;
          used: number;
          zh: string;
        }[];
      };
      course_plan: { Args: { p_slot: string }; Returns: Json };
      course_usage: {
        Args: { p_child: string; p_program: string };
        Returns: {
          booked: number;
          used: number;
        }[];
      };
      create_enrollment_hold: {
        Args: {
          p_child_id?: string;
          p_notes?: string;
          p_occurrence_id: string;
          p_payment_mode?: string;
          p_quantity?: number;
        };
        Returns: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "enrollments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      current_campus_lead: {
        Args: { site: string; who: string };
        Returns: boolean;
      };
      decide_credits: {
        Args: { p_data: Json; p_student: string };
        Returns: undefined;
      };
      enroll_imported: {
        Args: {
          p_action: string;
          p_class: string;
          p_destination: string;
          p_revision: string;
          p_student: string;
          p_units: number;
        };
        Returns: undefined;
      };
      enrollment_quote: {
        Args: { p_occurrence: string };
        Returns: {
          currency: string;
          ends_at: string;
          place: string;
          program_en: string;
          program_zh: string;
          provider_name: string;
          provider_slug: string;
          remaining: number;
          session_en: string;
          session_zh: string;
          starts_at: string;
          timezone: string;
          unit_cents: number;
        }[];
      };
      exchange_action: {
        Args: { kind: string; payload: Json; ref: string };
        Returns: undefined;
      };
      exchange_choices: {
        Args: { dest?: string; old_id: string; sid: string };
        Returns: Json;
      };
      exchange_queue: {
        Args: { p_org: string; p_page: number };
        Returns: Json;
      };
      family_growth: { Args: never; Returns: Json };
      family_invitation: {
        Args: {
          p_action: string;
          p_email: string;
          p_student: string;
          p_version: string;
        };
        Returns: string;
      };
      family_learning: { Args: never; Returns: Json };
      family_members: { Args: { k: string }; Returns: string[] };
      family_progress: { Args: { p_page: number }; Returns: Json };
      family_registrations: { Args: never; Returns: Json };
      fill_campus_seat: { Args: { lesson: string }; Returns: undefined };
      get_admin_audit_events: {
        Args: {
          p_action?: string;
          p_correlation_id?: string;
          p_limit?: number;
          p_outcome?: string;
          p_target_type?: string;
        };
        Returns: {
          action: string;
          actor_profile_id: string | null;
          correlation_id: string;
          created_at: string;
          id: string;
          outcome: string;
          summary: Json;
          target_id: string | null;
          target_type: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "admin_audit_events";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_admin_claim_evidence: {
        Args: { p_claim_id: string };
        Returns: {
          claim_id: string;
          content_type: string;
          created_at: string;
          id: string;
          original_filename: string;
          size_bytes: number;
          storage_path: string;
        }[];
      };
      get_admin_claim_requests: {
        Args: never;
        Returns: {
          applicant_note: string;
          claimant_profile_id: string;
          created_at: string;
          decision_reason: string;
          id: string;
          internal_note: string;
          provider_id: string;
          relationship_declaration: string;
          reviewed_at: string;
          reviewed_by: string;
          status: Database["public"]["Enums"]["provider_claim_request_status"];
          updated_at: string;
        }[];
      };
      get_admin_import_records: {
        Args: never;
        Returns: {
          batch_id: string;
          created_at: string;
          id: string;
          normalized_name: string;
          normalized_slug: string;
          provider_id: string;
          source_key: string;
          source_record_id: string;
          source_run_id: string;
          source_url: string;
          status: Database["public"]["Enums"]["provider_import_record_status"];
          validation_errors: Json;
        }[];
      };
      get_expired_claim_evidence_reservations: {
        Args: { p_claim_id: string };
        Returns: {
          storage_path: string;
        }[];
      };
      get_public_providers_for_activity_category: {
        Args: { p_slug: string };
        Returns: {
          description: string;
          description_zh: string;
          id: string;
          locality: string;
          name: string;
          name_zh: string;
          slug: string;
          website_url: string;
        }[];
      };
      get_published_provider_slug: {
        Args: { p_record_id: string };
        Returns: string;
      };
      group_identity: {
        Args: { p_data: Json; p_student: string };
        Returns: undefined;
      };
      guardians: { Args: never; Returns: Json };
      has_platform_role: {
        Args: { p_role: Database["public"]["Enums"]["platform_role"] };
        Returns: boolean;
      };
      inbox_tasks: { Args: never; Returns: Json };
      ingest_provider_import_record: {
        Args: {
          p_activity_types?: string[];
          p_alternate_name?: string;
          p_audience_age_max?: number;
          p_audience_age_min?: number;
          p_category: string;
          p_category_zh?: string;
          p_cover_image_url?: string;
          p_dedupe_key: string;
          p_description: string;
          p_description_zh?: string;
          p_locality: string;
          p_logo_url?: string;
          p_name_zh?: string;
          p_normalized_name: string;
          p_normalized_slug: string;
          p_public_address?: string;
          p_public_email?: string;
          p_public_phone?: string;
          p_raw_payload: Json;
          p_region?: string;
          p_service_area?: string;
          p_social_links?: Json;
          p_source_key: string;
          p_source_record_id: string;
          p_source_run_id: string;
          p_source_url: string;
          p_validation_errors: Json;
          p_website_url: string;
        };
        Returns: string;
      };
      ingest_provider_import_record_result: {
        Args: {
          p_activity_types?: string[];
          p_alternate_name?: string;
          p_audience_age_max?: number;
          p_audience_age_min?: number;
          p_category: string;
          p_category_zh?: string;
          p_cover_image_url?: string;
          p_dedupe_key: string;
          p_description: string;
          p_description_zh?: string;
          p_locality: string;
          p_logo_url?: string;
          p_name_zh?: string;
          p_normalized_name: string;
          p_normalized_slug: string;
          p_public_address?: string;
          p_public_email?: string;
          p_public_phone?: string;
          p_raw_payload: Json;
          p_region?: string;
          p_service_area?: string;
          p_social_links?: Json;
          p_source_key: string;
          p_source_record_id: string;
          p_source_run_id: string;
          p_source_url: string;
          p_validation_errors: Json;
          p_website_url: string;
        };
        Returns: Json;
      };
      inventory_validate_payload: {
        Args: { p_payload: Json };
        Returns: undefined;
      };
      is_campus_owner: {
        Args: { org_id: string; who: string };
        Returns: boolean;
      };
      learning_history: { Args: { p_student: string }; Returns: Json };
      learning_notice: {
        Args: { en: string; sid: string; zh: string };
        Returns: undefined;
      };
      lesson_board: { Args: { p_provider?: string }; Returns: Json[] };
      lesson_conversation: {
        Args: { p_id: string; p_page: number; p_post: Json };
        Returns: Json;
      };
      lesson_notice: {
        Args: { p_id: string; p_kind: string; p_teacher?: string };
        Returns: undefined;
      };
      link_snapshot: { Args: { k: string; src: string }; Returns: Json };
      location_is_member: { Args: { p_provider_id: string }; Returns: boolean };
      location_validate_payload: {
        Args: { p_payload: Json };
        Returns: undefined;
      };
      makeup_times: { Args: { old_id: string; sid: string }; Returns: Json };
      manage_campus_booking: {
        Args: { p_data: Json; p_student: string };
        Returns: undefined;
      };
      manage_course_pack: {
        Args: {
          p_action: string;
          p_days: number;
          p_pack: string;
          p_token: string;
          p_units: number;
        };
        Returns: undefined;
      };
      manage_guardian: {
        Args: { p_action: string; p_email: string; p_id: string };
        Returns: undefined;
      };
      manage_lesson: {
        Args: {
          p_action: string;
          p_end?: string;
          p_expected: string;
          p_id: string;
          p_start?: string;
          p_target?: string;
        };
        Returns: undefined;
      };
      mark_instructor: {
        Args: {
          p_mark: string;
          p_org: string;
          p_slot: string;
          p_token: string;
        };
        Returns: undefined;
      };
      mark_visitor: {
        Args: { p_request: string; p_slot: string };
        Returns: undefined;
      };
      my_teaching_schedule: {
        Args: never;
        Returns: {
          campus: string;
          campus_id: string;
          class_name: string;
          class_zh: string;
          course: string;
          course_zh: string;
          ends_at: string;
          lesson_status: string;
          provider_name: string;
          starts_at: string;
          timezone: string;
        }[];
      };
      notify_closure: {
        Args: { dates: string; reason: string; sid: string; slot_id: string };
        Returns: undefined;
      };
      occurrence_validate_payload: {
        Args: { p_payload: Json };
        Returns: undefined;
      };
      offer_campus: {
        Args: { p_class: string; p_data: Json; p_location: string };
        Returns: number;
      };
      operations_month: {
        Args: { p_campus: string; p_month: string; p_org: string };
        Returns: Json;
      };
      org_inbox: {
        Args: { p_org: string; p_page: number; p_view: string };
        Returns: Json;
      };
      owns_booking_rules: { Args: { p_org: string }; Returns: boolean };
      pack_overview: { Args: { p_org?: string }; Returns: Json[] };
      process_admission_alerts: {
        Args: { p_pack?: string };
        Returns: undefined;
      };
      program_media_is_valid: { Args: { p_media: Json }; Returns: boolean };
      program_validate_payload: {
        Args: { p_payload: Json };
        Returns: undefined;
      };
      provider_assign_taxonomy: {
        Args: {
          p_activity_category_ids?: string[];
          p_provider_id: string;
          p_provider_type_ids?: string[];
        };
        Returns: undefined;
      };
      provider_commission_bps: {
        Args: { p_provider: string };
        Returns: number;
      };
      provider_create_for_owner: { Args: { p_payload: Json }; Returns: string };
      provider_create_inventory: {
        Args: { p_occurrence_id: string; p_payload: Json };
        Returns: string;
      };
      provider_create_location: {
        Args: { p_payload: Json; p_provider_id: string };
        Returns: string;
      };
      provider_create_occurrence: {
        Args: { p_payload: Json; p_session_id: string };
        Returns: string;
      };
      provider_create_program: {
        Args: { p_payload: Json; p_provider_id: string };
        Returns: string;
      };
      provider_create_session: {
        Args: { p_payload: Json; p_program_id: string };
        Returns: string;
      };
      provider_expand_session_occurrences: {
        Args: {
          p_end_time: string;
          p_from: string;
          p_limit?: number;
          p_location_id?: string;
          p_session_id: string;
          p_start_time: string;
          p_timezone: string;
          p_to: string;
        };
        Returns: number;
      };
      provider_get_manageable: {
        Args: { p_provider_id: string };
        Returns: {
          activity_types: string[] | null;
          alternate_name: string | null;
          audience_age_max: number | null;
          audience_age_min: number | null;
          category: string | null;
          category_zh: string | null;
          cover_image_url: string | null;
          created_at: string;
          description: string | null;
          description_zh: string | null;
          id: string;
          locality: string | null;
          logo_url: string | null;
          name: string;
          name_zh: string | null;
          public_address: string | null;
          public_email: string | null;
          public_phone: string | null;
          region: string | null;
          service_area: string | null;
          slug: string;
          social_links: Json | null;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "providers";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      provider_get_taxonomy: { Args: { p_provider_id: string }; Returns: Json };
      provider_list_inventory: {
        Args: { p_occurrence_id: string };
        Returns: {
          capacity: number;
          confirmed_count: number;
          created_at: string;
          held_count: number;
          id: string;
          occurrence_id: string;
          reserved_count: number;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "occurrence_inventory";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      provider_list_inventory_for_provider: {
        Args: { p_from: string; p_provider_id: string; p_to: string };
        Returns: {
          capacity: number;
          confirmed_count: number;
          created_at: string;
          held_count: number;
          id: string;
          occurrence_id: string;
          reserved_count: number;
          updated_at: string;
        }[];
      };
      provider_list_locations: {
        Args: { p_provider_id: string };
        Returns: {
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          country: string | null;
          created_at: string;
          id: string;
          is_default: boolean;
          name: string;
          postal_code: string | null;
          provider_id: string;
          region: string | null;
          sort_order: number;
          status: Database["public"]["Enums"]["location_status"];
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "locations";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      provider_list_manageable: {
        Args: never;
        Returns: {
          activity_types: string[] | null;
          alternate_name: string | null;
          audience_age_max: number | null;
          audience_age_min: number | null;
          category: string | null;
          category_zh: string | null;
          cover_image_url: string | null;
          created_at: string;
          description: string | null;
          description_zh: string | null;
          id: string;
          locality: string | null;
          logo_url: string | null;
          name: string;
          name_zh: string | null;
          public_address: string | null;
          public_email: string | null;
          public_phone: string | null;
          region: string | null;
          service_area: string | null;
          slug: string;
          social_links: Json | null;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "providers";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      provider_list_memberships: {
        Args: { p_provider_id: string };
        Returns: {
          display_name: string;
          profile_id: string;
          role: Database["public"]["Enums"]["provider_membership_role"];
          status: Database["public"]["Enums"]["provider_membership_status"];
        }[];
      };
      provider_list_occurrences: {
        Args: { p_session_id: string };
        Returns: {
          cancellation_reason: string | null;
          created_at: string;
          ends_at: string;
          generation_key: string | null;
          id: string;
          location_id: string | null;
          provenance: Database["public"]["Enums"]["occurrence_provenance"];
          session_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "occurrences";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      provider_list_occurrences_for_provider: {
        Args: { p_from: string; p_provider_id: string; p_to: string };
        Returns: {
          cancellation_reason: string;
          created_at: string;
          ends_at: string;
          generation_key: string;
          id: string;
          location_id: string;
          provenance: Database["public"]["Enums"]["occurrence_provenance"];
          session_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
          updated_at: string;
        }[];
      };
      provider_list_programs: {
        Args: { p_provider_id: string };
        Returns: {
          activity_category_id: string;
          age_max: number | null;
          age_min: number | null;
          course_kind: string;
          created_at: string;
          currency: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
          pack_size: number | null;
          price_cents: number | null;
          provider_id: string;
          short_description_en: string | null;
          short_description_zh: string | null;
          skill_level: string | null;
          slug: string;
          status: Database["public"]["Enums"]["program_status"];
          title_en: string;
          title_zh: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "programs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      provider_list_sessions: {
        Args: { p_provider_id: string };
        Returns: {
          created_at: string;
          currency: string;
          ends_on: string | null;
          id: string;
          price_cents: number | null;
          program_id: string;
          recurrence: Json;
          slug: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["session_status"];
          term_en: string | null;
          term_zh: string | null;
          title_en: string;
          title_zh: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "sessions";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      provider_operations: {
        Args: { p_campus: string; p_month: string; p_org: string };
        Returns: Json;
      };
      provider_set_free_enrollment: {
        Args: {
          p_expected_updated_at: string;
          p_free: boolean;
          p_program_id: string;
          p_provider_id: string;
        };
        Returns: undefined;
      };
      provider_set_location_status: {
        Args: {
          p_expected_updated_at: string;
          p_location_id: string;
          p_status: Database["public"]["Enums"]["location_status"];
        };
        Returns: string;
      };
      provider_set_occurrence_status: {
        Args: {
          p_expected_updated_at: string;
          p_occurrence_id: string;
          p_reason: string;
          p_status: Database["public"]["Enums"]["occurrence_status"];
        };
        Returns: undefined;
      };
      provider_set_program_status: {
        Args: {
          p_expected_updated_at: string;
          p_program_id: string;
          p_status: Database["public"]["Enums"]["program_status"];
        };
        Returns: undefined;
      };
      provider_set_session_status: {
        Args: {
          p_expected_updated_at: string;
          p_session_id: string;
          p_status: Database["public"]["Enums"]["session_status"];
        };
        Returns: undefined;
      };
      provider_update_for_member: {
        Args: {
          p_expected_updated_at: string;
          p_payload: Json;
          p_provider_id: string;
        };
        Returns: string;
      };
      provider_update_inventory: {
        Args: {
          p_expected_updated_at: string;
          p_inventory_id: string;
          p_payload: Json;
        };
        Returns: undefined;
      };
      provider_update_location: {
        Args: {
          p_expected_updated_at: string;
          p_location_id: string;
          p_payload: Json;
        };
        Returns: string;
      };
      provider_update_occurrence: {
        Args: {
          p_expected_updated_at: string;
          p_occurrence_id: string;
          p_payload: Json;
        };
        Returns: undefined;
      };
      provider_update_program: {
        Args: {
          p_expected_updated_at: string;
          p_payload: Json;
          p_program_id: string;
        };
        Returns: undefined;
      };
      provider_update_session: {
        Args: {
          p_expected_updated_at: string;
          p_payload: Json;
          p_session_id: string;
        };
        Returns: undefined;
      };
      public_activity_category_alias_matches: {
        Args: { p_category_id: string; p_query_pattern: string };
        Returns: boolean;
      };
      public_list_discoverable_programs: {
        Args: {
          p_category?: string;
          p_locality?: string;
          p_page?: number;
          p_query?: string;
        };
        Returns: {
          activity_category_id: string;
          category_name_en: string;
          category_name_zh: string;
          id: string;
          locality: string;
          media: Json;
          provider_id: string;
          provider_name_en: string;
          provider_name_zh: string;
          provider_slug: string;
          short_description_en: string;
          short_description_zh: string;
          title_en: string;
          title_zh: string;
        }[];
      };
      public_list_locations: {
        Args: { p_provider_id: string };
        Returns: {
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          country: string | null;
          created_at: string;
          id: string;
          is_default: boolean;
          name: string;
          postal_code: string | null;
          provider_id: string;
          region: string | null;
          sort_order: number;
          status: Database["public"]["Enums"]["location_status"];
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "locations";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      public_list_occurrence_inventory: {
        Args: { p_provider_id: string };
        Returns: {
          capacity: number;
          ends_at: string;
          location_id: string;
          occurrence_id: string;
          remaining_capacity: number;
          session_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
        }[];
      };
      public_list_occurrences: {
        Args: { p_provider_id: string };
        Returns: {
          ends_at: string;
          id: string;
          location_id: string;
          session_id: string;
          starts_at: string;
          status: Database["public"]["Enums"]["occurrence_status"];
          timezone: string;
        }[];
      };
      public_list_programs: {
        Args: { p_provider_id: string };
        Returns: {
          activity_category_id: string;
          age_max: number | null;
          age_min: number | null;
          course_kind: string;
          created_at: string;
          currency: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
          pack_size: number | null;
          price_cents: number | null;
          provider_id: string;
          short_description_en: string | null;
          short_description_zh: string | null;
          skill_level: string | null;
          slug: string;
          status: Database["public"]["Enums"]["program_status"];
          title_en: string;
          title_zh: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "programs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      public_list_sessions: {
        Args: { p_provider_id: string };
        Returns: {
          created_at: string;
          currency: string;
          ends_on: string | null;
          id: string;
          price_cents: number | null;
          program_id: string;
          recurrence: Json;
          slug: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["session_status"];
          term_en: string | null;
          term_zh: string | null;
          title_en: string;
          title_zh: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "sessions";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      publish_provider_import_record: {
        Args: { p_record_id: string };
        Returns: string;
      };
      read_booking_rules: { Args: { p_org: string }; Returns: Json };
      reap_claim_evidence_reservations: {
        Args: { p_claim_id: string };
        Returns: undefined;
      };
      record_admin_audit_event: {
        Args: {
          p_action: string;
          p_correlation_id?: string;
          p_outcome?: string;
          p_summary?: Json;
          p_target_id?: string;
          p_target_type: string;
        };
        Returns: string;
      };
      record_inventory_audit_event: {
        Args: {
          p_correlation_id?: string;
          p_outcome: string;
          p_provider_id: string;
          p_reason?: string;
          p_target_id: string;
        };
        Returns: string;
      };
      record_location_audit_event: {
        Args: {
          p_correlation_id?: string;
          p_outcome?: string;
          p_reason?: string;
          p_target_id?: string;
        };
        Returns: string;
      };
      record_occurrence_audit_event: {
        Args: {
          p_correlation_id?: string;
          p_outcome: string;
          p_provider_id: string;
          p_reason?: string;
          p_target_id: string;
        };
        Returns: string;
      };
      record_program_audit_event: {
        Args: {
          p_correlation_id?: string;
          p_outcome?: string;
          p_reason?: string;
          p_target_id?: string;
        };
        Returns: string;
      };
      record_session_audit_event: {
        Args: {
          p_correlation_id?: string;
          p_outcome?: string;
          p_provider_id: string;
          p_reason?: string;
          p_target_id?: string;
        };
        Returns: string;
      };
      register_data: {
        Args: { p_page: number; p_slot: string };
        Returns: Json;
      };
      register_write: {
        Args: { p_rows: Json; p_slot: string; p_token: string };
        Returns: number;
      };
      registration_history: { Args: { p_student: string }; Returns: Json };
      release_campus_seat: {
        Args: { choice: Json; kind: string; sid: string };
        Returns: undefined;
      };
      remove_team_access: {
        Args: { p_invite?: string; p_member?: string; p_provider: string };
        Returns: boolean;
      };
      renewal_rules: {
        Args: {
          p_days: string;
          p_low: string;
          p_org: string;
          p_version: string;
        };
        Returns: undefined;
      };
      reserve_imported: {
        Args: { p_at: string; p_slot: string; p_student: string };
        Returns: undefined;
      };
      resolve_commission_bps: {
        Args: { p_day: string; p_provider: string };
        Returns: number;
      };
      resubmit_provider_claim_request: {
        Args: {
          p_applicant_note?: string;
          p_claim_id: string;
          p_relationship_declaration: string;
        };
        Returns: string;
      };
      review_batch: { Args: { items: Json; kind: string }; Returns: number };
      review_mark: {
        Args: { p_item: Json; p_slot: string };
        Returns: undefined;
      };
      review_provider_claim_request: {
        Args: { p_claim_id: string; p_decision: string; p_reason?: string };
        Returns: string;
      };
      route_family: {
        Args: {
          p_assignee: string;
          p_family: string;
          p_org: string;
          p_tags: string;
          p_version: string;
        };
        Returns: undefined;
      };
      save_booking_rules: {
        Args: { p_org: string; p_rules: Json; p_token: string };
        Returns: undefined;
      };
      save_course_offer: {
        Args: {
          p_expected?: string;
          p_id: string;
          p_payload: Json;
          p_scope: string;
        };
        Returns: string;
      };
      search_public_providers: {
        Args: {
          p_category?: string;
          p_locality?: string;
          p_page?: number;
          p_page_size?: number;
          p_query?: string;
        };
        Returns: {
          activity_types: string[];
          alternate_name: string;
          audience_age_max: number;
          audience_age_min: number;
          category: string;
          category_zh: string;
          cover_image_url: string;
          created_at: string;
          description: string;
          description_zh: string;
          has_next_page: boolean;
          id: string;
          locality: string;
          logo_url: string;
          name: string;
          name_zh: string;
          public_address: string;
          public_email: string;
          public_phone: string;
          region: string;
          relevance_score: number;
          service_area: string;
          slug: string;
          social_links: Json;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string;
        }[];
      };
      session_recurrence_is_valid: {
        Args: { p_recurrence: Json };
        Returns: boolean;
      };
      session_validate_payload: {
        Args: { p_payload: Json };
        Returns: undefined;
      };
      statement_before_makeup: {
        Args: { p_owner: boolean; p_student: string };
        Returns: Json;
      };
      student_action: {
        Args: {
          p_action: string;
          p_id: string;
          p_token: string;
          p_value?: string;
        };
        Returns: undefined;
      };
      student_action_internal: {
        Args: {
          p_action: string;
          p_id: string;
          p_token: string;
          p_value?: string;
        };
        Returns: undefined;
      };
      student_board: {
        Args: { p_mode: string; p_provider?: string };
        Returns: Json[];
      };
      student_board_internal: {
        Args: { p_mode: string; p_provider?: string };
        Returns: Json[];
      };
      student_board_terms: {
        Args: { p_mode: string; p_provider?: string };
        Returns: Json[];
      };
      submit_reviewed_enrollment: {
        Args: {
          p_child: string;
          p_currency: string;
          p_end: string;
          p_notes: string;
          p_occurrence: string;
          p_quantity: number;
          p_review: string;
          p_start: string;
          p_unit: number;
          p_waitlist: boolean;
        };
        Returns: {
          booking_rules: Json;
          cancelled_at: string | null;
          checkout_session_id: string | null;
          child_id: string | null;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          family_profile_id: string;
          id: string;
          notes: string | null;
          occurrence_id: string;
          payment_intent_id: string | null;
          payment_mode: string;
          platform_fee_cents: number;
          program_id: string;
          provider_id: string;
          provider_payout_cents: number;
          quantity: number;
          review_id: string | null;
          session_id: string;
          status: string;
          subtotal_cents: number;
          unit_price_cents: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "enrollments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      sweep_campus_offers: { Args: never; Returns: undefined };
      take_campus_seat: {
        Args: { kind: string; lesson: string; sid: string; starts: string };
        Returns: undefined;
      };
      verify_identity: {
        Args: { p_data: Json; p_student: string };
        Returns: undefined;
      };
      visiting_access: { Args: { lesson: string }; Returns: boolean };
      visiting_roll: { Args: { p_page: number }; Returns: Json };
      vote_identity: {
        Args: { p_accept: boolean; p_code: string; p_id: string };
        Returns: undefined;
      };
      work_register: {
        Args: {
          p_page: number;
          p_query: string;
          p_slot: string;
          p_view: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      location_status: "active" | "inactive";
      occurrence_provenance: "manual" | "generated" | "exceptional";
      occurrence_status: "scheduled" | "cancelled" | "completed";
      platform_role: "admin";
      program_status: "draft" | "active" | "published";
      provider_claim_request_status:
        | "pending"
        | "withdrawn"
        | "approved"
        | "rejected"
        | "under_review"
        | "needs_information";
      provider_import_batch_status: "review" | "completed";
      provider_import_record_status:
        "pending" | "duplicate" | "invalid" | "published";
      provider_membership_role: "owner" | "staff";
      provider_membership_status: "active" | "inactive";
      provider_status: "active" | "inactive";
      session_status: "draft" | "active" | "published" | "archived";
      taxonomy_status: "active" | "deprecated";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      location_status: ["active", "inactive"],
      occurrence_provenance: ["manual", "generated", "exceptional"],
      occurrence_status: ["scheduled", "cancelled", "completed"],
      platform_role: ["admin"],
      program_status: ["draft", "active", "published"],
      provider_claim_request_status: [
        "pending",
        "withdrawn",
        "approved",
        "rejected",
        "under_review",
        "needs_information",
      ],
      provider_import_batch_status: ["review", "completed"],
      provider_import_record_status: [
        "pending",
        "duplicate",
        "invalid",
        "published",
      ],
      provider_membership_role: ["owner", "staff"],
      provider_membership_status: ["active", "inactive"],
      provider_status: ["active", "inactive"],
      session_status: ["draft", "active", "published", "archived"],
      taxonomy_status: ["active", "deprecated"],
    },
  },
} as const;
