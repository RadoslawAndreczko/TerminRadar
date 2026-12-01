/**
 * Typy bazy danych w formacie generowanym przez Supabase CLI.
 *
 * Po zmianie schematu wygeneruj je ponownie:
 *   npm run db:types
 * (wymaga Supabase CLI i zmiennej SUPABASE_PROJECT_ID)
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          email_notifications: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          email_notifications?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          email_notifications?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      monitors: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          organization_ids: number[];
          category: string;
          exam_type: ExamTypePreference;
          date_from: string;
          date_to: string;
          preferred_weekdays: number[];
          preferred_hours_from: string | null;
          preferred_hours_to: string | null;
          is_active: boolean;
          last_checked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          organization_ids: number[];
          category: string;
          exam_type: ExamTypePreference;
          date_from: string;
          date_to: string;
          preferred_weekdays?: number[];
          preferred_hours_from?: string | null;
          preferred_hours_to?: string | null;
          is_active?: boolean;
          last_checked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          organization_ids?: number[];
          category?: string;
          exam_type?: ExamTypePreference;
          date_from?: string;
          date_to?: string;
          preferred_weekdays?: number[];
          preferred_hours_from?: string | null;
          preferred_hours_to?: string | null;
          is_active?: boolean;
          last_checked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      found_slots: {
        Row: {
          id: string;
          monitor_id: string;
          user_id: string;
          organization_id: number;
          organization_name: string;
          exam_type: ExamType;
          exam_datetime: string;
          category: string;
          raw_data: Json | null;
          notified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          monitor_id: string;
          user_id: string;
          organization_id: number;
          organization_name: string;
          exam_type: ExamType;
          exam_datetime: string;
          category: string;
          raw_data?: Json | null;
          notified?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          monitor_id?: string;
          user_id?: string;
          organization_id?: number;
          organization_name?: string;
          exam_type?: ExamType;
          exam_datetime?: string;
          category?: string;
          raw_data?: Json | null;
          notified?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "found_slots_monitor_id_fkey";
            columns: ["monitor_id"];
            isOneToOne: false;
            referencedRelation: "monitors";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          found_slot_id: string | null;
          type: NotificationType;
          title: string;
          message: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          found_slot_id?: string | null;
          type: NotificationType;
          title: string;
          message: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          found_slot_id?: string | null;
          type?: NotificationType;
          title?: string;
          message?: string;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_found_slot_id_fkey";
            columns: ["found_slot_id"];
            isOneToOne: false;
            referencedRelation: "found_slots";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

/** Typ egzaminu zapisany w obserwacji (może obejmować oba). */
export type ExamTypePreference = "theory" | "practice" | "both";
/** Typ egzaminu konkretnego terminu. */
export type ExamType = "theory" | "practice";
export type NotificationType = "email" | "in_app";

type PublicTables = Database["public"]["Tables"];

/** Skróty: Tables<"monitors">, TablesInsert<"monitors">, TablesUpdate<"monitors"> */
export type Tables<T extends keyof PublicTables> = PublicTables[T]["Row"];
export type TablesInsert<T extends keyof PublicTables> = PublicTables[T]["Insert"];
export type TablesUpdate<T extends keyof PublicTables> = PublicTables[T]["Update"];

export type Profile = Tables<"profiles">;
export type Monitor = Tables<"monitors">;
export type FoundSlot = Tables<"found_slots">;
export type Notification = Tables<"notifications">;
