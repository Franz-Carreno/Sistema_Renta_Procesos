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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      alquileres: {
        Row: {
          created_at: string | null
          estado_alquiler: string
          estado_pago: string
          fecha_hora_fin_estimada: string
          fecha_hora_fin_real: string | null
          fecha_hora_inicio: string
          id_alquiler: string
          id_promocion_aplicada: string | null
          id_turista: string
          metodo_pago: string | null
          monto_total: number
          notas: string | null
        }
        Insert: {
          created_at?: string | null
          estado_alquiler?: string
          estado_pago?: string
          fecha_hora_fin_estimada: string
          fecha_hora_fin_real?: string | null
          fecha_hora_inicio?: string
          id_alquiler?: string
          id_promocion_aplicada?: string | null
          id_turista: string
          metodo_pago?: string | null
          monto_total?: number
          notas?: string | null
        }
        Update: {
          created_at?: string | null
          estado_alquiler?: string
          estado_pago?: string
          fecha_hora_fin_estimada?: string
          fecha_hora_fin_real?: string | null
          fecha_hora_inicio?: string
          id_alquiler?: string
          id_promocion_aplicada?: string | null
          id_turista?: string
          metodo_pago?: string | null
          monto_total?: number
          notas?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alquileres_id_promocion_aplicada_fkey"
            columns: ["id_promocion_aplicada"]
            isOneToOne: false
            referencedRelation: "promociones"
            referencedColumns: ["id_promocion"]
          },
          {
            foreignKeyName: "alquileres_id_turista_fkey"
            columns: ["id_turista"]
            isOneToOne: false
            referencedRelation: "turistas"
            referencedColumns: ["id_turista"]
          },
        ]
      }
      categorias: {
        Row: {
          created_at: string | null
          descripcion: string | null
          id_categoria: string
          imagen_url: string | null
          nombre: string
          tarifa_hora: number
        }
        Insert: {
          created_at?: string | null
          descripcion?: string | null
          id_categoria?: string
          imagen_url?: string | null
          nombre: string
          tarifa_hora?: number
        }
        Update: {
          created_at?: string | null
          descripcion?: string | null
          id_categoria?: string
          imagen_url?: string | null
          nombre?: string
          tarifa_hora?: number
        }
        Relationships: []
      }
      detalle_alquileres: {
        Row: {
          created_at: string | null
          horas_alquiladas: number
          id_alquiler: string
          id_detalle: string
          id_recurso: string
          precio_por_hora: number
          subtotal: number
        }
        Insert: {
          created_at?: string | null
          horas_alquiladas: number
          id_alquiler: string
          id_detalle?: string
          id_recurso: string
          precio_por_hora: number
          subtotal: number
        }
        Update: {
          created_at?: string | null
          horas_alquiladas?: number
          id_alquiler?: string
          id_detalle?: string
          id_recurso?: string
          precio_por_hora?: number
          subtotal?: number
        }
        Relationships: [
          {
            foreignKeyName: "detalle_alquileres_id_alquiler_fkey"
            columns: ["id_alquiler"]
            isOneToOne: false
            referencedRelation: "alquileres"
            referencedColumns: ["id_alquiler"]
          },
          {
            foreignKeyName: "detalle_alquileres_id_recurso_fkey"
            columns: ["id_recurso"]
            isOneToOne: false
            referencedRelation: "recursos"
            referencedColumns: ["id_recurso"]
          },
        ]
      }
      empleados: {
        Row: {
          apellidos: string
          created_at: string | null
          email: string
          id_empleado: string
          nombres: string
          num_documento: string
          telefono: string | null
          user_id: string
        }
        Insert: {
          apellidos: string
          created_at?: string | null
          email: string
          id_empleado?: string
          nombres: string
          num_documento: string
          telefono?: string | null
          user_id: string
        }
        Update: {
          apellidos?: string
          created_at?: string | null
          email?: string
          id_empleado?: string
          nombres?: string
          num_documento?: string
          telefono?: string | null
          user_id?: string
        }
        Relationships: []
      }
      promociones: {
        Row: {
          activo: boolean | null
          created_at: string | null
          descripcion: string | null
          fecha_fin: string | null
          fecha_inicio: string | null
          id_promocion: string
          nombre: string
          porcentaje_descuento: number
        }
        Insert: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id_promocion?: string
          nombre: string
          porcentaje_descuento: number
        }
        Update: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id_promocion?: string
          nombre?: string
          porcentaje_descuento?: number
        }
        Relationships: []
      }
      recursos: {
        Row: {
          codigo_identificacion: string
          created_at: string | null
          descripcion: string | null
          estado: string
          id_categoria: string | null
          id_recurso: string
          imagen_url: string | null
          nombre: string
          tarifa_hora_override: number | null
          ubicacion: string | null
          updated_at: string | null
        }
        Insert: {
          codigo_identificacion: string
          created_at?: string | null
          descripcion?: string | null
          estado?: string
          id_categoria?: string | null
          id_recurso?: string
          imagen_url?: string | null
          nombre: string
          tarifa_hora_override?: number | null
          ubicacion?: string | null
          updated_at?: string | null
        }
        Update: {
          codigo_identificacion?: string
          created_at?: string | null
          descripcion?: string | null
          estado?: string
          id_categoria?: string | null
          id_recurso?: string
          imagen_url?: string | null
          nombre?: string
          tarifa_hora_override?: number | null
          ubicacion?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recursos_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id_categoria"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string | null
          id_rol: string
          nombre_rol: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          created_at?: string | null
          id_rol?: string
          nombre_rol: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string | null
          id_rol?: string
          nombre_rol?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      turistas: {
        Row: {
          apellidos: string
          created_at: string | null
          email: string
          id_turista: string
          nacionalidad: string
          nombres: string
          num_documento: string
          telefono: string | null
          tipo_documento: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          apellidos: string
          created_at?: string | null
          email: string
          id_turista?: string
          nacionalidad?: string
          nombres: string
          num_documento: string
          telefono?: string | null
          tipo_documento?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          apellidos?: string
          created_at?: string | null
          email?: string
          id_turista?: string
          nacionalidad?: string
          nombres?: string
          num_documento?: string
          telefono?: string | null
          tipo_documento?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "empleado" | "turista"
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
      app_role: ["admin", "empleado", "turista"],
    },
  },
} as const
