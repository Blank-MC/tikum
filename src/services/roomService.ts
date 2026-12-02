import type { Json } from '@/types/database';
import type {
  Room,
  RoomCategory,
  Participant,
  VenueCandidate,
  Vote,
  TravelMode,
} from '@/types/database';
import type { ScoredVenue } from '@/services/midpointService';
import { supabase } from '@/lib/supabase';

export interface CreateRoomInput {
  title: string;
  category: RoomCategory;
  travelMode: TravelMode;
  displayName: string;
  avatarColor: string;
}

export async function createRoom(input: CreateRoomInput): Promise<Room> {
  const { data, error } = await supabase.rpc('create_room', {
    p_title: input.title.trim(),
    p_category: input.category,
    p_travel_mode: input.travelMode,
    p_display_name: input.displayName.trim(),
    p_avatar_color: input.avatarColor,
  });

  if (error) throw error;
  if (!data) throw new Error('create_room_failed');
  return data;
}

export async function joinRoom(
  code: string,
  displayName: string,
  avatarColor: string,
): Promise<Room> {
  const { data, error } = await supabase.rpc('join_room', {
    p_code: code.trim().toUpperCase(),
    p_display_name: displayName.trim(),
    p_avatar_color: avatarColor,
  });

  if (error) throw error;
  if (!data) throw new Error('room_not_found');
  return data;
}

export async function getRoomByCode(code: string): Promise<Room> {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code.trim().toUpperCase())
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('room_not_found');
  return data;
}

export async function listParticipants(roomId: string): Promise<Participant[]> {
  const { data, error } = await supabase
    .from('participants')
    .select('*')
    .eq('room_id', roomId)
    .order('updated_at', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function listVenues(roomId: string): Promise<VenueCandidate[]> {
  const { data, error } = await supabase
    .from('venue_candidates')
    .select('*')
    .eq('room_id', roomId)
    .order('rank', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function listVotes(roomId: string): Promise<Vote[]> {
  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function updateParticipantLocation(input: {
  participantId: string;
  lat: number;
  lng: number;
  label: string;
}): Promise<Participant> {
  const { data, error } = await supabase
    .from('participants')
    .update({
      lat: input.lat,
      lng: input.lng,
      location_label: input.label,
      is_ready: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.participantId)
    .select('*')
    .single();

  if (error) throw error;
  if (!data) throw new Error('participant_update_failed');
  return data;
}

export async function setParticipantReady(
  participantId: string,
  isReady: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('participants')
    .update({ is_ready: isReady, updated_at: new Date().toISOString() })
    .eq('id', participantId);

  if (error) throw error;
}

export async function publishMidpoint(
  roomId: string,
  venues: ScoredVenue[],
): Promise<void> {
  const payload = venues.map((venue) => ({
    osm_id: venue.osmId,
    name: venue.name,
    category: venue.category,
    address: venue.address,
    lat: venue.lat,
    lng: venue.lng,
    fairness_score: venue.fairnessScore,
    mean_duration: venue.meanDuration,
    std_dev: venue.stdDev,
    travel_times: venue.travelTimes,
    rank: venue.rank,
  }));

  const { error } = await supabase.rpc('publish_midpoint', {
    p_room_id: roomId,
    p_venues: payload as unknown as Json,
  });

  if (error) throw error;
}

export async function castVote(input: {
  roomId: string;
  participantId: string;
  venueId: string;
}): Promise<Vote> {
  const { data, error } = await supabase
    .from('votes')
    .upsert(
      {
        room_id: input.roomId,
        participant_id: input.participantId,
        venue_id: input.venueId,
      },
      { onConflict: 'room_id,participant_id' },
    )
    .select('*')
    .single();

  if (error) throw error;
  if (!data) throw new Error('vote_failed');
  return data;
}

export async function finalizeRoom(
  roomId: string,
  venueId: string,
): Promise<Room> {
  const { data, error } = await supabase
    .from('rooms')
    .update({
      status: 'decided',
      selected_venue_id: venueId,
    })
    .eq('id', roomId)
    .select('*')
    .single();

  if (error) throw error;
  if (!data) throw new Error('finalize_room_failed');
  return data;
}

export async function leaveRoom(participantId: string): Promise<void> {
  const { error } = await supabase
    .from('participants')
    .delete()
    .eq('id', participantId);

  if (error) throw error;
}
