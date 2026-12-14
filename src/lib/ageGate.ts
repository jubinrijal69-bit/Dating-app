import type { DatingProfile } from '../types/dating';

export const MINIMUM_ADULT_AGE = 18;
export const MAXIMUM_AGE = 120;

export function calculateAgeFromBirthDate(birthDateStr: string, referenceDate = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDateStr.trim());
  if (!match) return -1;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const birthDate = new Date(Date.UTC(year, month - 1, day));
  if (
    birthDate.getUTCFullYear() !== year ||
    birthDate.getUTCMonth() !== month - 1 ||
    birthDate.getUTCDate() !== day
  ) {
    return -1;
  }

  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();

  let age = currentYear - year;
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }
  return age;
}

export interface AgeVerificationResult {
  valid: boolean;
  age: number;
  reason?: string;
}

export function verifyAdultAge(birthDateStr: string, referenceDate = new Date()): AgeVerificationResult {
  if (!birthDateStr.trim()) {
    return { valid: false, age: -1, reason: 'Please enter your date of birth.' };
  }

  const age = calculateAgeFromBirthDate(birthDateStr, referenceDate);
  if (age < 0) {
    return { valid: false, age: -1, reason: 'Please enter a valid calendar date.' };
  }
  if (age < MINIMUM_ADULT_AGE) {
    return {
      valid: false,
      age,
      reason: 'Folio & Frame is strictly restricted to adults 18 and older.',
    };
  }
  if (age > MAXIMUM_AGE) {
    return {
      valid: false,
      age,
      reason: 'Please enter a realistic birth year.',
    };
  }
  return { valid: true, age };
}

export function isVerifiedAdultProfile(profile: DatingProfile | null | undefined): boolean {
  if (!profile) return false;
  return profile.isAdultConfirmed === true && Number.isInteger(profile.age) && profile.age >= MINIMUM_ADULT_AGE;
}

export function filterVerifiedAdultProfiles(profiles: DatingProfile[]): DatingProfile[] {
  return profiles.filter(isVerifiedAdultProfile);
}
