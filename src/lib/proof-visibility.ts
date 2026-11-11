export const proofVisibilities = ["private", "followers", "public"] as const;

export type ProofVisibility = (typeof proofVisibilities)[number];

export function canViewProof(
  viewerId: string | null,
  ownerId: string,
  visibility: ProofVisibility,
  isFollower: boolean,
) {
  if (!viewerId) return false;
  if (viewerId === ownerId) return true;
  if (visibility === "public") return true;
  return visibility === "followers" && isFollower;
}
