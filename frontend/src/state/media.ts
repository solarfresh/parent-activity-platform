/**
 * Combined media lookup entry (US-097, decision D06): the
 * picture and audio lookups live in their own modules
 * (mediaPictures / mediaAudio) so each consumer group depends
 * on its own piece; this module only re-exports both for
 * callers that need either kind.
 *
 * Consumer note (US-098 T03): surfaces do not resolve catalog
 * media through this entry directly — resolution goes through
 * src/services/catalogMedia; this entry serves that service
 * and state-internal use.
 */
export { pictureLabel, pictureUrl } from "@/state/mediaPictures";
export { audioUrl } from "@/state/mediaAudio";
