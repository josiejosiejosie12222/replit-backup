// Diese Datei erweitert die generierten Schemas
import type {
  DiscordUser as BaseDiscordUser,
  DiscordRoleItem as BaseDiscordRoleItem,
} from "./generated/api.schemas";

// Erweiterter DiscordUser mit mehr Feldern
export interface ExtendedDiscordUser extends BaseDiscordUser {
  globalName?: string | null;
  avatarUrl?: string | null;
  roles: ExtendedDiscordRole[];
  joinedAt: string;
}

// Erweiterter DiscordRole mit mehr Feldern
export interface ExtendedDiscordRole extends BaseDiscordRole {
  color?: string | null;
  position: number;
  managed: boolean;
  mentionable?: boolean;
  hoist?: boolean;
  permissions?: string[];
}

// Request/Response Typen für Rollen-Updates
export interface UpdateUserRolesRequest {
  roleIds: string[];
}

export interface UpdateUserRolesResponse {
  success: boolean;
  message: string;
  roles?: ExtendedDiscordRole[];
}

export interface AddRoleRequest {
  roleId: string;
}

export interface RemoveRoleResponse {
  success: boolean;
  message: string;
}
