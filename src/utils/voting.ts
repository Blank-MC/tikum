import type {
  Participant,
  VenueCandidate,
  Vote,
} from '@/types/database';

export interface VenueTally {
  venue: VenueCandidate;
  votes: Vote[];
  count: number;
}

export function tallyVotes(
  venues: VenueCandidate[],
  votes: Vote[],
): VenueTally[] {
  const byVenue = new Map<string, Vote[]>();

  for (const vote of votes) {
    const current = byVenue.get(vote.venue_id) ?? [];
    current.push(vote);
    byVenue.set(vote.venue_id, current);
  }

  return venues
    .map((venue) => {
      const venueVotes = byVenue.get(venue.id) ?? [];
      return {
        venue,
        votes: venueVotes,
        count: venueVotes.length,
      };
    })
    .sort(
      (a, b) =>
        b.count - a.count ||
        b.venue.fairness_score - a.venue.fairness_score ||
        a.venue.rank - b.venue.rank,
    );
}

export function votersFor(
  tally: VenueTally,
  participants: Participant[],
): Participant[] {
  const byId = new Map(
    participants.map((participant) => [participant.id, participant]),
  );

  return tally.votes
    .map((vote) => byId.get(vote.participant_id))
    .filter((participant): participant is Participant => Boolean(participant));
}
