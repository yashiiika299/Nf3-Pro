export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string | null
          full_name: string | null
          avatar_url: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      tournaments: {
        Row: {
          id: number
          name: string
          location: string
          address: string | null
          start_date: string
          end_date: string
          rounds: number | null
          time_control: string | null
          arbiter: string | null
          status: 'Upcoming' | 'In Progress' | 'Completed' | null
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: number
          name: string
          location: string
          address?: string | null
          start_date: string
          end_date: string
          rounds?: number | null
          time_control?: string | null
          arbiter?: string | null
          status?: 'Upcoming' | 'In Progress' | 'Completed' | null
          created_at?: string
          created_by?: string | null
        }
        Update: {
          id?: number
          name?: string
          location?: string
          address?: string | null
          start_date?: string
          end_date?: string
          rounds?: number | null
          time_control?: string | null
          arbiter?: string | null
          status?: 'Upcoming' | 'In Progress' | 'Completed' | null
          created_at?: string
          created_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      players: {
        Row: {
          id: number
          name: string
          rating: number | null
          country: string | null
          profile_id: string | null
          created_at: string
        }
        Insert: {
          id?: number
          name: string
          rating?: number | null
          country?: string | null
          profile_id?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          name?: string
          rating?: number | null
          country?: string | null
          profile_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      games: {
        Row: {
          id: number
          tournament_id: number | null
          white_player_id: number | null
          black_player_id: number | null
          round_number: number
          result: '1-0' | '0-1' | '1/2-1/2' | '*' | null
          pgn: string | null
          scoresheet_url: string | null
          date: string | null
          created_at: string
          uploaded_by: string | null
        }
        Insert: {
          id?: number
          tournament_id?: number | null
          white_player_id?: number | null
          black_player_id?: number | null
          round_number: number
          result?: '1-0' | '0-1' | '1/2-1/2' | '*' | null
          pgn?: string | null
          scoresheet_url: string | null
          date?: string | null
          created_at?: string
          uploaded_by?: string | null
        }
        Update: {
          id?: number
          tournament_id?: number | null
          white_player_id?: number | null
          black_player_id?: number | null
          round_number?: number
          result?: '1-0' | '0-1' | '1/2-1/2' | '*' | null
          pgn?: string | null
          scoresheet_url: string | null
          date?: string | null
          created_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "games_tournament_id_fkey"
            columns: ["tournament_id"]
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_white_player_id_fkey"
            columns: ["white_player_id"]
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_black_player_id_fkey"
            columns: ["black_player_id"]
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_uploaded_by_fkey"
            columns: ["uploaded_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}