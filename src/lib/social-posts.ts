import type { ProofVisibility } from "@/lib/proof-visibility";

export const progressPostKinds = ["pr", "milestone", "goal"] as const;
export type ProgressPostKind = (typeof progressPostKinds)[number];

export function canViewPost(
  viewerId: string | null,
  ownerId: string,
  visibility: ProofVisibility,
  isAcceptedFollower: boolean,
) {
  if (!viewerId) return false;
  if (viewerId === ownerId) return true;
  if (visibility === "public") return true;
  return visibility === "followers" && isAcceptedFollower;
}

export function buildStandaloneCheckinInsert(input: {
  checkinDate: string;
  photoPath: string;
  visibility: ProofVisibility;
}) {
  return {
    checkin_date: input.checkinDate,
    photo_path: input.photoPath,
    visibility: input.visibility,
  };
}
