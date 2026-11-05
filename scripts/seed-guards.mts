export type ExpectedDemoIdentity = {
  email: string;
  username: string;
};

export type DemoIdentityCandidate = ExpectedDemoIdentity & {
  id: string;
  seedDate?: string;
};

export type GuardedDeleteFilter = {
  userIds: string[];
  fixedIds: string[];
  notInFilter: string;
};

export type DemoUsername = "maya" | "sofia" | "nora" | "leo" | "dan" | "ghost";
export type DemoGender = "woman" | "man";

type DemoMedia = {
  gender: DemoGender;
  avatarAsset: string | null;
  checkinAssets: readonly [string, string];
};

export const demoMediaByUsername: Readonly<Record<DemoUsername, DemoMedia>> = {
  maya: { gender: "woman", avatarAsset: "avatar-5.jpg", checkinAssets: ["checkin-2.jpg", "checkin-4.jpg"] },
  sofia: { gender: "woman", avatarAsset: "avatar-4.jpg", checkinAssets: ["checkin-2.jpg", "checkin-4.jpg"] },
  nora: { gender: "woman", avatarAsset: null, checkinAssets: ["checkin-2.jpg", "checkin-4.jpg"] },
  leo: { gender: "man", avatarAsset: "avatar-2.jpg", checkinAssets: ["checkin-1.jpg", "checkin-3.jpg"] },
  dan: { gender: "man", avatarAsset: "avatar-1.jpg", checkinAssets: ["checkin-1.jpg", "checkin-3.jpg"] },
  ghost: { gender: "man", avatarAsset: null, checkinAssets: ["checkin-1.jpg", "checkin-3.jpg"] },
};

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function unique(values: string[]) {
  return [...new Set(values)];
}

function assertDate(value: string, label: string) {
  if (!datePattern.test(value) || Number.isNaN(Date.parse(`${value}T12:00:00Z`))) {
    throw new Error(`${label} is not a valid YYYY-MM-DD date: ${value}`);
  }
}

export function resolveVerifiedDemoUsers(
  expected: ExpectedDemoIdentity[],
  candidates: DemoIdentityCandidate[],
) {
  if (expected.length === 0) throw new Error("Refusing to continue with an empty expected demo-user set.");
  if (unique(expected.map((user) => user.email)).length !== expected.length) {
    throw new Error("Expected demo-user emails must be unique.");
  }
  if (unique(expected.map((user) => user.username)).length !== expected.length) {
    throw new Error("Expected demo-user usernames must be unique.");
  }

  const resolved = expected.map((identity) => {
    const matches = candidates.filter(
      (candidate) => candidate.email === identity.email && candidate.username === identity.username,
    );
    if (matches.length !== 1) {
      throw new Error(
        `Refusing to seed: expected exactly one user matching ${identity.email} and username ${identity.username}; found ${matches.length}.`,
      );
    }
    return matches[0];
  });

  if (resolved.length !== expected.length || unique(resolved.map((user) => user.id)).length !== expected.length) {
    throw new Error(`Refusing to seed: resolved demo-user set is not exactly the ${expected.length} expected users.`);
  }
  return resolved;
}

export function createGuardedDeleteFilter(
  requestedUserIds: string[],
  verifiedUserIds: string[],
  fixedIds: string[],
): GuardedDeleteFilter {
  const verified = unique(verifiedUserIds);
  const requested = unique(requestedUserIds);
  const fixed = unique(fixedIds);

  if (verified.length === 0) throw new Error("Refusing an unguarded delete: verified demo-user IDs are empty.");
  if (requested.length === 0) throw new Error("Refusing an unguarded delete: target user IDs are empty.");
  if (fixed.length === 0) throw new Error("Refusing an unguarded delete: fixed seed IDs are empty.");
  if (requested.some((id) => !verified.includes(id))) {
    throw new Error("Refusing delete: every target user ID must be in the verified demo-user set.");
  }

  return {
    userIds: requested,
    fixedIds: fixed,
    notInFilter: `(${fixed.join(",")})`,
  };
}

export function deriveSeedStartDate(
  storedSeedDates: Array<string | undefined>,
  existingLogDates: Array<string | undefined>,
  today: string,
) {
  assertDate(today, "Fallback date");
  const stored = unique(storedSeedDates.filter((date): date is string => Boolean(date)));
  if (stored.length > 1) throw new Error("Refusing to seed demo accounts with conflicting anchor dates.");
  if (stored.length === 1) {
    assertDate(stored[0], "Stored demo seed date");
    return stored[0];
  }

  const existing = existingLogDates.filter((date): date is string => Boolean(date));
  existing.forEach((date) => assertDate(date, "Existing demo log date"));
  return existing.sort((left, right) => left.localeCompare(right))[0] ?? today;
}

export function assertVerifiedStoragePath(path: string, userId: string, verifiedUserIds: string[]) {
  if (!verifiedUserIds.includes(userId) || !path.startsWith(`${userId}/`)) {
    throw new Error(`Refusing to remove storage object outside a verified demo-user path: ${path}`);
  }
}

export function selectDemoCheckinAsset(username: DemoUsername, checkinIndex: number) {
  if (!Number.isInteger(checkinIndex) || checkinIndex < 0) {
    throw new Error(`Check-in index must be a non-negative integer: ${checkinIndex}`);
  }
  return demoMediaByUsername[username].checkinAssets[checkinIndex % 2];
}

export function selectStaleStorageObjects(
  objectPaths: string[],
  referencedPaths: string[],
  verifiedUserIds: string[],
) {
  const verified = unique(verifiedUserIds);
  const referenced = new Set(unique(referencedPaths));
  if (verified.length === 0) throw new Error("Refusing storage cleanup: verified demo-user IDs are empty.");
  if (referenced.size === 0) throw new Error("Refusing storage cleanup: referenced check-in paths are empty.");
  for (const path of referenced) {
    if (!verified.some((userId) => path.startsWith(`${userId}/`))) {
      throw new Error(`Refusing storage cleanup: referenced path is outside verified demo-user folders: ${path}`);
    }
  }

  return unique(objectPaths).filter((path) => (
    verified.some((userId) => path.startsWith(`${userId}/`)) && !referenced.has(path)
  ));
}

export function assertOnlyVerifiedOwners(ownerIds: string[], verifiedUserIds: string[], label: string) {
  if (verifiedUserIds.length === 0 || ownerIds.some((id) => !verifiedUserIds.includes(id))) {
    throw new Error(`Refusing cleanup: ${label} includes a row owned by a non-demo user.`);
  }
}
