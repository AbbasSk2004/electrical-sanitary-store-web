'use client';

import {
  BarChart3,
  Boxes,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  Tags,
  Truck,
  UserCog,
  Warehouse,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';

import { ProfileDialog } from '@/components/admin/profile-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/feedback';
import { useSession } from '@/lib/auth/use-session';
import { cn } from '@/lib/utils';

/**
 * The authenticated admin shell: navigation, session, and the guard.
 *
 * ## The guard is a convenience, not the security boundary
 *
 * `useSession` asks the API who is signed in. Until that answers, nothing is rendered
 * — no flash of a dashboard the user cannot actually load. When it answers 401, the
 * user is sent to the login page.
 *
 * The important part is what this *cannot* do: it cannot grant access. Every request
 * the pages make carries the HttpOnly session cookie and is independently authorised
 * by the API. Disabling JavaScript here would reveal the shell's markup and no data at
 * all, because there is no data in it to reveal.
 *
 * ## Two independent scroll areas above `lg`
 *
 * The shell is exactly one viewport tall on desktop, and the two columns scroll
 * inside it rather than with the page: navigation on one side, content on the other.
 * So a long dashboard does not carry the sidebar off the top of the screen, and a
 * long navigation list scrolls inside its own column instead of pushing the content
 * down. Neither behaviour depends on how many nav items exist.
 *
 * Below `lg` there is no room for two columns, so the document scrolls normally and
 * the navigation becomes a fixed drawer over it, with its own inner scroll.
 */

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Compare the path exactly, for a link that is a prefix of others. */
  exact?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

export const ADMIN_NAV: NavSection[] = [
  {
    label: 'نظرة عامة',
    items: [{ href: '/admin', label: 'لوحة التحكم', icon: LayoutDashboard, exact: true }],
  },
  {
    label: 'الكتالوج',
    items: [
      { href: '/admin/products', label: 'المنتجات', icon: Package },
      { href: '/admin/categories', label: 'التصنيفات', icon: Tags },
    ],
  },
  {
    label: 'المخزون',
    items: [
      { href: '/admin/inventory', label: 'المخزون', icon: Warehouse },
      { href: '/admin/inventory/adjustments', label: 'تسويات المخزون', icon: Boxes },
    ],
  },
  {
    label: 'المشتريات',
    items: [
      { href: '/admin/purchases', label: 'المشتريات', icon: Truck },
      { href: '/admin/purchases/returns', label: 'مرتجعات المشتريات', icon: ClipboardList },
      { href: '/admin/suppliers', label: 'الموردون', icon: Store },
    ],
  },
  {
    label: 'المبيعات',
    items: [
      { href: '/admin/sales', label: 'المبيعات', icon: ShoppingCart },
      { href: '/admin/sales/returns', label: 'مرتجعات المبيعات', icon: ClipboardList },
    ],
  },
  {
    label: 'المصاريف',
    items: [{ href: '/admin/expenses', label: 'المصاريف', icon: Receipt }],
  },
  {
    label: 'التقارير',
    items: [{ href: '/admin/reports', label: 'التقارير', icon: BarChart3 }],
  },
  {
    label: 'المتجر',
    items: [{ href: '/admin/settings', label: 'الإعدادات', icon: Settings }],
  },
];

function isActivePath(pathname: string, item: NavItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }

  // A link is active for its own path and anything nested under it, so
  // `/admin/purchases/new` still highlights "Purchases".
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { profile, isLoading, isAuthenticated, signOut, isSigningOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);

  // Redirect rather than render. `replace` so that pressing Back from the login page
  // does not bounce the user into the admin area again.
  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/admin/login');
    }
  }, [isLoading, isAuthenticated, router]);

  React.useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  if (isLoading) {
    return <AdminShellSkeleton />;
  }

  if (!isAuthenticated) {
    // The redirect is in flight; render nothing rather than a flash of empty chrome.
    return null;
  }

  return (
    // One viewport tall on desktop with the overflow clipped, so the two columns below
    // scroll independently instead of the whole page scrolling as one document.
    //
    // `relative` is load-bearing, not decoration. Without a positioned ancestor, an
    // absolutely positioned descendant (the off-screen `sr-only` value list under a
    // chart, for one) resolves its containing block to the viewport — which is *outside*
    // this box — so `overflow-hidden` cannot clip it and its static position silently
    // lengthens the document, producing a second, competing page scrollbar. Making the
    // shell the containing block puts every such element back inside the clip.
    <div className="relative min-h-dvh bg-canvas lg:flex lg:h-dvh lg:overflow-hidden">
      {/* ── Desktop sidebar ─────────────────────────────────────────────────── */}
      <aside className="hidden w-64 shrink-0 border-e border-slate-200 bg-white lg:flex lg:h-dvh lg:flex-col">
        <SidebarBrand />
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="التنقل في لوحة التحكم">
          <NavSections pathname={pathname} />
        </nav>
        <SidebarFooter onSignOut={signOut} isSigningOut={isSigningOut} />
      </aside>

      {/* ── Mobile drawer ───────────────────────────────────────────────────── */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 h-full w-full bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-label="إغلاق القائمة"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="التنقل في لوحة التحكم"
            className="relative flex h-full w-[85vw] max-w-xs flex-col border-e border-slate-200 bg-white"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pe-2">
              <SidebarBrand />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                aria-label="إغلاق القائمة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="التنقل في لوحة التحكم">
              <NavSections pathname={pathname} />
            </nav>

            <SidebarFooter onSignOut={signOut} isSigningOut={isSigningOut} />
          </div>
        </div>
      ) : null}

      {/* ── Content column ──────────────────────────────────────────────────── */}
      {/* The scroll container on desktop: the topbar sticks to the top of *this*
          column, not to the page, so it stays put while the content below it scrolls. */}
      <div className="flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-y-auto">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
            aria-label="فتح القائمة"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1" />

          <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
            <Link href="/" target="_blank" rel="noopener noreferrer">
              عرض المتجر
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
                aria-label="قائمة الحساب"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                  {(profile?.username ?? '?').charAt(0).toUpperCase()}
                </span>
                {/* The username is the trigger's label, so the account menu is reached
                    by clicking the name it belongs to rather than a bare glyph. */}
                <span className="max-w-[9rem] truncate">{profile?.username}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>{profile?.username}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
                <UserCog className="h-4 w-4" aria-hidden="true" />
                تعديل الملف الشخصي
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void signOut()} disabled={isSigningOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                تسجيل الخروج
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>

      <ProfileDialog
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}

