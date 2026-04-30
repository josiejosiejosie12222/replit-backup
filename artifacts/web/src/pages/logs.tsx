import { useGetLogs } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

export default function Logs() {
  const { data } = useGetLogs({ limit: 100 });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Aktivitätsprotokolle</h1>
        <p className="text-muted-foreground mt-2">Letzte Aktionen von Nutzern auf allen Servern.</p>
      </div>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle>Letzte Aktivität</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border/50 overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[180px]">Zeitstempel</TableHead>
                  <TableHead>Server</TableHead>
                  <TableHead>Nutzer</TableHead>
                  <TableHead>Aktion</TableHead>
                  <TableHead>Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.entries?.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(log.createdAt), "dd.MM.yyyy HH:mm:ss")}
                    </TableCell>
                    <TableCell className="font-medium">
                      {log.guildName || "-"}
                    </TableCell>
                    <TableCell>
                      {log.username || "-"}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                        {log.action}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-xs truncate">
                      {log.detail || "-"}
                    </TableCell>
                  </TableRow>
                ))}
                {(!data?.entries || data.entries.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                      Noch keine Protokolle vorhanden.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
