import { useGetCurrentUser, useLogout } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut } from "lucide-react";

export default function Settings() {
  const { data: auth } = useGetCurrentUser();
  const logoutMutation = useLogout();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        window.location.href = "/login";
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your account preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Discord Profile</CardTitle>
          <CardDescription>Your connected Discord account</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16 border-2 border-border">
              <AvatarImage src={auth?.user?.avatarUrl || ""} />
              <AvatarFallback className="text-xl">{auth?.user?.username?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-xl font-bold">{auth?.user?.username}</p>
              <p className="text-muted-foreground">{auth?.user?.globalName}</p>
            </div>
          </div>
          <Button variant="destructive" onClick={handleLogout} disabled={logoutMutation.isPending} className="gap-2">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
