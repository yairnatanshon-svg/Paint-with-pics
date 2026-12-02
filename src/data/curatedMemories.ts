import { MemoryAsset } from '../types/studio';
import coastImg from '../assets/images/memory_golden_coast_1796218803924.jpg';
import streetImg from '../assets/images/memory_rainy_street_1796218804742.jpg';
import cafeImg from '../assets/images/memory_morning_cafe_1796218805387.jpg';
import forestImg from '../assets/images/memory_autumn_forest_1796218806599.jpg';
import rooftopImg from '../assets/images/memory_rooftop_dusk_1796218806906.jpg';
import trainImg from '../assets/images/memory_vintage_train_1796218807014.jpg';

export const CURATED_MEMORIES: MemoryAsset[] = [
  {
    id: 'curated-coast',
    title: 'חוף זהוב בשקיעה',
    url: coastImg,
    source: 'curated',
    createdAt: 'אוסף השראה · 01',
    selected: true,
    aspectRatio: 4 / 3,
  },
  {
    id: 'curated-street',
    title: 'סמטת אבן אחרי הגשם',
    url: streetImg,
    source: 'curated',
    createdAt: 'אוסף השראה · 02',
    selected: true,
    aspectRatio: 4 / 3,
  },
  {
    id: 'curated-cafe',
    title: 'בוקר ליד חלון פתוח',
    url: cafeImg,
    source: 'curated',
    createdAt: 'אוסף השראה · 03',
    selected: true,
    aspectRatio: 4 / 3,
  },
  {
    id: 'curated-forest',
    title: 'שביל ביער של סתיו',
    url: forestImg,
    source: 'curated',
    createdAt: 'אוסף השראה · 04',
    selected: true,
    aspectRatio: 4 / 3,
  },
  {
    id: 'curated-rooftop',
    title: 'גגות העיר בין ערביים',
    url: rooftopImg,
    source: 'curated',
    createdAt: 'אוסף השראה · 05',
    selected: true,
    aspectRatio: 4 / 3,
  },
  {
    id: 'curated-train',
    title: 'חלון רכבת אל הגבעות',
    url: trainImg,
    source: 'curated',
    createdAt: 'אוסף השראה · 06',
    selected: true,
    aspectRatio: 4 / 3,
  },
];
