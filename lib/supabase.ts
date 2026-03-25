import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_KEY } from "./config";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export interface Product {
  id: number;
  الصنف: string;
  السعر: number;
  الفئه: string;
}

export async function getAllProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("المنتجات")
    .select("*")
    .order("الصنف", { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function findProduct(name: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("المنتجات")
    .select("*")
    .ilike("الصنف", `%${name}%`)
    .limit(1);
  if (error || !data || data.length === 0) return null;
  return data[0];
}
