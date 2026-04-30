import { useListCommands } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Terminal } from "lucide-react";

export default function Commands() {
  const { data } = useListCommands();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Befehle</h1>
        <p className="text-muted-foreground mt-2">Verfügbare Slash-Befehle für den Discord-Bot.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data?.commands?.map((cmd, i) => (
          <Card key={i} className="bg-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-primary font-mono text-lg">
                <Terminal className="w-5 h-5" />
                /{cmd.name}
              </CardTitle>
              <CardDescription className="text-base">{cmd.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-3 rounded-md border border-border/50">
                <code className="text-sm font-mono text-muted-foreground">
                  {cmd.usage || `/${cmd.name}`}
                </code>
              </div>
            </CardContent>
          </Card>
        ))}

        {(!data?.commands || data.commands.length === 0) && (
          <div className="col-span-2 text-center py-12 text-muted-foreground border rounded-lg border-dashed">
            Keine Befehle verfügbar.
          </div>
        )}
      </div>
    </div>
  );
}
