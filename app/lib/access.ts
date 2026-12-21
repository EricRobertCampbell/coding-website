export type Role = "admin" | "teacher" | "public";
export type Visibility = "private" | "public";

export function canStudyStack({
  visibility,
  ownerId,
  userId,
  role,
  assignedClassIds,
  userClassIds,
}: {
  visibility: Visibility;
  ownerId: string;
  userId: string;
  role: Role;
  assignedClassIds: string[];
  userClassIds: string[];
}) {
  if (role === "admin" || ownerId === userId || visibility === "public") {
    return true;
  }
  return assignedClassIds.some((classId) => userClassIds.includes(classId));
}

export function canManageClass({
  role,
  userId,
  teacherId,
}: {
  role: Role;
  userId: string;
  teacherId: string;
}) {
  return role === "admin" || (role === "teacher" && userId === teacherId);
}

export function canOpenAdmin(role: Role) {
  return role === "admin";
}

export function canToggleStagesOnly(role: Role) {
  return role === "public";
}

export function canEditStack({
  ownerId,
  userId,
  role,
}: {
  ownerId: string;
  userId: string;
  role: Role;
}) {
  return role === "admin" || ownerId === userId;
}
