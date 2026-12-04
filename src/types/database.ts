export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      exercise: {
        Row: {
          id: string;
          name: string;
          category: Database["public"]["Enums"]["exercise_category"];
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: Database["public"]["Enums"]["exercise_category"];
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: Database["public"]["Enums"]["exercise_category"];
          user_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      session: {
        Row: {
          id: string;
          exercise_id: string;
          user_id: string;
          date: string;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          exercise_id: string;
          user_id: string;
          date: string;
          comment?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          exercise_id?: string;
          user_id?: string;
          date?: string;
          comment?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercise";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      set: {
        Row: {
          id: string;
          session_id: string;
          reps: number;
          weight: number | null;
          weight_unit: "kg" | "lb";
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          reps: number;
          weight?: number | null;
          weight_unit?: "kg" | "lb";
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          reps?: number;
          weight?: number | null;
          weight_unit?: "kg" | "lb";
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "set_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session";
            referencedColumns: ["id"];
          }
        ];
      };
      pr_log: {
        Row: {
          id: string;
          exercise_id: string;
          session_id: string;
          user_id: string;
          rm_value: number;
          detected_at: string;
        };
        Insert: {
          id?: string;
          exercise_id: string;
          session_id: string;
          user_id: string;
          rm_value: number;
          detected_at?: string;
        };
        Update: {
          id?: string;
          exercise_id?: string;
          session_id?: string;
          user_id?: string;
          rm_value?: number;
          detected_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pr_log_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercise";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pr_log_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pr_log_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      profiles: {
        Row: {
          id: string;
          username: string | null;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      app_users: {
        Row: {
          id: string;
          email: string;
          name: string | null;
          provider: string;
          provider_id: string;
          role: Database["public"]["Enums"]["app_user_role"];
          status: Database["public"]["Enums"]["app_user_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          name?: string | null;
          provider: string;
          provider_id: string;
          role?: Database["public"]["Enums"]["app_user_role"];
          status?: Database["public"]["Enums"]["app_user_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string | null;
          provider?: string;
          provider_id?: string;
          role?: Database["public"]["Enums"]["app_user_role"];
          status?: Database["public"]["Enums"]["app_user_status"];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "app_users_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      run_session: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          run_type: Database["public"]["Enums"]["run_type"];
          distance_m: number;
          duration_sec: number;
          elev_gain_m: number | null;
          avg_hr: number | null;
          max_hr: number | null;
          calories: number | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          run_type?: Database["public"]["Enums"]["run_type"];
          distance_m: number;
          duration_sec: number;
          elev_gain_m?: number | null;
          avg_hr?: number | null;
          max_hr?: number | null;
          calories?: number | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          run_type?: Database["public"]["Enums"]["run_type"];
          distance_m?: number;
          duration_sec?: number;
          elev_gain_m?: number | null;
          avg_hr?: number | null;
          max_hr?: number | null;
          calories?: number | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "run_session_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      run_split: {
        Row: {
          id: string;
          run_session_id: string;
          split_index: number;
          distance_m: number;
          duration_sec: number;
          avg_hr: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          run_session_id: string;
          split_index: number;
          distance_m: number;
          duration_sec: number;
          avg_hr?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          run_session_id?: string;
          split_index?: number;
          distance_m?: number;
          duration_sec?: number;
          avg_hr?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "run_split_run_session_id_fkey";
            columns: ["run_session_id"];
            isOneToOne: false;
            referencedRelation: "run_session";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      exercise_category: "weightlifting" | "gym" | "gymnastics";
      app_user_status: "pending" | "approved" | "rejected";
      app_user_role: "user" | "admin";
      run_type: "outdoor" | "indoor" | "intervals";
    };
    CompositeTypes: Record<string, never>;
  };
};

type PublicSchema = Database["public"];
type PublicTableName = keyof PublicSchema["Tables"];

export type DbRow<TTable extends PublicTableName> = PublicSchema["Tables"][TTable]["Row"];
export type DbInsert<TTable extends PublicTableName> = PublicSchema["Tables"][TTable]["Insert"];
export type DbUpdate<TTable extends PublicTableName> = PublicSchema["Tables"][TTable]["Update"];

export type ExerciseCategory = Database["public"]["Enums"]["exercise_category"];
export type RunType = Database["public"]["Enums"]["run_type"];
