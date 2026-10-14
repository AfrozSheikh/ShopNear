import mongoose from 'mongoose';
import { REFERRAL_EVENTS } from '../utils/referral.js';

/**
 * Daily referral counters: how many sessions started from each source, landed
 * on which public page, and what they went on to do. One document per
 * (day, event, source, medium, campaign, landing page, visitor type), bumped
 * with $inc — never one row per visit, and nothing that identifies a visitor.
 * Written by services/referralService.js, read by the admin Referral Traffic
 * report.
 */
const referralStatSchema = new mongoose.Schema(
  {
    // Calendar day in the app timezone (YYYY-MM-DD), for grouping.
    day: { type: String, required: true },
    // Start of that day, for the TTL below.
    dayDate: { type: Date, required: true },
    event: { type: String, enum: REFERRAL_EVENTS, required: true },
    source: { type: String, required: true },
    medium: { type: String, default: '' },
    campaign: { type: String, default: '' },
    // Host of an unrecognised referrer (source "other"), so new sources surface.
    otherHost: { type: String, default: '' },
    landingPath: { type: String, required: true },
    visitor: { type: String, enum: ['new', 'returning'], required: true },
    count: { type: Number, default: 0 },
  },
  { versionKey: false }
);

referralStatSchema.index(
  { day: 1, event: 1, source: 1, medium: 1, campaign: 1, otherHost: 1, landingPath: 1, visitor: 1 },
  { unique: true }
);
referralStatSchema.index({ dayDate: 1, source: 1 });
// Aggregates older than ~13 months are dropped (year-on-year still fits).
referralStatSchema.index({ dayDate: 1 }, { expireAfterSeconds: 400 * 24 * 60 * 60 });

export default mongoose.model('ReferralStat', referralStatSchema);
