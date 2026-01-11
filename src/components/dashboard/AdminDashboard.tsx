import { useState, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from './DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, Users, Calendar, DollarSign, TrendingUp, Clock } from 'lucide-react';

import UsuariosPage from '@/pages/admin/UsuariosPage';
import CategoriasPage from '@/pages/admin/CategoriasPage';
import RecursosPage from '@/pages/admin/RecursosPage';
import PromocionesPage from '@/pages/admin/PromocionesPage';
import AlquileresPage from '@/pages/admin/AlquileresPage';
import ReportesPage from '@/pages/admin/ReportesPage';

interface Stats {
  totalRecursos: number;
  recursosDisponibles: number;
  totalTuristas: number;
  alquileresActivos: number;
  ingresosMes: number;
}

function AdminHome() {
  const [stats, setStats] = useState<Stats>({
    totalRecursos: 0,
    recursosDisponibles: 0,
    totalTuristas: 0,
    alquileresActivos: 0,
    ingresosMes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentAlquileres, setRecentAlquileres] = useState<any[]>([]);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [recursosRes, turistasRes, alquileresRes] = await Promise.all([
          supabase.from('recursos').select('estado'),
          supabase.from('turistas').select('id_turista'),
          supabase.from('alquileres').select('*, turistas(nombres, apellidos)').order('created_at', { ascending: false }).limit(5),
        ]);

        const recursos = recursosRes.data || [];
        const turistas = turistasRes.data || [];
        const alquileres = alquileresRes.data || [];

        const disponibles = recursos.filter(r => r.estado === 'disponible').length;
        const activos = alquileres.filter(a => a.estado_alquiler === 'activo').length;
        const ingresos = alquileres.filter(a => a.estado_pago === 'pagado').reduce((sum, a) => sum + Number(a.monto_total), 0);

        setStats({
          totalRecursos: recursos.length,
          recursosDisponibles: disponibles,
          totalTuristas: turistas.length,
          alquileresActivos: activos,
          ingresosMes: ingresos,
        });
        setRecentAlquileres(alquileres);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Recursos',
      value: stats.totalRecursos,
      subtitle: `${stats.recursosDisponibles} disponibles`,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Turistas Registrados',
      value: stats.totalTuristas,
      subtitle: 'usuarios activos',
      icon: Users,
      color: 'text-ocean',
      bgColor: 'bg-ocean-light',
    },
    {
      title: 'Alquileres Activos',
      value: stats.alquileresActivos,
      subtitle: 'en curso',
      icon: Calendar,
      color: 'text-sunset-orange',
      bgColor: 'bg-sunset-orange/10',
    },
    {
      title: 'Ingresos del Mes',
      value: `S/ ${stats.ingresosMes.toFixed(2)}`,
      subtitle: 'total recaudado',
      icon: DollarSign,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
  ];

  return (
    <DashboardLayout title="Panel de Administración" subtitle="Gestiona todo el sistema de alquileres">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <Card key={index} className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold mt-1">{loading ? '...' : stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
                </div>
                <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Alquileres Recientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-12 bg-muted animate-pulse rounded-lg" />
                ))}
              </div>
            ) : recentAlquileres.length > 0 ? (
              <div className="space-y-4">
                {recentAlquileres.map((alquiler) => (
                  <div key={alquiler.id_alquiler} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div>
                      <p className="font-medium">
                        {alquiler.turistas?.nombres} {alquiler.turistas?.apellidos}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(alquiler.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">S/ {Number(alquiler.monto_total).toFixed(2)}</p>
                      <Badge variant={alquiler.estado_pago === 'pagado' ? 'default' : 'secondary'}>
                        {alquiler.estado_pago}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No hay alquileres recientes</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Resumen Rápido
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg">
                <span className="text-sm">Recursos en mantenimiento</span>
                <Badge variant="outline">0</Badge>
              </div>
              <div className="flex items-center justify-between p-4 bg-success/5 rounded-lg">
                <span className="text-sm">Promociones activas</span>
                <Badge variant="outline">0</Badge>
              </div>
              <div className="flex items-center justify-between p-4 bg-sunset-orange/5 rounded-lg">
                <span className="text-sm">Pagos pendientes</span>
                <Badge variant="outline">0</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export default function AdminDashboard() {
  const location = useLocation();

  if (location.pathname === '/dashboard') {
    return <AdminHome />;
  }

  return (
    <Routes>
      <Route path="usuarios" element={<UsuariosPage />} />
      <Route path="categorias" element={<CategoriasPage />} />
      <Route path="recursos" element={<RecursosPage />} />
      <Route path="promociones" element={<PromocionesPage />} />
      <Route path="alquileres" element={<AlquileresPage />} />
      <Route path="reportes" element={<ReportesPage />} />
    </Routes>
  );
}
