"use client";

import { useHeader } from "@/app/context/header-context";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, Mail, MailQuestion, UsersRound } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useState } from "react";
import authClient from "@/auth/authClient";

const PanelTabs = [
  {
    value: "info",
    permission: { panel: ["adminPanel"] },
    label: "Info",
    href: "/dashboard/admin/info",
    icon: LayoutDashboard,
  },
  {
    value: "users",
    permission: { user: ["list", "get"] },
    label: "Users",
    href: "/dashboard/admin/users",
    icon: UsersRound,
  },
  {
    value: "emails",
    permission: { tedsEmails: ["read"] },
    label: "Emails",
    href: "/dashboard/admin/emails",
    icon: Mail,
  },
  {
    value: "email-requests",
    permission: { tedsEmails: ["read"] },
    label: "Email Requests",
    href: "/dashboard/admin/email-requests",
    icon: MailQuestion,
  },
];

function formatRole(role: string) {
  return role
    .split(",")
    .map((value) =>
      value
        .trim()
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/^\w/, (character) => character.toUpperCase()),
    )
    .join(", ");
}

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const { setTitle } = useHeader();
  const { data: session, isPending } = authClient.useSession();
  const [tabPermissions, setTabPermissions] = useState<Record<string, boolean>>({});

  const segment = useSelectedLayoutSegment() ?? "info";
  const role = session?.user.role;

  useEffect(() => {
    setTitle("Admin Panel");
  }, [setTitle]);

  useEffect(() => {
    let cancelled = false;
    setTabPermissions({});

    if (isPending || !session) {
      return () => {
        cancelled = true;
      };
    }

    void Promise.all(
      PanelTabs.map(async (tab) => {
        const { data, error } = await authClient.admin.hasPermission({
          permissions: tab.permission,
        });

        if (error) {
          console.error(`Failed to check ${tab.label} tab permission`, error);
          return [tab.value, false] as const;
        }

        return [tab.value, data?.success === true] as const;
      }),
    )
      .then((results) => {
        if (!cancelled) {
          setTabPermissions(Object.fromEntries(results));
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Failed to check admin tab permissions", error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, session?.user.id]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <div className="px-4 lg:px-6">
            <Card>
              <CardHeader>
                <CardTitle>Admin Panel</CardTitle>
                <CardAction>
                  <span className="rounded-full border bg-background/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {isPending ? "Loading role..." : role ? formatRole(role) : "No role"}
                  </span>
                </CardAction>
              </CardHeader>
              <CardContent className="">
                <Tabs value={segment} className="w-full">
                  <TabsList>
                    {PanelTabs.map((tab) => {
                      const hasPermission = tabPermissions[tab.value] === true;
                      const content = (
                        <>
                          <tab.icon aria-hidden="true" />
                          {tab.label}
                        </>
                      );

                      return (
                        <TabsTrigger
                          key={tab.value}
                          value={tab.value}
                          disabled={!hasPermission}
                          asChild={hasPermission}
                        >
                          {hasPermission ? <Link href={tab.href}>{content}</Link> : content}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </Tabs>
              </CardContent>
            </Card>
          </div>
          <div className="px-4 lg:px-6">
            <Card>
                <CardContent className="p-0">
                    {children}
                </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}