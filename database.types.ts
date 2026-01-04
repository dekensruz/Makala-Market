export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      shops: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string
          is_premium: boolean
          logo_url: string | null
          location: string | null
          created_at: string | null
          whatsapp_number: string | null
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description: string
          is_premium?: boolean
          logo_url?: string | null
          location?: string | null
          created_at?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string
          is_premium?: boolean
          logo_url?: string | null
          location?: string | null
          created_at?: string | null
          whatsapp_number?: string | null
        }
      }
      products: {
        Row: {
          id: string
          created_at: string | null
          name: string
          description: string
          price: number
          quantity: number
          image_url: string
          shop_id: string
          user_id: string
        }
        Insert: {
          id?: string
          created_at?: string | null
          name: string
          description: string
          price: number
          quantity: number
          image_url: string
          shop_id: string
          user_id: string
        }
        Update: {
          id?: string
          created_at?: string | null
          name?: string
          description?: string
          price?: number
          quantity?: number
          image_url?: string
          shop_id?: string
          user_id?: string
        }
      }
      orders: {
        Row: {
          id: string
          created_at: string
          user_id: string
          shop_id: string
          total_price: number
          status: string
          customer_name: string | null
          customer_phone: string | null
          delivery_address: string | null
          delivery_location: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          user_id: string
          shop_id: string
          total_price: number
          status?: string
          customer_name?: string | null
          customer_phone?: string | null
          delivery_address?: string | null
          delivery_location?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string
          shop_id?: string
          total_price?: number
          status?: string
          customer_name?: string | null
          customer_phone?: string | null
          delivery_address?: string | null
          delivery_location?: string | null
        }
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          quantity: number
          price: number
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          quantity: number
          price: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          price?: number
        }
      }
      profiles: {
          Row: {
            id: string;
            email: string | null;
            role: 'user' | 'admin';
            updated_at: string | null;
          }
          Insert: {
             id: string;
             email?: string | null;
             role?: 'user' | 'admin';
             updated_at?: string | null
          }
          Update: {
             id?: string;
             email?: string | null;
             role?: 'user' | 'admin';
             updated_at?: string | null
          }
      }
      premium_requests: {
        Row: {
          id: string
          user_id: string
          shop_id: string
          status: 'en attente' | 'approuvée' | 'rejetée'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          shop_id: string
          status?: 'en attente' | 'approuvée' | 'rejetée'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          shop_id?: string
          status?: 'en attente' | 'approuvée' | 'rejetée'
          created_at?: string
          updated_at?: string
        }
      }
      support_messages: {
        Row: {
          id: number
          request_id: string
          sender_id: string
          content: string | null
          image_url: string | null
          created_at: string
        }
        Insert: {
          id?: number
          request_id: string
          sender_id: string
          content?: string | null
          image_url?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          request_id?: string
          sender_id?: string
          content?: string | null
          image_url?: string | null
          created_at?: string
        }
      }
      payment_instructions: {
          Row: {
              id: number;
              content: string;
          }
          Insert: {
              id?: number;
              content: string;
          }
          Update: {
              id?: number;
              content?: string;
          }
      }
      conversations: {
        Row: {
          id: string
          shop_id: string
          user_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          user_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          shop_id?: string
          user_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      conversation_messages: {
        Row: {
          id: number
          conversation_id: string
          sender_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: number
          conversation_id: string
          sender_id: string
          content: string
          created_at?: string
        }
        Update: {
          id?: number
          conversation_id?: string
          sender_id?: string
          content?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
        approve_premium_request: {
            Args: {
                request_id_to_approve: string
            }
            Returns: undefined
        }
        cancel_order: {
            Args: {
                order_id_to_cancel: string
            }
            Returns: undefined
        }
        create_order: {
            Args: {
                shop_id_param: string
                order_items_param: {
                    product_id: string;
                    quantity: number;
                    price: number;
                }[]
                customer_name_param: string
                customer_phone_param: string
                delivery_address_param: string
                delivery_location_param: string | null
            }
            Returns: string
        }
        toggle_premium_status: {
            Args: {
                p_shop_id: string;
                p_is_premium: boolean;
            }
            Returns: undefined;
        }
        delete_user_admin: {
            Args: {
                p_user_id: string;
            }
            Returns: undefined;
        }
        get_or_create_conversation: {
          Args: {
            p_shop_id: string
          }
          Returns: string
        }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}