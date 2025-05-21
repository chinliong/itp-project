"use client";

import { logout } from "@/lib/logout";
import { Button } from "@/components/ui/Button";
import { useRouter } from "next/navigation";



export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <Button variant="destructive" onClick={handleLogout}>
      🔓 Logout
    </Button>
  );
}
