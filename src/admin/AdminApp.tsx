import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Box,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Pin,
  Plug,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Tag,
  Truck,
  Undo2,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import {
  adminFetch,
  formatDateTimeIst,
  hasPerm,
  setAdminSessionToken,
  subscribeAdminUnauthorized,
  type AdminModuleId,
  type AdminProfile,
} from './adminApi';
import { AdminAuthGate, MandatoryPasswordChangeGate } from './AdminAuthGate';
import { SetupWizardModal } from './SetupWizardModal';
import { DashboardModule, OrdersModule } from './modules/DashboardAndOrders';
import {
  CombosModule,
  CouponsModule,
  InventoryModule,
  ProductsModule,
} from './modules/CatalogModules';
import {
  CustomersModule,
  PaymentsAndRefundsModule,
  ReturnsRtoModule,
  ShippingModule,
} from './modules/OperationsModules';
import {
  AnalyticsModule,
  AutomationCentreModule,
  WebsiteContentModule,
  WhatsAppModule,
} from './modules/MessagingAndAutomationModules';
import {
  AuditLogsModule,
  BusinessSettingsModule,
  IntegrationCentreModule,
  SystemHealthModule,
  TeamAndPermissionsModule,
} from './modules/AdminSystemModules';

interface NavItem {
  id: AdminModuleId;
  label: string;
  perm: string;
  group: 'Overview' | 'Commerce' | 'Operations' | 'Growth & Messaging' | 'System & Security';
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', perm: 'dashboard:read', group: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics & Finance', perm: 'analytics:read', group: 'Overview', icon: BarChart3 },

  { id: 'orders', label: 'Orders', perm: 'orders:read', group: 'Commerce', icon: ShoppingBag },
  { id: 'products', label: 'Products', perm: 'products:read', group: 'Commerce', icon: Package },
  { id: 'inventory', label: 'Inventory & FEFO', perm: 'inventory:read', group: 'Commerce', icon: Box },
  { id: 'combos', label: 'Combinations', perm: 'combos:read', group: 'Commerce', icon: Layers },
  { id: 'coupons', label: 'Coupons & Offers', perm: 'coupons:read', group: 'Commerce', icon: Tag },

  { id: 'shipping', label: 'Shipping', perm: 'shipping:read', group: 'Operations', icon: Truck },
  { id: 'returns', label: 'Returns & RTO', perm: 'returns:read', group: 'Operations', icon: Undo2 },
  { id: 'payments', label: 'Payments', perm: 'payments:read', group: 'Operations', icon: CreditCard },
  { id: 'refunds', label: 'Refunds', perm: 'refunds:read', group: 'Operations', icon: RotateCcw },
  { id: 'customers', label: 'Customers CRM', perm: 'customers:read', group: 'Operations', icon: Users },

  { id: 'whatsapp', label: 'WhatsApp Cloud', perm: 'whatsapp:read', group: 'Growth & Messaging', icon: MessageSquare },
  { id: 'automations', label: 'Automations', perm: 'automations:read', group: 'Growth & Messaging', icon: Workflow },
  { id: 'content', label: 'Website Content', perm: 'content:read', group: 'Growth & Messaging', icon: FileText },

  { id: 'integrations', label: 'Integration Centre', perm: 'integrations:read', group: 'System & Security', icon: Plug },
  { id: 'team', label: 'Team & Roles', perm: 'team:read', group: 'System & Security', icon: Shield },
  { id: 'settings', label: 'Business Settings', perm: 'settings:read', group: 'System & Security', icon: Settings },
  { id: 'audit-logs', label: 'Audit Logs', perm: 'audit:read', group: 'System & Security', icon: FileText },
  { id: 'system-health', label: 'System Health', perm: 'system:read', group: 'System & Security', icon: Activity },
];

const NAV_GROUPS: Array<NavItem['group']> = [
  'Overview',
  'Commerce',
  'Operations',
  'Growth & Messaging',
  'System & Security',
];

const VALID_MODULE_IDS = new Set<string>(NAV_ITEMS.map((item) => item.id));

function resolveModuleFromPath(pathname: string): AdminModuleId {
  const normalized = pathname.replace(/\/+$/, '');
  if (!normalized || normalized === '/admin' || normalized === '/admin/login' || normalized === '/admin/dashboard') {
    return 'dashboard';
  }
  if (normalized.startsWith('/admin/')) {
    const slug = normalized.slice('/admin/'.length).split('/')[0];
    if (VALID_MODULE_IDS.has(slug)) {
      return slug as AdminModuleId;
    }
  }
  return 'dashboard';
}

function getPathForModule(mod: AdminModuleId): string {
  return mod === 'dashboard' ? '/admin' : `/admin/${mod}`;
}

