// Generated from the SQL migration using PostgreSQL. Run npm run db:types.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]
export type Database = {
  public: {
    Tables: {
      brands: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      colors: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      inventory: {
        Row: {
          product_id: string
          location_id: string
          quantity: number
        }
        Insert: {
          product_id: string
          location_id: string
          quantity?: number
        }
        Update: {
          product_id?: string
          location_id?: string
          quantity?: number
        }
        Relationships: []
      }
      locations: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      operations: {
        Row: {
          id: string
          actor_id: string
          request_key: string
          payload: Json
          result: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          actor_id: string
          request_key: string
          payload: Json
          result?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          actor_id?: string
          request_key?: string
          payload?: Json
          result?: Json | null
          created_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          quantity: number
          received: number
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          quantity: number
          received?: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          received?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          supplier_id: string
          status: string
          created_by: string
          created_at: string
          note: string
        }
        Insert: {
          id?: string
          supplier_id: string
          status?: string
          created_by: string
          created_at?: string
          note?: string
        }
        Update: {
          id?: string
          supplier_id?: string
          status?: string
          created_by?: string
          created_at?: string
          note?: string
        }
        Relationships: []
      }
      package_template_items: {
        Row: {
          template_id: string
          product_id: string
          quantity: number
        }
        Insert: {
          template_id: string
          product_id: string
          quantity: number
        }
        Update: {
          template_id?: string
          product_id?: string
          quantity?: number
        }
        Relationships: []
      }
      package_templates: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          id: string
          origin: string
          brand_id: string
          color_id: string
          size_id: string
          min_stock: number
          archived: boolean
        }
        Insert: {
          id?: string
          origin: string
          brand_id: string
          color_id: string
          size_id: string
          min_stock?: number
          archived?: boolean
        }
        Update: {
          id?: string
          origin?: string
          brand_id?: string
          color_id?: string
          size_id?: string
          min_stock?: number
          archived?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          display_name: string
          role: 'ADMINISTRADOR' | 'PROPIETARIO' | 'VENDEDOR'
          active: boolean
        }
        Insert: {
          id: string
          display_name: string
          role?: 'ADMINISTRADOR' | 'PROPIETARIO' | 'VENDEDOR'
          active?: boolean
        }
        Update: {
          id?: string
          display_name?: string
          role?: 'ADMINISTRADOR' | 'PROPIETARIO' | 'VENDEDOR'
          active?: boolean
        }
        Relationships: []
      }
      sale_items: {
        Row: {
          id: string
          sale_id: string
          product_id: string
          location_id: string
          quantity: number
        }
        Insert: {
          id?: string
          sale_id: string
          product_id: string
          location_id: string
          quantity: number
        }
        Update: {
          id?: string
          sale_id?: string
          product_id?: string
          location_id?: string
          quantity?: number
        }
        Relationships: []
      }
      sales: {
        Row: {
          id: string
          operation_id: string
          seller_id: string
          status: string
          created_at: string
          reversed_by: string | null
          reversed_at: string | null
          reversal_reason: string | null
        }
        Insert: {
          id?: string
          operation_id: string
          seller_id: string
          status?: string
          created_at?: string
          reversed_by?: string | null
          reversed_at?: string | null
          reversal_reason?: string | null
        }
        Update: {
          id?: string
          operation_id?: string
          seller_id?: string
          status?: string
          created_at?: string
          reversed_by?: string | null
          reversed_at?: string | null
          reversal_reason?: string | null
        }
        Relationships: []
      }
      settings: {
        Row: {
          id: boolean
          max_size_distance: number
        }
        Insert: {
          id?: boolean
          max_size_distance?: number
        }
        Update: {
          id?: boolean
          max_size_distance?: number
        }
        Relationships: []
      }
      sizes: {
        Row: {
          id: string
          system: string
          label: string
          numeric_value: number | null
        }
        Insert: {
          id?: string
          system: string
          label: string
          numeric_value?: number | null
        }
        Update: {
          id?: string
          system?: string
          label?: string
          numeric_value?: number | null
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          id: string
          operation_id: string
          product_id: string
          location_id: string
          delta: number
          kind: string
          actor_id: string
          created_at: string
          sale_item_id: string | null
          order_item_id: string | null
          reason: string
        }
        Insert: {
          id?: string
          operation_id: string
          product_id: string
          location_id: string
          delta: number
          kind: string
          actor_id: string
          created_at?: string
          sale_item_id?: string | null
          order_item_id?: string | null
          reason?: string
        }
        Update: {
          id?: string
          operation_id?: string
          product_id?: string
          location_id?: string
          delta?: number
          kind?: string
          actor_id?: string
          created_at?: string
          sale_item_id?: string | null
          order_item_id?: string | null
          reason?: string
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          id: string
          name: string
          contact: string
          archived: boolean
        }
        Insert: {
          id?: string
          name: string
          contact?: string
          archived?: boolean
        }
        Update: {
          id?: string
          name?: string
          contact?: string
          archived?: boolean
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      execute_operation: { Args: { p_key: string; p_payload: Json }; Returns: Json }
      manage: { Args: { p_key: string; p_payload: Json }; Returns: Json }
    }
    Enums: { app_role: 'ADMINISTRADOR' | 'PROPIETARIO' | 'VENDEDOR' }
    CompositeTypes: Record<string, never>
  }
}
