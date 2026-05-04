import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface DiscordRole {
  id: string;
  name: string;
  color?: string | null;
  position: number;
  managed: boolean;
  mentionable?: boolean;
  hoist?: boolean;
}

interface DiscordUser {
  id: string;
  username: string;
  globalName?: string | null;
  avatarUrl?: string | null;
  roles: DiscordRole[];
  joinedAt: string;
}

// API Funktionen
const fetchAPI = async <T>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Query Keys
export const discordKeys = {
  all: ["discord"] as const,
  users: () => [...discordKeys.all, "users"] as const,
  user: (id: string) => [...discordKeys.users(), id] as const,
  roles: () => [...discordKeys.all, "roles"] as const,
};

// GET Hooks
export function useGetAllUsers() {
  return useQuery({
    queryKey: discordKeys.users(),
    queryFn: () => fetchAPI<DiscordUser[]>("/api/discord/users"),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useGetUser(userId: string) {
  return useQuery({
    queryKey: discordKeys.user(userId),
    queryFn: () => fetchAPI<DiscordUser>(`/api/discord/users/${userId}`),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useGetAllRoles() {
  return useQuery({
    queryKey: discordKeys.roles(),
    queryFn: () => fetchAPI<DiscordRole[]>("/api/discord/roles"),
    staleTime: 5 * 60 * 1000,
  });
}

// Mutation Hooks
export function useUpdateUserRoles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleIds }: { userId: string; roleIds: string[] }) =>
      fetchAPI<{ success: boolean; message: string }>(
        `/api/discord/users/${userId}/roles`,
        {
          method: "PUT",
          body: JSON.stringify({ roleIds }),
        },
      ),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: discordKeys.users() });
      queryClient.invalidateQueries({ queryKey: discordKeys.user(userId) });
    },
  });
}
