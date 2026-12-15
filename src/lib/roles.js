// Permissions a normal Admin can be given by the Super Admin.
export const PERMISSIONS = [
  { key: "manage_courses", label: "Manage courses" },
  { key: "manage_teachers", label: "Manage teachers" },
  { key: "manage_timetable", label: "Manage timetable and routine" },
  { key: "manage_student_accounts", label: "Manage student portal accounts" },
  { key: "manage_notices", label: "Send and manage notices" },
  { key: "manage_requests", label: "Handle student requests" },
];

export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

export function cleanPermissions(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((p) => PERMISSION_KEYS.includes(p)))];
}

// Super Admin has every permission; Admin only the ones granted; Teacher none.
export function permissionMap(user) {
  const map = {};
  for (const key of PERMISSION_KEYS) {
    map[key] =
      user.role === "superadmin" ||
      (user.role === "admin" && (user.permissions || []).includes(key));
  }
  return map;
}

export function roleLabel(role) {
  if (role === "superadmin") return "Super Admin";
  if (role === "admin") return "Admin";
  return "Teacher";
}