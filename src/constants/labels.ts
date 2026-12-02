import type { IoniconName } from '@/components/ui/icon';
import type {
  RoomCategory,
  TravelMode,
  VenueCategory,
} from '@/types/database';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  icon: IoniconName;
}

export const ROOM_CATEGORY_OPTIONS: readonly SelectOption<RoomCategory>[] = [
  { value: 'cafe', label: 'Kafe', icon: 'cafe-outline' },
  { value: 'restaurant', label: 'Resto', icon: 'restaurant-outline' },
  { value: 'mall', label: 'Mal', icon: 'business-outline' },
  { value: 'park', label: 'Taman', icon: 'leaf-outline' },
  { value: 'all', label: 'Semua', icon: 'apps-outline' },
];

export const TRAVEL_MODE_OPTIONS: readonly SelectOption<TravelMode>[] = [
  { value: 'driving', label: 'Mobil', icon: 'car-outline' },
  { value: 'bike', label: 'Motor', icon: 'bicycle-outline' },
  { value: 'foot', label: 'Jalan Kaki', icon: 'walk-outline' },
];

export const VENUE_CATEGORY_LABELS: Record<VenueCategory, string> = {
  cafe: 'Kafe',
  restaurant: 'Resto',
  mall: 'Mal',
  park: 'Taman',
  other: 'Tempat umum',
};

export const VENUE_CATEGORY_ICONS: Record<VenueCategory, IoniconName> = {
  cafe: 'cafe-outline',
  restaurant: 'restaurant-outline',
  mall: 'business-outline',
  park: 'leaf-outline',
  other: 'location-outline',
};

export const TRAVEL_MODE_LABELS: Record<TravelMode, string> = {
  driving: 'Mobil',
  bike: 'Motor',
  foot: 'Jalan Kaki',
};

export const TRAVEL_MODE_ICONS: Record<TravelMode, IoniconName> = {
  driving: 'car-outline',
  bike: 'bicycle-outline',
  foot: 'walk-outline',
};
