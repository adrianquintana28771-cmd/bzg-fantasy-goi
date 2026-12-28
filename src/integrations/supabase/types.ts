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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      club_action_types: {
        Row: {
          activo: boolean
          created_at: string
          es_resultado: string | null
          grupo: string
          id: string
          nombre: string
          orden: number
          puntos: number
          solo_entrenador: boolean
          solo_portero: boolean
          tramos: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          es_resultado?: string | null
          grupo?: string
          id: string
          nombre: string
          orden?: number
          puntos?: number
          solo_entrenador?: boolean
          solo_portero?: boolean
          tramos?: Json | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          es_resultado?: string | null
          grupo?: string
          id?: string
          nombre?: string
          orden?: number
          puntos?: number
          solo_entrenador?: boolean
          solo_portero?: boolean
          tramos?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      club_match_actions: {
        Row: {
          action_id: string
          cantidad: number
          created_at: string
          id: string
          match_id: string
          player_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_id: string
          cantidad?: number
          created_at?: string
          id?: string
          match_id: string
          player_id: string
          updated_at?: string
        }
        Update: {
          action_id?: string
          cantidad?: number
          created_at?: string
          id?: string
          match_id?: string
          player_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_match_actions_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "club_action_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_match_actions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "club_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_match_actions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
        ]
      }
      club_match_players: {
        Row: {
          jugado: boolean
          match_id: string
          minutos: number | null
          player_id: string
        }
        ComputedFields: never
        Insert: {
          jugado?: boolean
          match_id: string
          minutos?: number | null
          player_id: string
        }
        Update: {
          jugado?: boolean
          match_id?: string
          minutos?: number | null
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_match_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "club_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
        ]
      }
      club_matches: {
        Row: {
          competicion: string | null
          created_at: string
          es_local: boolean
          fecha: string
          fuente_id: string | null
          goles_contra: number
          goles_favor: number
          hora: string | null
          id: string
          jornada: number
          rival: string
          season_id: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          competicion?: string | null
          created_at?: string
          es_local?: boolean
          fecha: string
          fuente_id?: string | null
          goles_contra?: number
          goles_favor?: number
          hora?: string | null
          id?: string
          jornada?: number
          rival: string
          season_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          competicion?: string | null
          created_at?: string
          es_local?: boolean
          fecha?: string
          fuente_id?: string | null
          goles_contra?: number
          goles_favor?: number
          hora?: string | null
          id?: string
          jornada?: number
          rival?: string
          season_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_matches_fuente_id_fkey"
            columns: ["fuente_id"]
            isOneToOne: false
            referencedRelation: "match_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_matches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "club_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_matches_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "club_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      club_player_positions: {
        Row: {
          es_principal: boolean
          player_id: string
          position_id: string
        }
        ComputedFields: never
        Insert: {
          es_principal?: boolean
          player_id: string
          position_id: string
        }
        Update: {
          es_principal?: boolean
          player_id?: string
          position_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_player_positions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_player_positions_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "club_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      club_player_teams: {
        Row: {
          baja: boolean
          created_at: string
          dorsal: number | null
          foto_path: string | null
          nombre_mostrado: string | null
          player_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          baja?: boolean
          created_at?: string
          dorsal?: number | null
          foto_path?: string | null
          nombre_mostrado?: string | null
          player_id: string
          team_id: string
        }
        Update: {
          baja?: boolean
          created_at?: string
          dorsal?: number | null
          foto_path?: string | null
          nombre_mostrado?: string | null
          player_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_player_teams_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_player_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "club_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      club_players: {
        Row: {
          activo: boolean
          alias: string | null
          anio_nacimiento: number | null
          apellido1: string | null
          apellido2: string | null
          created_at: string
          dorsal: number | null
          es_entrenador: boolean
          estado: Database["public"]["Enums"]["player_estado"]
          id: string
          nombre: string
          sexo: Database["public"]["Enums"]["club_sexo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          alias?: string | null
          anio_nacimiento?: number | null
          apellido1?: string | null
          apellido2?: string | null
          created_at?: string
          dorsal?: number | null
          es_entrenador?: boolean
          estado?: Database["public"]["Enums"]["player_estado"]
          id?: string
          nombre: string
          sexo: Database["public"]["Enums"]["club_sexo"]
          updated_at?: string
        }
        Update: {
          activo?: boolean
          alias?: string | null
          anio_nacimiento?: number | null
          apellido1?: string | null
          apellido2?: string | null
          created_at?: string
          dorsal?: number | null
          es_entrenador?: boolean
          estado?: Database["public"]["Enums"]["player_estado"]
          id?: string
          nombre?: string
          sexo?: Database["public"]["Enums"]["club_sexo"]
          updated_at?: string
        }
        Relationships: []
      }
      club_positions: {
        Row: {
          id: string
          nombre: string
          orden: number
        }
        ComputedFields: never
        Insert: {
          id: string
          nombre: string
          orden?: number
        }
        Update: {
          id?: string
          nombre?: string
          orden?: number
        }
        Relationships: []
      }
      club_seasons: {
        Row: {
          cerrada_at: string | null
          created_at: string
          estado: string
          id: string
          is_active: boolean
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cerrada_at?: string | null
          created_at?: string
          estado?: string
          id?: string
          is_active?: boolean
          nombre: string
          updated_at?: string
        }
        Update: {
          cerrada_at?: string | null
          created_at?: string
          estado?: string
          id?: string
          is_active?: boolean
          nombre?: string
          updated_at?: string
        }
        Relationships: []
      }
      club_teams: {
        Row: {
          categoria: Database["public"]["Enums"]["club_categoria"]
          created_at: string
          id: string
          nombre: string
          season_id: string
          sexo: Database["public"]["Enums"]["club_sexo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria: Database["public"]["Enums"]["club_categoria"]
          created_at?: string
          id?: string
          nombre: string
          season_id: string
          sexo: Database["public"]["Enums"]["club_sexo"]
          updated_at?: string
        }
        Update: {
          categoria?: Database["public"]["Enums"]["club_categoria"]
          created_at?: string
          id?: string
          nombre?: string
          season_id?: string
          sexo?: Database["public"]["Enums"]["club_sexo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "club_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      home_featured_visibility: {
        Row: {
          show_ideal_seven: boolean
          show_player_of_week: boolean
          show_top_team: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          show_ideal_seven?: boolean
          show_player_of_week?: boolean
          show_top_team?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          show_ideal_seven?: boolean
          show_player_of_week?: boolean
          show_top_team?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_featured_visibility_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_usage_backup: {
        Row: {
          created_at: string
          frozen_lineups: NonNullable<Json>
          inventory: NonNullable<Json>
          lineups: NonNullable<Json>
          player_usage: NonNullable<Json>
          snapshot_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          frozen_lineups?: NonNullable<Json>
          inventory?: NonNullable<Json>
          lineups?: NonNullable<Json>
          player_usage?: NonNullable<Json>
          snapshot_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          frozen_lineups?: NonNullable<Json>
          inventory?: NonNullable<Json>
          lineups?: NonNullable<Json>
          player_usage?: NonNullable<Json>
          snapshot_key?: string
          user_id?: string
        }
        Relationships: []
      }
      jornada_alineaciones_congeladas: {
        Row: {
          created_at: string
          jornada_id: string
          player_id: string | null
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          jornada_id: string
          player_id?: string | null
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
          user_id: string
        }
        Update: {
          created_at?: string
          jornada_id?: string
          player_id?: string | null
          posicion?: Database["public"]["Enums"]["plantilla_posicion"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornada_alineaciones_congeladas_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_alineaciones_congeladas_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      jornadas: {
        Row: {
          availability_captured_at: string | null
          created_at: string
          id: string
          is_active: boolean
          is_locked: boolean
          nombre: string
          numero: number
          player_availability_snapshot: Json | null
          season_id: string | null
        }
        ComputedFields: never
        Insert: {
          availability_captured_at?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_locked?: boolean
          nombre: string
          numero: number
          player_availability_snapshot?: Json | null
          season_id?: string | null
        }
        Update: {
          availability_captured_at?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_locked?: boolean
          nombre?: string
          numero?: number
          player_availability_snapshot?: Json | null
          season_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jornadas_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "club_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      lineups: {
        Row: {
          central: string | null
          created_at: string
          entrenador: string | null
          extremo_der: string | null
          extremo_izq: string | null
          id: string
          jornada_id: string
          lateral_der: string | null
          lateral_izq: string | null
          locked: boolean
          pivote: string | null
          portero: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          central?: string | null
          created_at?: string
          entrenador?: string | null
          extremo_der?: string | null
          extremo_izq?: string | null
          id?: string
          jornada_id: string
          lateral_der?: string | null
          lateral_izq?: string | null
          locked?: boolean
          pivote?: string | null
          portero?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          central?: string | null
          created_at?: string
          entrenador?: string | null
          extremo_der?: string | null
          extremo_izq?: string | null
          id?: string
          jornada_id?: string
          lateral_der?: string | null
          lateral_izq?: string | null
          locked?: boolean
          pivote?: string | null
          portero?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lineups_central_fkey"
            columns: ["central"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_entrenador_fkey"
            columns: ["entrenador"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_extremo_der_fkey"
            columns: ["extremo_der"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_extremo_izq_fkey"
            columns: ["extremo_izq"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_lateral_der_fkey"
            columns: ["lateral_der"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_lateral_izq_fkey"
            columns: ["lateral_izq"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_pivote_fkey"
            columns: ["pivote"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_portero_fkey"
            columns: ["portero"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      logros: {
        Row: {
          created_at: string
          descripcion_es: string
          descripcion_eu: string
          id: string
          meta: number
          orden: number
          team_id: string | null
          tipo: string
          titulo_es: string
          titulo_eu: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descripcion_es?: string
          descripcion_eu?: string
          id: string
          meta?: number
          orden?: number
          team_id?: string | null
          tipo: string
          titulo_es: string
          titulo_eu: string
        }
        Update: {
          created_at?: string
          descripcion_es?: string
          descripcion_eu?: string
          id?: string
          meta?: number
          orden?: number
          team_id?: string | null
          tipo?: string
          titulo_es?: string
          titulo_eu?: string
        }
        Relationships: [
          {
            foreignKeyName: "logros_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "club_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      match_sources: {
        Row: {
          activo: boolean
          created_at: string
          equipo_fed: string | null
          id: string
          nombre: string
          team_id: string | null
          ultima_sync: string | null
          ultimo_resultado: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          equipo_fed?: string | null
          id?: string
          nombre: string
          team_id?: string | null
          ultima_sync?: string | null
          ultimo_resultado?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          equipo_fed?: string | null
          id?: string
          nombre?: string
          team_id?: string | null
          ultima_sync?: string | null
          ultimo_resultado?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_sources_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "club_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      misiones: {
        Row: {
          activa_desde: string | null
          caduca_at: string | null
          codigo_qr: string | null
          creada_admin: boolean
          created_at: string
          descripcion: string
          enlace: string | null
          espera_segundos: number
          id: string
          is_active: boolean
          match_id: string | null
          nombre: string
          recompensa_sobres: number
          requiere_qr: boolean | null
          semanal: boolean
          tipo_sobre: string
        }
        ComputedFields: never
        Insert: {
          activa_desde?: string | null
          caduca_at?: string | null
          codigo_qr?: string | null
          creada_admin?: boolean
          created_at?: string
          descripcion: string
          enlace?: string | null
          espera_segundos?: number
          id?: string
          is_active?: boolean
          match_id?: string | null
          nombre: string
          recompensa_sobres?: number
          requiere_qr?: never
          semanal?: boolean
          tipo_sobre?: string
        }
        Update: {
          activa_desde?: string | null
          caduca_at?: string | null
          codigo_qr?: string | null
          creada_admin?: boolean
          created_at?: string
          descripcion?: string
          enlace?: string | null
          espera_segundos?: number
          id?: string
          is_active?: boolean
          match_id?: string | null
          nombre?: string
          recompensa_sobres?: number
          requiere_qr?: never
          semanal?: boolean
          tipo_sobre?: string
        }
        Relationships: [
          {
            foreignKeyName: "misiones_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "club_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      player_card_images: {
        Row: {
          created_at: string
          id: string
          path: string
          player_id: string
          rareza: Database["public"]["Enums"]["card_rareza"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: string
          player_id: string
          rareza: Database["public"]["Enums"]["card_rareza"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          player_id?: string
          rareza?: Database["public"]["Enums"]["card_rareza"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_card_images_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_jornada_stats: {
        Row: {
          created_at: string
          estado: Database["public"]["Enums"]["player_estado"]
          id: string
          jornada_numero: number
          player_id: string
          puntos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado?: Database["public"]["Enums"]["player_estado"]
          id?: string
          jornada_numero: number
          player_id: string
          puntos?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          estado?: Database["public"]["Enums"]["player_estado"]
          id?: string
          jornada_numero?: number
          player_id?: string
          puntos?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_jornada_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      player_pool: {
        Row: {
          apellido1: string | null
          club_player_id: string | null
          created_at: string
          dorsal: number | null
          estado: Database["public"]["Enums"]["player_estado"]
          id: string
          nombre: string
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
          rareza: Database["public"]["Enums"]["card_rareza"]
          rating: number
          season_id: string | null
          team_id: string | null
        }
        ComputedFields: never
        Insert: {
          apellido1?: string | null
          club_player_id?: string | null
          created_at?: string
          dorsal?: number | null
          estado?: Database["public"]["Enums"]["player_estado"]
          id: string
          nombre: string
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
          rareza?: Database["public"]["Enums"]["card_rareza"]
          rating?: number
          season_id?: string | null
          team_id?: string | null
        }
        Update: {
          apellido1?: string | null
          club_player_id?: string | null
          created_at?: string
          dorsal?: number | null
          estado?: Database["public"]["Enums"]["player_estado"]
          id?: string
          nombre?: string
          posicion?: Database["public"]["Enums"]["plantilla_posicion"]
          rareza?: Database["public"]["Enums"]["card_rareza"]
          rating?: number
          season_id?: string | null
          team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_pool_club_player_id_fkey"
            columns: ["club_player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_pool_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "club_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      player_pool_positions: {
        Row: {
          created_at: string
          es_principal: boolean
          player_id: string
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          es_principal?: boolean
          player_id: string
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
        }
        Update: {
          created_at?: string
          es_principal?: boolean
          player_id?: string
          posicion?: Database["public"]["Enums"]["plantilla_posicion"]
        }
        Relationships: [
          {
            foreignKeyName: "player_pool_positions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      player_usage: {
        Row: {
          player_id: string
          user_id: string
          usos_gastados: number
        }
        ComputedFields: never
        Insert: {
          player_id: string
          user_id: string
          usos_gastados?: number
        }
        Update: {
          player_id?: string
          user_id?: string
          usos_gastados?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_usage_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      prediccion_recompensas: {
        Row: {
          aciertos: number
          cartas: string[]
          created_at: string
          id: string
          jornada_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aciertos?: number
          cartas?: string[]
          created_at?: string
          id?: string
          jornada_id: string
          user_id: string
        }
        Update: {
          aciertos?: number
          cartas?: string[]
          created_at?: string
          id?: string
          jornada_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prediccion_recompensas_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
        ]
      }
      predicciones: {
        Row: {
          central: string | null
          created_at: string
          entrenador: string | null
          extremo_der: string | null
          extremo_izq: string | null
          id: string
          jornada_id: string
          lateral_der: string | null
          lateral_izq: string | null
          pivote: string | null
          portero: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          central?: string | null
          created_at?: string
          entrenador?: string | null
          extremo_der?: string | null
          extremo_izq?: string | null
          id?: string
          jornada_id: string
          lateral_der?: string | null
          lateral_izq?: string | null
          pivote?: string | null
          portero?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          central?: string | null
          created_at?: string
          entrenador?: string | null
          extremo_der?: string | null
          extremo_izq?: string | null
          id?: string
          jornada_id?: string
          lateral_der?: string | null
          lateral_izq?: string | null
          pivote?: string | null
          portero?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "predicciones_central_fkey"
            columns: ["central"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_entrenador_fkey"
            columns: ["entrenador"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_extremo_der_fkey"
            columns: ["extremo_der"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_extremo_izq_fkey"
            columns: ["extremo_izq"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_lateral_der_fkey"
            columns: ["lateral_der"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_lateral_izq_fkey"
            columns: ["lateral_izq"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_pivote_fkey"
            columns: ["pivote"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "predicciones_portero_fkey"
            columns: ["portero"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          apellido: string | null
          banner: string | null
          created_at: string
          display_name: string | null
          dni: string
          id: string
          nombre: string | null
          tutorial_visto: boolean
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          apellido?: string | null
          banner?: string | null
          created_at?: string
          display_name?: string | null
          dni: string
          id: string
          nombre?: string | null
          tutorial_visto?: boolean
          updated_at?: string
          username?: string | null
        }
        Update: {
          apellido?: string | null
          banner?: string | null
          created_at?: string
          display_name?: string | null
          dni?: string
          id?: string
          nombre?: string | null
          tutorial_visto?: boolean
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      user_card_history: {
        Row: {
          first_at: string
          last_at: string
          player_id: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_at?: string
          last_at?: string
          player_id: string
          total?: number
          user_id: string
        }
        Update: {
          first_at?: string
          last_at?: string
          player_id?: string
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_card_history_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      user_logros: {
        Row: {
          conseguido_at: string
          logro_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conseguido_at?: string
          logro_id: string
          user_id: string
        }
        Update: {
          conseguido_at?: string
          logro_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_logros_logro_id_fkey"
            columns: ["logro_id"]
            isOneToOne: false
            referencedRelation: "logros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_logros_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_misiones: {
        Row: {
          claimed_at: string
          mision_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          mision_id: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          mision_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_misiones_mision_id_fkey"
            columns: ["mision_id"]
            isOneToOne: false
            referencedRelation: "misiones"
            referencedColumns: ["id"]
          },
        ]
      }
      user_players: {
        Row: {
          id: string
          obtained_at: string
          player_id: string
          user_id: string
          usos: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          obtained_at?: string
          player_id: string
          user_id: string
          usos?: number
        }
        Update: {
          id?: string
          obtained_at?: string
          player_id?: string
          user_id?: string
          usos?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "player_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_wallet: {
        Row: {
          mision_starts: NonNullable<Json>
          sobres: number
          sobres_inocente: number
          sobres_olentzero: number
          sobres_premium: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          mision_starts?: NonNullable<Json>
          sobres?: number
          sobres_inocente?: number
          sobres_olentzero?: number
          sobres_premium?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          mision_starts?: NonNullable<Json>
          sobres?: number
          sobres_inocente?: number
          sobres_olentzero?: number
          sobres_premium?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      club_player_match_points: {
        Row: {
          match_id: string | null
          player_id: string | null
          puntos: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "club_match_actions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "club_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_match_actions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "club_players"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_activate_legacy: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_activate_season: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_close_season: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_create_mission_code: { Args: { _codigo: string }; Returns: string }
      admin_delete_logro: { Args: { _id: string }; Returns: undefined }
      admin_delete_mision: { Args: { _id: string }; Returns: undefined }
      admin_get_sobre_config: {
        Args: Record<PropertyKey, never>
        Returns: {
          pct_legendario: number
          pct_normal: number
          pct_raro: number
        }[]
      }
      admin_list_mission_codes: {
        Args: Record<PropertyKey, never>
        Returns: {
          caduca_at: string
          codigo_qr: string
          id: string
        }[]
      }
      admin_list_scheduled_mission_codes: {
        Args: Record<PropertyKey, never>
        Returns: {
          activa_desde: string
          caduca_at: string
          codigo_qr: string
          id: string
          match_id: string
        }[]
      }
      admin_prepare_next_season: { Args: { _nombre: string }; Returns: string }
      admin_save_logro: {
        Args: {
          _descripcion_es: string
          _descripcion_eu: string
          _meta: number
          _team_id: string
          _tipo: string
          _titulo_es: string
          _titulo_eu: string
        }
        Returns: string
      }
      admin_save_mision: {
        Args: {
          _activa: boolean
          _descripcion: string
          _enlace: string
          _id: string
          _nombre: string
          _recompensa: number
          _semanal: boolean
        }
        Returns: string
      }
      admin_save_player: {
        Args: {
          _activo: boolean
          _alias: string
          _anio_nacimiento: number
          _apellido1: string
          _apellido2: string
          _dorsal: number
          _es_entrenador: boolean
          _estado: Database["public"]["Enums"]["player_estado"]
          _id: string
          _nombre: string
          _positions: string[]
          _principal: string
          _sexo: Database["public"]["Enums"]["club_sexo"]
          _team_ids: string[]
        }
        Returns: string
      }
      admin_save_sobre_config: {
        Args: { _legendario: number; _normal: number; _raro: number }
        Returns: undefined
      }
      admin_schedule_mission_code: {
        Args: { _codigo: string; _inicio_local: string; _match_id: string }
        Returns: string
      }
      admin_set_inscription: {
        Args: {
          _baja: boolean
          _nombre_mostrado?: string
          _player_id: string
          _season_id: string
          _team_id: string
        }
        Returns: undefined
      }
      auth_rate_check: {
        Args: { _bucket: string; _max: number; _window_seconds: number }
        Returns: boolean
      }
      auth_rate_clear: { Args: { _bucket: string }; Returns: undefined }
      check_cron_token: {
        Args: { _nombre: string; _token: string }
        Returns: boolean
      }
      claim_mision: { Args: { _mision_id: string }; Returns: number }
      claim_qr: { Args: { _codigo: string }; Returns: number }
      close_jornada: { Args: { _jornada_id: string }; Returns: undefined }
      dni_exists: { Args: { _dni: string }; Returns: boolean }
      effective_lineup_players: {
        Args: Record<PropertyKey, never>
        Returns: {
          jornada_id: string
          numero: number
          player_id: string
          user_id: string
        }[]
      }
      email_for_dni: { Args: { _dni: string }; Returns: string }
      email_for_username: { Args: { _username: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      legacy_enabled: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_tutorial_visto: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      my_logros: {
        Args: Record<PropertyKey, never>
        Returns: {
          conseguido: boolean
          id: string
          meta: number
          progreso: number
        }[]
      }
      open_sobre: {
        Args: { _tipo?: string }
        Returns: {
          p_id: string
          p_nombre: string
          p_posicion: Database["public"]["Enums"]["plantilla_posicion"]
          p_rareza: Database["public"]["Enums"]["card_rareza"]
          p_rating: number
        }[]
      }
      player_availability_history: {
        Args: { _club_player_id: string }
        Returns: {
          estado: Database["public"]["Enums"]["player_estado"]
          numero: number
        }[]
      }
      ranking_user_lineup: {
        Args: { _jornada?: number; _user_id: string }
        Returns: {
          jornada: number
          nombre: string
          player_id: string
          posicion: Database["public"]["Enums"]["plantilla_posicion"]
          puntos: number
          rareza: Database["public"]["Enums"]["card_rareza"]
        }[]
      }
      recalc_player_stats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      season_history: {
        Args: { _season_id: string }
        Returns: {
          categoria: Database["public"]["Enums"]["club_categoria"]
          club_player_id: string
          dorsal: number
          es_entrenador: boolean
          jornada: number
          nombre: string
          puntos: number
          sexo: Database["public"]["Enums"]["club_sexo"]
          team_id: string
          team_nombre: string
        }[]
      }
      season_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          estado: string
          id: string
          is_active: boolean
          nombre: string
        }[]
      }
      season_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_estado: string
          active_id: string
          active_nombre: string
          can_activate: boolean
          can_close: boolean
          draft_id: string
          draft_nombre: string
          ultima_cerrada: boolean
          ultima_jornada: number
        }[]
      }
      set_banner: { Args: { _id?: string }; Returns: undefined }
      set_player_activo: {
        Args: { _activo: boolean; _player_id: string }
        Returns: undefined
      }
      set_player_estado: {
        Args: {
          _club_player_id: string
          _estado: Database["public"]["Enums"]["player_estado"]
        }
        Returns: undefined
      }
      start_mision: { Args: { _mision_id: string }; Returns: undefined }
      tramo_pct_pts: { Args: { _pct: number; _tramos: Json }; Returns: number }
      tramo_pts: { Args: { _n: number; _tramos: Json }; Returns: number }
      user_banners: {
        Args: Record<PropertyKey, never>
        Returns: {
          banner: string
          user_id: string
        }[]
      }
      user_ranking: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          jornadas: number
          puntos: number
          user_id: string
          username: string
        }[]
      }
      user_ranking_by_jornada: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          jornada: number
          puntos: number
          user_id: string
          username: string
        }[]
      }
      user_ranking_fichas: {
        Args: Record<PropertyKey, never>
        Returns: {
          fichas: number
          jornada: number
          user_id: string
        }[]
      }
      username_exists: { Args: { _username: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user" | "manager" | "super_admin" | "admin_misiones"
      card_rareza: "normal" | "raro" | "legendario" | "legacy"
      club_categoria: "cadete" | "juvenil" | "senior"
      club_sexo: "masculino" | "femenino"
      plantilla_posicion:
        | "portero"
        | "extremo_izq"
        | "extremo_der"
        | "lateral_izq"
        | "lateral_der"
        | "central"
        | "pivote"
        | "entrenador"
      player_estado: "disponible" | "dudoso" | "no_disponible"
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
  public: {
    Enums: {
      app_role: ["admin", "user", "manager", "super_admin", "admin_misiones"],
      card_rareza: ["normal", "raro", "legendario", "legacy"],
      club_categoria: ["cadete", "juvenil", "senior"],
      club_sexo: ["masculino", "femenino"],
      plantilla_posicion: [
        "portero",
        "extremo_izq",
        "extremo_der",
        "lateral_izq",
        "lateral_der",
        "central",
        "pivote",
        "entrenador",
      ],
      player_estado: ["disponible", "dudoso", "no_disponible"],
    },
  },
} as const
