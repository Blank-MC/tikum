export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RoomStatus = 'gathering' | 'voting' | 'decided';
export type RoomCategory = 'cafe' | 'restaurant' | 'mall' | 'park' | 'all';
export type TravelMode = 'driving' | 'bike' | 'foot';
export type VenueCategory = 'cafe' | 'restaurant' | 'mall' | 'park' | 'other';

export interface TravelTimeEntry {
  duration_minutes: number;
  distance_km: number;
}

export type TravelTimes = Record<string, TravelTimeEntry>;

export type RoomRow = {
  id: string;
  code: string;
  title: string;
  category: RoomCategory;
  travel_mode: TravelMode;
  host_id: string;
  status: RoomStatus;
  selected_venue_id: string | null;
  expires_at: string;
  created_at: string;
};

export type ParticipantRow = {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  avatar_color: string;
  lat: number | null;
  lng: number | null;
  location_label: string | null;
  is_ready: boolean;
  updated_at: string;
};

export type VenueCandidateRow = {
  id: string;
  room_id: string;
  osm_id: string;
  name: string;
  category: VenueCategory;
  address: string | null;
  lat: number;
  lng: number;
  fairness_score: number;
  travel_times: TravelTimes;
  mean_duration: number | null;
  std_dev: number | null;
  rank: number;
  created_at: string;
};

export type VoteRow = {
  id: string;
  room_id: string;
  venue_id: string;
  participant_id: string;
  created_at: string;
};

export type RoomInsert = {
  id?: string;
  code: string;
  title: string;
  category?: RoomCategory;
  travel_mode?: TravelMode;
  host_id?: string;
  status?: RoomStatus;
  selected_venue_id?: string | null;
  expires_at?: string;
  created_at?: string;
};

export type RoomUpdate = {
  id?: string;
  code?: string;
  title?: string;
  category?: RoomCategory;
  travel_mode?: TravelMode;
  host_id?: string;
  status?: RoomStatus;
  selected_venue_id?: string | null;
  expires_at?: string;
  created_at?: string;
};

export type ParticipantInsert = {
  id?: string;
  room_id: string;
  user_id: string;
  display_name: string;
  avatar_color?: string;
  lat?: number | null;
  lng?: number | null;
  location_label?: string | null;
  is_ready?: boolean;
  updated_at?: string;
};

export type ParticipantUpdate = {
  id?: string;
  room_id?: string;
  user_id?: string;
  display_name?: string;
  avatar_color?: string;
  lat?: number | null;
  lng?: number | null;
  location_label?: string | null;
  is_ready?: boolean;
  updated_at?: string;
};

export type VenueCandidateInsert = {
  id?: string;
  room_id: string;
  osm_id: string;
  name: string;
  category: VenueCategory;
  address?: string | null;
  lat: number;
  lng: number;
  fairness_score?: number;
  travel_times?: TravelTimes;
  mean_duration?: number | null;
  std_dev?: number | null;
  rank?: number;
  created_at?: string;
};

export type VenueCandidateUpdate = {
  id?: string;
  room_id?: string;
  osm_id?: string;
  name?: string;
  category?: VenueCategory;
  address?: string | null;
  lat?: number;
  lng?: number;
  fairness_score?: number;
  travel_times?: TravelTimes;
  mean_duration?: number | null;
  std_dev?: number | null;
  rank?: number;
  created_at?: string;
};

export type VoteInsert = {
  id?: string;
  room_id: string;
  venue_id: string;
  participant_id: string;
  created_at?: string;
};

export type VoteUpdate = {
  id?: string;
  room_id?: string;
  venue_id?: string;
  participant_id?: string;
  created_at?: string;
};

export interface Database {
  public: {
    Tables: {
      rooms: {
        Row: RoomRow;
        Insert: RoomInsert;
        Update: RoomUpdate;
        Relationships: [];
      };
      participants: {
        Row: ParticipantRow;
        Insert: ParticipantInsert;
        Update: ParticipantUpdate;
        Relationships: [];
      };
      venue_candidates: {
        Row: VenueCandidateRow;
        Insert: VenueCandidateInsert;
        Update: VenueCandidateUpdate;
        Relationships: [];
      };
      votes: {
        Row: VoteRow;
        Insert: VoteInsert;
        Update: VoteUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_room: {
        Args: {
          p_title: string;
          p_category: string;
          p_travel_mode: string;
          p_display_name: string;
          p_avatar_color: string;
        };
        Returns: RoomRow;
      };
      join_room: {
        Args: {
          p_code: string;
          p_display_name: string;
          p_avatar_color: string;
        };
        Returns: RoomRow;
      };
      publish_midpoint: {
        Args: {
          p_room_id: string;
          p_venues: Json;
        };
        Returns: null;
      };
      delete_expired_rooms: {
        Args: {
          p_grace?: string;
        };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Room = RoomRow;
export type Participant = ParticipantRow;
export type VenueCandidate = VenueCandidateRow;
export type Vote = VoteRow;

export interface LatLng {
  lat: number;
  lng: number;
}

export type ReadyParticipant = Participant & { lat: number; lng: number };

export interface RoomBundle {
  room: Room;
  participants: Participant[];
  venues: VenueCandidate[];
  votes: Vote[];
}

export function hasLocation(
  participant: Participant,
): participant is ReadyParticipant {
  return (
    participant.is_ready &&
    typeof participant.lat === 'number' &&
    typeof participant.lng === 'number' &&
    Number.isFinite(participant.lat) &&
    Number.isFinite(participant.lng)
  );
}
