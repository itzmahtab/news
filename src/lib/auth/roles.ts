export const roles = ["admin", "editor", "author"] as const;
export type Role = (typeof roles)[number];

export type Permission =
  | "post:create"
  | "post:edit-own"
  | "post:edit-any"
  | "post:publish"
  | "post:delete"
  | "category:manage"
  | "comment:moderate"
  | "media:upload"
  | "media:delete"
  | "subscriber:view"
  | "monitor:view"
  | "audit:view"
  | "user:manage"
  | "settings:manage";

const matrix: Record<Role, readonly Permission[]> = {
  admin: [
    "post:create", "post:edit-own", "post:edit-any", "post:publish", "post:delete",
    "category:manage", "comment:moderate", "media:upload", "media:delete",
    "subscriber:view", "monitor:view", "audit:view", "user:manage", "settings:manage",
  ],
  editor: [
    "post:create", "post:edit-own", "post:edit-any", "post:publish", "post:delete",
    "category:manage", "comment:moderate", "media:upload", "media:delete",
    "subscriber:view", "monitor:view",
  ],
  // Authors write and submit for review; an editor publishes.
  author: ["post:create", "post:edit-own", "media:upload"],
};

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return matrix[role]?.includes(permission) ?? false;
}

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (roles as readonly string[]).includes(v);
}
