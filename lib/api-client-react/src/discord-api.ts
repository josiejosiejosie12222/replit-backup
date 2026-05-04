import { customFetch } from "./custom-fetch";
import type {
  ExtendedDiscordUser,
  ExtendedDiscordRole,
  UpdateUserRolesResponse,
} from "./extended-schemas";

export const discordApi = {
  // Alle Benutzer holen (mit erweiterten Daten)
  getAllUsers: async (): Promise<ExtendedDiscordUser[]> => {
    const response = await customFetch("/api/discord/users");
    if (!response.ok) {
      throw new Error("Failed to fetch users");
    }
    return response.json();
  },

  // Einzelnen Benutzer holen
  getUser: async (userId: string): Promise<ExtendedDiscordUser> => {
    const response = await customFetch(`/api/discord/users/${userId}`);
    if (!response.ok) {
      throw new Error("Failed to fetch user");
    }
    return response.json();
  },

  // Alle Rollen holen
  getAllRoles: async (): Promise<ExtendedDiscordRole[]> => {
    const response = await customFetch("/api/discord/roles");
    if (!response.ok) {
      throw new Error("Failed to fetch roles");
    }
    return response.json();
  },

  // Benutzerrollen aktualisieren (ersetzen)
  updateUserRoles: async (
    userId: string,
    roleIds: string[],
  ): Promise<UpdateUserRolesResponse> => {
    const response = await customFetch(`/api/discord/users/${userId}/roles`, {
      method: "PUT",
      body: JSON.stringify({ roleIds }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to update roles");
    }
    return response.json();
  },

  // Rolle zu Benutzer hinzufügen
  addUserRole: async (
    userId: string,
    roleId: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await customFetch(
      `/api/discord/users/${userId}/roles/add`,
      {
        method: "POST",
        body: JSON.stringify({ roleId }),
      },
    );
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to add role");
    }
    return response.json();
  },

  // Rolle von Benutzer entfernen
  removeUserRole: async (
    userId: string,
    roleId: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await customFetch(
      `/api/discord/users/${userId}/roles/${roleId}`,
      {
        method: "DELETE",
      },
    );
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to remove role");
    }
    return response.json();
  },
};