function SidebarBrand() {
  return (
    <Link
      href="/admin"
      className="flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-100 px-4"
    >
      {/* A glyph rather than a monogram: the shop's name is Arabic, so a Latin
          initial would be an arbitrary letter in the middle of an Arabic interface. */}
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
        <Store className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-tight text-slate-900">إدارة المتجر</span>
    </Link>
  );
}

function NavSections({ pathname }: { pathname: string }) {
  return (
    <div className="space-y-5">
      {ADMIN_NAV.map((section) => (
        <div key={section.label}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {section.label}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isActivePath(pathname, item);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )}
                  >
                    <item.icon
                      className={cn('h-4 w-4 shrink-0', active ? 'text-white' : 'text-slate-400')}
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SidebarFooter({
  onSignOut,
  isSigningOut,
}: {
  onSignOut: () => Promise<void>;
  isSigningOut: boolean;
}) {
  return (
    <div className="border-t border-slate-100 p-3">
      <Button
        variant="ghost"
        className="w-full justify-start"
        onClick={() => void onSignOut()}
        isLoading={isSigningOut}
        icon={<LogOut className="h-4 w-4" />}
      >
        تسجيل الخروج
      </Button>
    </div>
  );
}

function AdminShellSkeleton() {
  return (
    <div className="min-h-dvh bg-canvas lg:flex lg:h-dvh lg:overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-e border-slate-200 bg-white lg:block lg:h-dvh">
        <div className="flex h-14 items-center border-b border-slate-100 px-4">
          <Skeleton className="h-7 w-7 rounded-lg" />
          <Skeleton className="ms-2.5 h-4 w-24" />
        </div>
        <div className="space-y-3 p-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      </aside>
      <div className="flex-1 lg:h-dvh lg:overflow-y-auto">
        <div className="h-14 border-b border-slate-200 bg-white" />
        <div className="space-y-4 p-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-[var(--radius-card)]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
