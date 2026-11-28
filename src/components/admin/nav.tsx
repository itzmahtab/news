"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, FileText, FolderTree, Gauge, Image as ImageIcon, MessageSquare, PenLine, ScrollText, Settings, Users, Mail, UserCog,
} from "lucide-react";
import { cx } from "@/components/ui";

const icons = {
  dashboard: Gauge, posts: FileText, newPost: PenLine, categories: FolderTree, comments: MessageSquare, media: ImageIcon,
  subscribers: Mail, monitoring: Activity, audit: ScrollText, users: Users, settings: Settings, account: UserCog,
} as const;

export type NavItem = { key: keyof typeof icons; href: string; label: string; badge?: number };

export function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {items.map((item) => {
        const Icon = icons[item.key];
        const active = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex items-center gap-2.5 rounded-[0.5rem] px-3 py-2 text-sm transition-colors duration-150 [&_svg]:size-4",
                active ? "bg-ink font-semibold text-paper dark:bg-paper dark:text-ink" : "font-medium hover:bg-surface-2",
              )}
            >
              <Icon aria-hidden="true" className={active ? "text-yellow dark:text-pink" : ""} />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="ml-auto rounded-full bg-pink px-1.5 font-mono text-[0.7rem] font-semibold text-paper">{item.badge}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
