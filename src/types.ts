export interface CollageItem {
  type: 'image' | 'doodle';
  index?: number; 
  emoji?: string; // backwards compatibility
  doodleName?: 'star' | 'sparkle' | 'heart' | 'swirl' | 'flower' | 'arrow' | 'scribble';
  color?: string;
  x: number;
  y: number;
  width?: number; // for grid-style layouts
  height?: number; // for grid-style layouts
  rotation: number;
  scale: number;
  zIndex: number;
}

export interface CollageLayout {
  layoutStyle?: 'grid' | 'polaroid' | 'scrapbook';
  backgroundColor: string;
  theme: string;
  items: CollageItem[];
}

export interface CollageDocument {
  id?: string;
  userId: string;
  title: string;
  createdAt: number;
  layout: CollageLayout;
  images: string[];
}
