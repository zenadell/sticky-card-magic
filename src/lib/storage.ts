import { supabase } from "@/integrations/supabase/client";

export interface CardData {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  bio: string;
  website: string;
  instagram: string;
  linkedin: string;
  videoUrl: string;
  cardImageUrl: string;
  mindFileUrl: string;
  capabilities: string[];
  createdAt: string;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

function rowToCard(row: any): CardData {
  return {
    id: row.id,
    name: row.name,
    title: row.title || "",
    email: row.email || "",
    phone: row.phone || "",
    bio: row.bio || "",
    website: row.website || "",
    instagram: row.instagram || "",
    linkedin: row.linkedin || "",
    videoUrl: row.video_url || "",
    cardImageUrl: row.card_image_url || "",
    mindFileUrl: row.mind_file_url || "",
    capabilities: row.capabilities || [],
    createdAt: row.created_at,
  };
}

export async function getAllCards(): Promise<CardData[]> {
  const { data, error } = await supabase.from("cards").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(rowToCard);
}

export async function getCard(id: string): Promise<CardData | undefined> {
  const { data, error } = await supabase.from("cards").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? rowToCard(data) : undefined;
}

export async function saveCard(card: CardData): Promise<void> {
  const row = {
    id: card.id,
    name: card.name,
    title: card.title,
    email: card.email,
    phone: card.phone,
    bio: card.bio,
    website: card.website,
    instagram: card.instagram,
    linkedin: card.linkedin,
    video_url: card.videoUrl,
    card_image_url: card.cardImageUrl,
    mind_file_url: card.mindFileUrl,
    capabilities: card.capabilities,
  };
  const { error } = await supabase.from("cards").upsert(row);
  if (error) throw error;
}

export async function deleteCard(id: string): Promise<void> {
  const { error } = await supabase.from("cards").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadFile(cardId: string, file: File, type: "image" | "video"): Promise<string> {
  const ext = file.name.split(".").pop() || "bin";
  const path = `${cardId}/${type}.${ext}`;
  
  const { error } = await supabase.storage.from("card-assets").upload(path, file, { upsert: true });
  if (error) throw error;
  
  const { data } = supabase.storage.from("card-assets").getPublicUrl(path);
  return data.publicUrl;
}
