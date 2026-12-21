"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto max-w-md text-center">
      <CardHeader className="items-center">
        <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
        <CardTitle>Gagal memuat data</CardTitle>
        <CardDescription>
          Terjadi kendala saat mengambil data dari database. Silakan coba muat ulang.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button type="button" onClick={reset}>
          Coba Lagi
        </Button>
      </CardContent>
    </Card>
  );
}
