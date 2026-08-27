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
          contact_phone: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          preferred_language: string;
          timezone: string;
          updated_at: string;
        };
        Insert: {
          contact_phone?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          preferred_language?: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          contact_phone?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          preferred_language?: string;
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
          created_at: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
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
          created_at?: string;
          description_en?: string | null;
          description_zh?: string | null;
          id?: string;
          media?: Json;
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
          created_at?: string;
          description_en?: string | null;
          description_zh?: string | null;
          id?: string;
          media?: Json;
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
          ends_on: string | null;
          id: string;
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
          ends_on?: string | null;
          id?: string;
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
          ends_on?: string | null;
          id?: string;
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
          created_at: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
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
          ends_on: string | null;
          id: string;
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
      claim_evidence_storage_insert_allowed: {
        Args: { p_name: string };
        Returns: boolean;
      };
      cleanup_provider_claim_evidence: {
        Args: { p_claim_id: string; p_storage_path: string };
        Returns: boolean;
      };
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
      has_platform_role: {
        Args: { p_role: Database["public"]["Enums"]["platform_role"] };
        Returns: boolean;
      };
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
      location_is_member: { Args: { p_provider_id: string }; Returns: boolean };
      location_validate_payload: {
        Args: { p_payload: Json };
        Returns: undefined;
      };
      occurrence_validate_payload: {
        Args: { p_payload: Json };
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
          created_at: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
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
          ends_on: string | null;
          id: string;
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
          created_at: string;
          description_en: string | null;
          description_zh: string | null;
          id: string;
          media: Json;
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
          ends_on: string | null;
          id: string;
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
      resubmit_provider_claim_request: {
        Args: {
          p_applicant_note?: string;
          p_claim_id: string;
          p_relationship_declaration: string;
        };
        Returns: string;
      };
      review_provider_claim_request: {
        Args: { p_claim_id: string; p_decision: string; p_reason?: string };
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
