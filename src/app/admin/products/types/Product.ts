export default interface Product {
  product_id: number;
  category_id: number;
  sku: string;
  handle: string;
  base_name: string;
  base_description: string;
  base_price: string;
  sale_price: string | null;
  theme_color: string;
  theme_name: string;
  theme: { color: string; name: string };
  isactive: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
  seo: { title: string; description: string; keywords: string };
  translations: Array<{
    translation_id: number;
    language_id: number;
    name: string;
    description: string;
    meta_title?: string;
    meta_description?: string;
  }>;
  sizes: Array<{
    size_id: number;
    size_tbl_id: number;
    size_lebel_text: string;
    quantity: number;
    translations: Array<any>;
  }>;
  variants: Array<{
    variant_id: number;
    sku: string;
    color: string;
    size: string | null;
    stock_quantity: number;
    price_modifier: string;
    material: string | null;
    inventory: { on_hand: number; reserved: number };
    swatch: { hex_code: string; image_url: string; label: string };
  }>;
  images: Array<{
    image_id: number;
    image_url: string;
    alt_text: string;
    is_primary: number;
    variant_id: number | null;
  }>;
  faqs: Array<any>;
  category: { id: number; name: string };
  category_name?: string;
  created_at?: string;
  updated_at?: string;
}