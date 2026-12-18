import LZString from 'lz-string';
import {
  FriendShortlistPayload,
  FriendVoteResponse,
  SingleTripInvitePayload,
  TripRsvpResponse,
} from '../types';

/**
 * Abstraction layer for sharing & friend feedback (both Multi-Destination Shortlists AND Single-Trip Invites).
 * V1: UrlHashShareRepository (0 CHF, zero backend, works on GitHub Pages & Cloudflare Pages).
 * V2 (optional future upgrade): swap in SupabaseShareRepository for instant real-time sync.
 */
export interface ShareRepository {
  readonly mode: 'url-hash' | 'live-backend';
  createShareUrl(payload: FriendShortlistPayload): string;
  parseShareFromLocation(hash: string): FriendShortlistPayload | null;
  createFeedbackCode(response: FriendVoteResponse): string;
  createFeedbackUrl(response: FriendVoteResponse): string;
  parseFeedbackInput(raw: string): FriendVoteResponse | null;
  // Single-Trip Private Invite ("Hättest du Bock auf diese Reise?")
  createSingleTripInviteUrl(payload: SingleTripInvitePayload): string;
  parseSingleTripInviteFromLocation(hash: string): SingleTripInvitePayload | null;
  createRsvpCode(response: TripRsvpResponse): string;
  createRsvpUrl(response: TripRsvpResponse): string;
  parseRsvpInput(raw: string): TripRsvpResponse | null;
  createWhatsAppUrl(text: string): string;
}

const SHARE_PREFIX = '#share=';
const FEEDBACK_PREFIX = '#feedback=';
const CODE_PREFIX = 'FP-VOTE:';

const INVITE_PREFIX = '#invite=';
const RSVP_PREFIX = '#rsvp=';
const RSVP_CODE_PREFIX = 'FP-RSVP:';

function getBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://ferienplaner.app/';
  const url = new URL(window.location.href);
  url.hash = '';
  url.search = '';
  return url.toString();
}

export const urlHashShareRepository: ShareRepository = {
  mode: 'url-hash',

  createShareUrl(payload: FriendShortlistPayload): string {
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
    return `${getBaseUrl()}${SHARE_PREFIX}${compressed}`;
  },

  parseShareFromLocation(hash: string): FriendShortlistPayload | null {
    if (!hash || !hash.startsWith(SHARE_PREFIX)) return null;
    try {
      const encoded = hash.slice(SHARE_PREFIX.length);
      const json = LZString.decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      const parsed = JSON.parse(json) as FriendShortlistPayload;
      if (parsed && parsed.v === 1 && Array.isArray(parsed.options)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  createFeedbackCode(response: FriendVoteResponse): string {
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(response));
    return `${CODE_PREFIX}${compressed}`;
  },

  createFeedbackUrl(response: FriendVoteResponse): string {
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(response));
    return `${getBaseUrl()}${FEEDBACK_PREFIX}${compressed}`;
  },

  parseFeedbackInput(raw: string): FriendVoteResponse | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    let encoded: string | null = null;
    const hashIdx = trimmed.indexOf(FEEDBACK_PREFIX);
    if (hashIdx !== -1) {
      encoded = trimmed.slice(hashIdx + FEEDBACK_PREFIX.length).split(/\s/)[0];
    } else {
      const codeIdx = trimmed.indexOf(CODE_PREFIX);
      if (codeIdx !== -1) {
        encoded = trimmed.slice(codeIdx + CODE_PREFIX.length).split(/\s/)[0];
      } else {
        encoded = trimmed;
      }
    }

    if (!encoded) return null;
    try {
      const json = LZString.decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      const parsed = JSON.parse(json) as FriendVoteResponse;
      if (parsed && parsed.v === 1 && parsed.shortlistId && parsed.friendName && parsed.votes) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  createSingleTripInviteUrl(payload: SingleTripInvitePayload): string {
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
    return `${getBaseUrl()}${INVITE_PREFIX}${compressed}`;
  },

  parseSingleTripInviteFromLocation(hash: string): SingleTripInvitePayload | null {
    if (!hash || !hash.startsWith(INVITE_PREFIX)) return null;
    try {
      const encoded = hash.slice(INVITE_PREFIX.length);
      const json = LZString.decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      const parsed = JSON.parse(json) as SingleTripInvitePayload;
      if (parsed && parsed.v === 1 && parsed.tripId && parsed.destination) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  createRsvpCode(response: TripRsvpResponse): string {
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(response));
    return `${RSVP_CODE_PREFIX}${compressed}`;
  },

  createRsvpUrl(response: TripRsvpResponse): string {
    const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(response));
    return `${getBaseUrl()}${RSVP_PREFIX}${compressed}`;
  },

  parseRsvpInput(raw: string): TripRsvpResponse | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    let encoded: string | null = null;
    const hashIdx = trimmed.indexOf(RSVP_PREFIX);
    if (hashIdx !== -1) {
      encoded = trimmed.slice(hashIdx + RSVP_PREFIX.length).split(/\s/)[0];
    } else {
      const codeIdx = trimmed.indexOf(RSVP_CODE_PREFIX);
      if (codeIdx !== -1) {
        encoded = trimmed.slice(codeIdx + RSVP_CODE_PREFIX.length).split(/\s/)[0];
      } else {
        encoded = trimmed;
      }
    }

    if (!encoded) return null;
    try {
      const json = LZString.decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      const parsed = JSON.parse(json) as TripRsvpResponse;
      if (parsed && parsed.v === 1 && parsed.tripId && parsed.friendName && parsed.status) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  createWhatsAppUrl(text: string): string {
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  },
};
