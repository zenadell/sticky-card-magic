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
  capabilities: string[];
  createdAt: string;
}

const STORAGE_KEY = "ar_cards";

export function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

export function getAllCards(): CardData[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function getCard(id: string): CardData | undefined {
  return getAllCards().find((c) => c.id === id);
}

export function saveCard(card: CardData): void {
  const cards = getAllCards();
  const idx = cards.findIndex((c) => c.id === card.id);
  if (idx >= 0) cards[idx] = card;
  else cards.push(card);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

export function deleteCard(id: string): void {
  const cards = getAllCards().filter((c) => c.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
