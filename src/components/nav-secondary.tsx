"use client";

import * as React from "react";
import { LucideIcon, UserRoundShieldIcon } from "lucide-react";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import authClient from "@/auth/authClient";

export function NavSecondary({
  items,
  ...props
}: {
  items: {
    title: string;
    url: string;
    icon: LucideIcon;
  }[];
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const { data: session, isPending } = authClient.useSession();
  const [canAccessAdminPanel, setCanAccessAdminPanel] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    setCanAccessAdminPanel(false);

    if (isPending || !session) {
      return () => {
        cancelled = true;
      };
    }

    void authClient.admin
      .hasPermission({
        permissions: { panel: ["adminPanel"] },
      })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Failed to check admin panel permission", error);
          return;
        }
        setCanAccessAdminPanel(data?.success === true);
      })
      .catch(error => {
        if (!cancelled) {
          console.error("Failed to check admin panel permission", error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, session?.user.id]);

  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map(item => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <Link href={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          {!isPending && canAccessAdminPanel && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link href="/dashboard/admin">
                  <UserRoundShieldIcon />
                  <span>Admin</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
