export interface Product {
  id: string;
  created_at?: string;
  name: string;
  description: string;
  price: number;
  quantity: number;
  image_url: string;
  shop_id: string;
  user_id: string;
}

export interface OrderItem {
    id: string;
    order_id: string;
    product_id: string;
    quantity: number;
    price: number;
    products?: Pick<Product, 'name' | 'image_url'>; // Joined product data
}

export interface Order {
    id: string;
    created_at: string;
    user_id: string;
    shop_id: string;
    total_price: number;
    status: string; // 'En attente', 'Confirmée', 'Expédiée', 'Livrée', 'Annulée'
    customer_name?: string;
    customer_phone?: string;
    delivery_address?: string;
    delivery_location?: string; // "lat,lng"
    order_items: OrderItem[];
    shops?: Pick<Shop, 'id' | 'name' | 'logo_url' | 'is_premium' | 'whatsapp_number'> | null; // Joined shop data
}

export interface Shop {
  id: string;
  user_id: string;
  name: string;
  description: string;
  is_premium: boolean;
  logo_url?: string;
  location?: string;
  whatsapp_number?: string | null;
  products?: Product[];
}

export interface ChatMessage {
    id: number;
    text: string;
    sender: 'user' | 'ai' | 'system';
}

export interface CartItem {
    product: Product;
    quantity: number;
}

export interface Profile {
  id:string;
  email?: string | null;
  role: 'user' | 'admin';
  updated_at?: string;
  // This allows us to join the user's shop info in the admin user list.
  shops?: Pick<Shop, 'id' | 'name' | 'is_premium'>[] | null;
}


export interface PremiumRequest {
    id: string;
    user_id: string;
    shop_id: string;
    status: 'en attente' | 'approuvée' | 'rejetée';
    created_at: string;
    updated_at: string;
    shops: { name: string | null; logo_url: string | null; } | null;
    profiles: { email: string | null; } | null;
}

export interface SupportMessage {
    id: number;
    request_id: string;
    sender_id: string;
    content?: string;
    image_url?: string;
    created_at: string;
}

export interface Conversation {
  id: string;
  shop_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  // Joined data from queries
  profiles?: { email: string | null } | null; // Customer's profile
  shops?: { name: string, logo_url: string | null, user_id: string }; // Shop info (for customer view)
  conversation_messages?: { content: string | null, created_at: string }[]; // For last message
}

export interface ConversationMessage {
  id: number;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}