export default function AdminApp() {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [requestedModule, setRequestedModule] = useState<AdminModuleId>(() =>
    typeof window !== 'undefined' ? resolveModuleFromPath(window.location.pathname) : 'dashboard',
  );
  const [activeModule, setActiveModule] = useState<AdminModuleId>(() =>
    typeof window !== 'undefined' ? resolveModuleFromPath(window.location.pathname) : 'dashboard',
  );
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('happime_admin_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [pinned, setPinned] = useState<AdminModuleId[]>(['orders', 'products', 'integrations']);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardState, setWizardState] = useState<{
    completedSteps: number[];
    dismissed: boolean;
    liveReadyApproved: boolean;
  }>({ completedSteps: [1], dismissed: false, liveReadyApproved: false });

  // Global search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any | null>(null);

  // Notifications
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Redirect unauthenticated /admin* routes cleanly to /admin/login and restore target URL after sign-in
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentPath = window.location.pathname.replace(/\/+$/, '');
    if (!admin) {
      if (currentPath !== '/admin/login') {
        window.history.replaceState(null, '', '/admin/login');
      }
      return;
    }
    if (admin.mustChangePassword) {
      if (currentPath !== '/admin/login') {
        window.history.replaceState(null, '', '/admin/login');
      }
      return;
    }
    const targetPath = getPathForModule(activeModule);
    if (currentPath === '/admin/login') {
      window.history.replaceState(null, '', targetPath);
    }
  }, [admin, activeModule]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (!admin || admin.mustChangePassword) return;
      setActiveModule(resolveModuleFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [admin]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('happime_admin_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
    return () => {
      root.classList.remove('dark');
    };
  }, [darkMode]);

  const loadNotifications = useCallback(async () => {
    if (!admin || admin.mustChangePassword) return;
    try {
      const res = await adminFetch<{ notifications: any[] }>('/api/admin/notifications');
      setNotifications(res.notifications || []);
    } catch {
      // ignore
    }
  }, [admin]);

  useEffect(() => {
    if (!admin || admin.mustChangePassword) return;
    void loadNotifications();
    adminFetch<any>('/api/admin/settings')
      .then((res) => {
        if (res?.setupWizard) setWizardState(res.setupWizard);
      })
      .catch(() => {
        // ignore if non-settings role
      });
  }, [admin, loadNotifications]);

  useEffect(() => {
    if (!admin || admin.mustChangePassword || searchQuery.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await adminFetch<any>(
          `/api/admin/search?q=${encodeURIComponent(searchQuery.trim())}`,
        );
        setSearchResults(res);
      } catch {
        setSearchResults(null);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [admin, searchQuery]);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => hasPerm(admin, item.perm)),
    [admin],
  );

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const handleLogout = async () => {
    try {
      await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAdminSessionToken(null);
    setAdmin(null);
    setRequestedModule('dashboard');
    setActiveModule('dashboard');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/admin/login');
    }
  };

  const togglePin = (id: AdminModuleId) => {
    setPinned((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAuthenticated = useCallback(
    (profile: AdminProfile) => {
      setAdmin(profile);
      const nextMod = requestedModule || 'dashboard';
      setActiveModule(nextMod);
      if (!profile.mustChangePassword && typeof window !== 'undefined') {
        window.history.replaceState(null, '', getPathForModule(nextMod));
      }
    },
    [requestedModule],
  );

  useEffect(() => {
    return subscribeAdminUnauthorized(() => {
      setAdmin(null);
      setActiveModule('dashboard');
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/admin/login');
      }
    });
  }, []);

  if (!admin) {
    return <AdminAuthGate onAuthenticated={handleAuthenticated} />;
  }

  if (admin.mustChangePassword) {
    return (
      <MandatoryPasswordChangeGate
        admin={admin}
        onCompleted={(updated) => {
          setAdmin(updated);
          const nextMod = requestedModule || 'dashboard';
          setActiveModule(nextMod);
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', getPathForModule(nextMod));
          }
        }}
        onLogout={() => void handleLogout()}
      />
    );
  }

  const navigateTo = (mod: AdminModuleId) => {
    setActiveModule(mod);
    setMobileNavOpen(false);
    setSearchQuery('');
    setSearchResults(null);
    if (typeof window !== 'undefined') {
      const targetPath = getPathForModule(mod);
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardModule
            onNavigate={navigateTo}
            onOpenWizard={() => setWizardOpen(true)}
          />
        );
      case 'orders':
        return <OrdersModule admin={admin} />;
      case 'products':
        return <ProductsModule admin={admin} />;
      case 'inventory':
        return <InventoryModule admin={admin} />;
      case 'combos':
        return <CombosModule admin={admin} />;
      case 'coupons':
        return <CouponsModule admin={admin} />;
      case 'shipping':
        return <ShippingModule admin={admin} />;
      case 'returns':
        return <ReturnsRtoModule admin={admin} />;
      case 'customers':
        return <CustomersModule admin={admin} />;
      case 'payments':
        return <PaymentsAndRefundsModule admin={admin} defaultTab="payments" />;
      case 'refunds':
        return <PaymentsAndRefundsModule admin={admin} defaultTab="refunds" />;
      case 'whatsapp':
        return <WhatsAppModule admin={admin} />;
      case 'automations':
        return <AutomationCentreModule admin={admin} />;
      case 'content':
        return <WebsiteContentModule admin={admin} />;
      case 'analytics':
        return <AnalyticsModule />;
      case 'integrations':
        return <IntegrationCentreModule admin={admin} />;
      case 'team':
        return <TeamAndPermissionsModule admin={admin} />;
      case 'settings':
        return <BusinessSettingsModule admin={admin} />;
      case 'audit-logs':
        return <AuditLogsModule />;
      case 'system-health':
        return <SystemHealthModule admin={admin} />;
      default:
        return (
          <DashboardModule
            onNavigate={navigateTo}
            onOpenWizard={() => setWizardOpen(true)}
          />
        );
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0D171C] border-r border-slate-200 dark:border-slate-800">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0B6477] text-white flex items-center justify-center font-extrabold text-sm shrink-0">
              H
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                HappiMe Admin
              </p>
              <p className="text-[10.5px] text-slate-500 truncate">Command Centre</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex w-8 h-8 rounded-full items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Pinned Shortcuts */}
      {!collapsed && pinned.length > 0 && (
        <div className="px-3 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/70">
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Pinned
          </p>
          <div className="flex flex-wrap gap-1.5">
            {pinned.map((pid) => {
              const item = visibleNav.find((n) => n.id === pid);
              if (!item) return null;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => navigateTo(pid)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    activeModule === pid
                      ? 'bg-[#0B6477] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const items = visibleNav.filter((n) => n.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="space-y-0.5">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                const isPinned = pinned.includes(item.id);
                return (
                  <div key={item.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      data-testid={`admin-nav-${item.id}`}
                      onClick={() => navigateTo(item.id)}
                      title={item.label}
                      className={`flex-1 flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B6477] text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </button>
                    {!collapsed && (
                      <button
                        type="button"
                        onClick={() => togglePin(item.id)}
                        title={isPinned ? 'Unpin' : 'Pin shortcut'}
                        className={`opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-[#0B6477] cursor-pointer ${
                          isPinned ? 'opacity-100 text-[#0B6477]' : ''
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Setup Wizard + Return to Storefront */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
        {!collapsed && (
          <button
            type="button"
            data-testid="open-setup-wizard-btn"
            onClick={() => setWizardOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0B6477]/10 text-[#0B6477] dark:bg-[#65C4CF]/15 dark:text-[#65C4CF] px-3 py-2 text-xs font-bold hover:bg-[#0B6477]/20 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> 12-Step Setup Wizard
          </button>
        )}
        <a
          href="/"
          className="w-full inline-flex items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          {collapsed ? '↗' : 'View Live Storefront ↗'}
        </a>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen overflow-x-hidden flex bg-[#F8FAFC] dark:bg-[#091115] text-slate-900 dark:text-slate-100"
      data-testid="admin-command-centre"
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0D171C]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              data-testid="admin-mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-10 h-10 rounded-full inline-flex items-center justify-center border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Permission-Aware Global Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, customers, SKUs, AWB..."
                className="w-full rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-[#0B6477]"
              />
              {searchResults && (
                <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101B21] shadow-xl p-3 text-xs space-y-2 z-40">
                  {['orders', 'customers', 'products'].map((bucket) =>
                    searchResults[bucket]?.length > 0 ? (
                      <div key={bucket}>
                        <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                          {bucket}
                        </p>
                        {searchResults[bucket].map((row: any, idx: number) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => navigateTo(bucket as AdminModuleId)}
                            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {row.order_number || row.name || row.product_name}{' '}
                            <span className="text-slate-400">
                              {row.customer_name || row.email || row.sku || ''}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null,
                  )}
                  {!searchResults.orders?.length &&
                    !searchResults.customers?.length &&
                    !searchResults.products?.length && (
                      <p className="text-slate-400 py-1">No matching records.</p>
                    )}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls: Theme Toggle, Notifications, Profile, Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="admin-theme-toggle"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle Light/Dark theme"
              className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  void loadNotifications();
                }}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101B21] shadow-2xl p-3 z-40 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold">Notifications</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch('/api/admin/notifications/read-all', { method: 'POST' });
                        void loadNotifications();
                      }}
                      className="text-[11px] font-semibold text-[#0B6477] cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">All caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-2.5 text-xs ${
                            n.read_at
                              ? 'bg-slate-50/60 dark:bg-slate-900/40 text-slate-500'
                              : 'bg-[#0B6477]/10 text-slate-900 dark:text-white'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-[11px] opacity-80">{n.body}</p>
                          <p className="text-[10px] opacity-60 mt-0.5">
                            {formatDateTimeIst(n.created_at)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
              <div className="text-right">
                <p className="text-xs font-bold leading-tight">{admin.name}</p>
                <p className="text-[10.5px] text-slate-500 capitalize">
                  {admin.role.replace(/_/g, ' ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="admin-logout-btn"
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-500 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {renderModule()}
        </main>
      </div>

      {/* 12-Step Guided Initial Setup Wizard */}
      <SetupWizardModal
        open={wizardOpen}
        completedSteps={wizardState.completedSteps}
        liveReadyApproved={wizardState.liveReadyApproved}
        onClose={() => setWizardOpen(false)}
        onNavigate={(mod) => {
          setWizardOpen(false);
          navigateTo(mod);
        }}
        onSaved={(next) => setWizardState(next)}
      />
    </div>
  );
}
