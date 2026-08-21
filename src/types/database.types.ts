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
          created_at: string;
          display_name: string | null;
          id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      provider_claim_requests: {
        Row: {
          claimant_profile_id: string;
          created_at: string;
          id: string;
          provider_id: string;
          status: Database["public"]["Enums"]["provider_claim_request_status"];
          updated_at: string;
        };
        Insert: {
          claimant_profile_id: string;
          created_at?: string;
          id?: string;
          provider_id: string;
          status?: Database["public"]["Enums"]["provider_claim_request_status"];
          updated_at?: string;
        };
        Update: {
          claimant_profile_id?: string;
          created_at?: string;
          id?: string;
          provider_id?: string;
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
          normalized_category: string | null;
          normalized_description: string | null;
          normalized_locality: string | null;
          normalized_name: string | null;
          normalized_slug: string | null;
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
          normalized_category?: string | null;
          normalized_description?: string | null;
          normalized_locality?: string | null;
          normalized_name?: string | null;
          normalized_slug?: string | null;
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
          normalized_category?: string | null;
          normalized_description?: string | null;
          normalized_locality?: string | null;
          normalized_name?: string | null;
          normalized_slug?: string | null;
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
      providers: {
        Row: {
          category: string | null;
          created_at: string;
          description: string | null;
          id: string;
          locality: string | null;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string | null;
        };
        Insert: {
          category?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          locality?: string | null;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["provider_status"];
          updated_at?: string;
          website_url?: string | null;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          locality?: string | null;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["provider_status"];
          updated_at?: string;
          website_url?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_admin_claim_requests: {
        Args: never;
        Returns: {
          claimant_profile_id: string;
          created_at: string;
          id: string;
          provider_id: string;
          status: Database["public"]["Enums"]["provider_claim_request_status"];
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
          status: Database["public"]["Enums"]["provider_import_record_status"];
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
          p_category: string;
          p_dedupe_key: string;
          p_description: string;
          p_locality: string;
          p_normalized_name: string;
          p_normalized_slug: string;
          p_raw_payload: Json;
          p_source_key: string;
          p_source_record_id: string;
          p_source_run_id: string;
          p_source_url: string;
          p_validation_errors: Json;
          p_website_url: string;
        };
        Returns: string;
      };
      publish_provider_import_record: {
        Args: { p_record_id: string };
        Returns: string;
      };
      review_provider_claim_request: {
        Args: { p_claim_id: string; p_decision: string };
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
          category: string;
          created_at: string;
          description: string;
          has_next_page: boolean;
          id: string;
          locality: string;
          name: string;
          relevance_score: number;
          slug: string;
          status: Database["public"]["Enums"]["provider_status"];
          updated_at: string;
          website_url: string;
        }[];
      };
    };
    Enums: {
      platform_role: "admin";
      provider_claim_request_status:
        "pending" | "withdrawn" | "approved" | "rejected";
      provider_import_batch_status: "review" | "completed";
      provider_import_record_status:
        "pending" | "duplicate" | "invalid" | "published";
      provider_membership_role: "owner" | "staff";
      provider_membership_status: "active" | "inactive";
      provider_status: "active" | "inactive";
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
      platform_role: ["admin"],
      provider_claim_request_status: [
        "pending",
        "withdrawn",
        "approved",
        "rejected",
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
    },
  },
} as const;
