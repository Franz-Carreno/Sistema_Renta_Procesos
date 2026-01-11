import { useState, useEffect } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from './DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Package, Calendar, ShoppingCart, Clock, ChevronRight, AlertTriangle } from 'lucide-react';

import GestionRecursosPage from '@/pages/empleado/GestionRecursosPage';
import RecursosAlquiladosPage from '@/pages/empleado/RecursosAlquiladosPage';
import AlquileresPage from '@/pages/admin/AlquileresPage';
import NuevoAlquilerPage from '@/pages/empleado/NuevoAlquilerPage';

function EmpleadoHome() {
  const [stats, setStats] = useState({
    disponibles: 0,
    alquilados: 0,
    alquileresActivos: 0,
    excedidos: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [recursosRes, alquileresRes] = await Promise.all([
          supabase.from('recursos').select('estado'),
          supabase.from('alquileres').select('fecha_hora_fin_estimada').eq('estado_alquiler', 'activo'),
        ]);

        const recursos = recursosRes.data || [];
        const alquileres = alquileresRes.data || [];
        const now = new Date();
        const excedidos = alquileres.filter(a => new Date(a.fecha_hora_fin_estimada) < now).length;

        setStats({
          disponibles: recursos.filter(r => r.estado === 'disponible').length,
          alquilados: recursos.filter(r => r.estado === 'alquilado').length,
          alquileresActivos: alquileres.length,
          excedidos,
        });
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <DashboardLayout title="Panel de Empleado" subtitle="Gestiona alquileres y recursos">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Disponibles</p>
                <p className="text-3xl font-bold text-success">{loading ? '...' : stats.disponibles}</p>
              </div>
              <div className="p-3 rounded-xl bg-success/10">
                <Package className="w-6 h-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En Alquiler</p>
                <p className="text-3xl font-bold text-primary">{loading ? '...' : stats.alquilados}</p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Alquileres Activos</p>
                <p className="text-3xl font-bold text-ocean">{loading ? '...' : stats.alquileresActivos}</p>
              </div>
              <div className="p-3 rounded-xl bg-ocean/10">
                <Clock className="w-6 h-6 text-ocean" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Tiempo Excedido</p>
                <p className="text-3xl font-bold text-destructive">{loading ? '...' : stats.excedidos}</p>
              </div>
              <div className="p-3 rounded-xl bg-destructive/10">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-8">
        <CardContent className="p-8 text-center">
          <ShoppingCart className="w-12 h-12 text-primary mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">Nuevo Alquiler</h3>
          <p className="text-muted-foreground mb-6">Registra un nuevo alquiler seleccionando cliente y recursos</p>
          <Link to="/dashboard/nuevo-alquiler">
            <Button variant="ocean" size="lg">Crear Alquiler<ChevronRight className="w-5 h-5" /></Button>
          </Link>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to="/dashboard/recursos">
          <Card className="card-hover cursor-pointer h-full">
            <CardHeader><CardTitle className="flex items-center gap-2"><Package className="w-5 h-5 text-primary" />Gestionar Recursos</CardTitle></CardHeader>
            <CardContent><p className="text-muted-foreground">Registrar, editar y subir imágenes</p></CardContent>
          </Card>
        </Link>
        <Link to="/dashboard/recursos-alquilados">
          <Card className="card-hover cursor-pointer h-full">
            <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="w-5 h-5 text-primary" />Recursos Alquilados</CardTitle></CardHeader>
            <CardContent><p className="text-muted-foreground">Control de tiempos y devoluciones</p></CardContent>
          </Card>
        </Link>
        <Link to="/dashboard/alquileres">
          <Card className="card-hover cursor-pointer h-full">
            <CardHeader><CardTitle className="flex items-center gap-2"><Calendar className="w-5 h-5 text-primary" />Historial Alquileres</CardTitle></CardHeader>
            <CardContent><p className="text-muted-foreground">Ver todos los alquileres</p></CardContent>
          </Card>
        </Link>
      </div>
    </DashboardLayout>
  );
}

export default function EmpleadoDashboard() {
  const location = useLocation();
  if (location.pathname === '/dashboard') return <EmpleadoHome />;

  return (
    <Routes>
      <Route path="recursos" element={<GestionRecursosPage />} />
      <Route path="recursos-alquilados" element={<RecursosAlquiladosPage />} />
      <Route path="alquileres" element={<AlquileresPage />} />
      <Route path="nuevo-alquiler" element={<NuevoAlquilerPage />} />
    </Routes>
  );
}
