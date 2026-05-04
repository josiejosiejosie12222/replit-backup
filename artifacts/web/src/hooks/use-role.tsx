import { createContext, useContext, useEffect, useState } from "react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import type { DiscordRoleItem } from "@workspace/api-client-react";

export type RoleTier = "owner" | "dev" | "mod" | "member";

interface RoleContextValue {
  role: RoleTier;
  discordRoles: DiscordRoleItem[];
  isLoading: boolean;
  canManage: boolean;
  canDelete: boolean;
}

const RoleContext = createContext<RoleContextValue>({
  role: "member",
  discordRoles: [],
  isLoading: true,
  canManage: false,
  canDelete: false,
});

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const { data: auth, isLoading, refetch } = useGetCurrentUser();
  const [state, setState] = useState({
    role: (auth?.role as RoleTier | undefined) ?? "member",
    discordRoles: (auth?.discordRoles as DiscordRoleItem[] | undefined) ?? [],
  });

  // Auto-refresh alle 5 Sekunden
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5000);

    return () => clearInterval(interval);
  }, [refetch]);

  // Update state wenn auth sich ändert
  useEffect(() => {
    if (auth) {
      setState({
        role: (auth.role as RoleTier | undefined) ?? "member",
        discordRoles:
          (auth.discordRoles as DiscordRoleItem[] | undefined) ?? [],
      });
    }
  }, [auth]);

  return (
    <RoleContext.Provider
      value={{
        role: state.role,
        discordRoles: state.discordRoles,
        isLoading,
        canManage:
          state.role === "owner" ||
          state.role === "dev" ||
          state.role === "mod",
        canDelete: state.role === "owner" || state.role === "dev",
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  return useContext(RoleContext);
}
