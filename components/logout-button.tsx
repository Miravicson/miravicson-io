"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    // Drop cached pages (next.config staleTimes), so signed-in pages can't be
    // shown again from the client cache after logout.
    router.refresh();
  };

  return <Button onClick={logout}>Logout</Button>;
}
