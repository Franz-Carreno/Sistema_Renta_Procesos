import { ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Waves,
  LayoutDashboard,
  Package,
  Users,
  Calendar,
  BarChart3,
  LogOut,
  Tags,
  Percent,
  History,
  User,
  Database,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

interface DashboardLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

interface AdminSubItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const adminMainNav: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
];

const adminSubNav: AdminSubItem[] = [
  { label: 'Usuarios', href: '/dashboard/usuarios', icon: Users },
  { label: 'Categorías', href: '/dashboard/categorias', icon: Tags },
  { label: 'Recursos', href: '/dashboard/recursos', icon: Package },
  { label: 'Promociones', href: '/dashboard/promociones', icon: Percent },
  { label: 'Alquileres', href: '/dashboard/alquileres', icon: Calendar },
  { label: 'Reportes', href: '/dashboard/reportes', icon: BarChart3 },
];

const empleadoNav: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Recursos', href: '/dashboard/recursos', icon: Package },
  { label: 'Nuevo Alquiler', href: '/dashboard/nuevo-alquiler', icon: Calendar },
  { label: 'Alquileres', href: '/dashboard/alquileres', icon: History },
];

const turistaNav: NavItem[] = [
  { label: 'Catálogo', href: '/dashboard', icon: Package },
  { label: 'Mis Alquileres', href: '/dashboard/mis-alquileres', icon: History },
  { label: 'Mi Perfil', href: '/dashboard/perfil', icon: User },
];

export default function DashboardLayout({ children, title, subtitle }: DashboardLayoutProps) {
  const { role, user, signOut } = useAuth();
  const location = useLocation();
  
  // Check if current path is within admin sub-nav
  const isInAdminSubNav = adminSubNav.some(item => location.pathname === item.href);
  const [mantenimientoOpen, setMantenimientoOpen] = useState(isInAdminSubNav);

  const getNavItems = () => {
    switch (role) {
      case 'empleado':
        return empleadoNav;
      case 'turista':
      default:
        return turistaNav;
    }
  };

  const getRoleBadge = () => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Admin</Badge>;
      case 'empleado':
        return <Badge className="bg-primary/10 text-primary border-primary/20">Empleado</Badge>;
      default:
        return <Badge className="bg-success/10 text-success border-success/20">Turista</Badge>;
    }
  };

  const navItems = getNavItems();

  const renderAdminNav = () => (
    <>
      {/* Dashboard Link */}
      {adminMainNav.map((item) => {
        const isActive = location.pathname === item.href;
        return (
          <Link
            key={item.href}
            to={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              isActive
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        );
      })}

      {/* Mantenimiento de Datos Collapsible */}
      <Collapsible open={mantenimientoOpen} onOpenChange={setMantenimientoOpen}>
        <CollapsibleTrigger className={`flex items-center justify-between w-full px-4 py-3 rounded-lg transition-all duration-200 ${
          isInAdminSubNav
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}>
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5" />
            <span className="font-medium">Mantenimiento</span>
          </div>
          {mantenimientoOpen ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </CollapsibleTrigger>
        <CollapsibleContent className="pl-4 mt-1 space-y-1">
          {adminSubNav.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-all duration-200 text-sm ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-soft'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </CollapsibleContent>
      </Collapsible>
    </>
  );

  const renderDefaultNav = () => (
    <>
      {navItems.map((item) => {
        const isActive = location.pathname === item.href;
        return (
          <Link
            key={item.href}
            to={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
              isActive
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card fixed h-full hidden md:flex flex-col">
        <div className="p-6 border-b border-border">
          <Link to="/" className="flex items-center gap-2">
            <Waves className="w-8 h-8 text-primary" />
            <span className="text-xl font-display font-bold">NorteRent</span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {role === 'admin' ? renderAdminNav() : renderDefaultNav()}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-4 py-2 mb-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.email}</p>
              {getRoleBadge()}
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-destructive"
            onClick={signOut}
          >
            <LogOut className="w-5 h-5 mr-3" />
            Cerrar Sesión
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border h-16 flex items-center px-4">
        <Link to="/" className="flex items-center gap-2">
          <Waves className="w-6 h-6 text-primary" />
          <span className="font-display font-bold">NorteRent</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {getRoleBadge()}
          <Button variant="ghost" size="icon" onClick={signOut}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-64">
        <div className="p-6 md:p-8 pt-20 md:pt-8">
          <div className="mb-8">
            <h1 className="text-2xl md:text-3xl font-display font-bold">{title}</h1>
            {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border flex items-center justify-around h-16 z-50">
        {role === 'admin' ? (
          <>
            <Link
              to="/dashboard"
              className={`flex flex-col items-center gap-1 px-4 py-2 ${
                location.pathname === '/dashboard' ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-xs">Dashboard</span>
            </Link>
            {adminSubNav.slice(0, 3).map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`flex flex-col items-center gap-1 px-4 py-2 ${
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-xs">{item.label}</span>
                </Link>
              );
            })}
          </>
        ) : (
          navItems.slice(0, 4).map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex flex-col items-center gap-1 px-4 py-2 ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-xs">{item.label}</span>
              </Link>
            );
          })
        )}
      </nav>
    </div>
  );
}
