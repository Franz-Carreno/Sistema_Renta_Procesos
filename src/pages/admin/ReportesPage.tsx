import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Package,
  Users,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ReporteData {
  totalIngresos: number;
  totalAlquileres: number;
  totalRecursos: number;
  totalTuristas: number;
  recursosDisponibles: number;
  alquileresPorEstado: { name: string; value: number }[];
  ingresosPorMes: { mes: string; ingresos: number }[];
  recursosMasAlquilados: { nombre: string; cantidad: number }[];
  categoriaIngresos: { categoria: string; ingresos: number }[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function ReportesPage() {
  const [data, setData] = useState<ReporteData>({
    totalIngresos: 0,
    totalAlquileres: 0,
    totalRecursos: 0,
    totalTuristas: 0,
    recursosDisponibles: 0,
    alquileresPorEstado: [],
    ingresosPorMes: [],
    recursosMasAlquilados: [],
    categoriaIngresos: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReporteData();
  }, []);

  async function fetchReporteData() {
    try {
      const [alquileresRes, recursosRes, turistasRes, detallesRes, categoriasRes] =
        await Promise.all([
          supabase.from('alquileres').select('*'),
          supabase.from('recursos').select('*, categorias(nombre)'),
          supabase.from('turistas').select('id_turista'),
          supabase.from('detalle_alquileres').select('*, recursos(nombre, id_categoria)'),
          supabase.from('categorias').select('*'),
        ]);

      const alquileres = alquileresRes.data || [];
      const recursos = recursosRes.data || [];
      const turistas = turistasRes.data || [];
      const detalles = detallesRes.data || [];

      // Total ingresos (pagados)
      const totalIngresos = alquileres
        .filter((a) => a.estado_pago === 'pagado')
        .reduce((sum, a) => sum + Number(a.monto_total), 0);

      // Recursos disponibles
      const recursosDisponibles = recursos.filter((r) => r.estado === 'disponible').length;

      // Alquileres por estado
      const estadoCounts: Record<string, number> = {};
      alquileres.forEach((a) => {
        estadoCounts[a.estado_alquiler] = (estadoCounts[a.estado_alquiler] || 0) + 1;
      });
      const alquileresPorEstado = Object.entries(estadoCounts).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }));

      // Ingresos por mes (últimos 6 meses)
      const ingresosPorMes: { mes: string; ingresos: number }[] = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mesStr = date.toLocaleDateString('es-PE', { month: 'short', year: '2-digit' });
        const ingresosDelMes = alquileres
          .filter((a) => {
            const aDate = new Date(a.created_at || '');
            return (
              aDate.getMonth() === date.getMonth() &&
              aDate.getFullYear() === date.getFullYear() &&
              a.estado_pago === 'pagado'
            );
          })
          .reduce((sum, a) => sum + Number(a.monto_total), 0);
        ingresosPorMes.push({ mes: mesStr, ingresos: ingresosDelMes });
      }

      // Recursos más alquilados
      const recursoCount: Record<string, number> = {};
      detalles.forEach((d) => {
        const nombre = d.recursos?.nombre || 'Desconocido';
        recursoCount[nombre] = (recursoCount[nombre] || 0) + 1;
      });
      const recursosMasAlquilados = Object.entries(recursoCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([nombre, cantidad]) => ({ nombre, cantidad }));

      // Ingresos por categoría
      const catIngresos: Record<string, number> = {};
      detalles.forEach((d) => {
        const cat = recursos.find((r) => r.id_recurso === d.id_recurso);
        const catName = cat?.categorias?.nombre || 'Sin categoría';
        catIngresos[catName] = (catIngresos[catName] || 0) + Number(d.subtotal);
      });
      const categoriaIngresos = Object.entries(catIngresos)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([categoria, ingresos]) => ({ categoria, ingresos }));

      setData({
        totalIngresos,
        totalAlquileres: alquileres.length,
        totalRecursos: recursos.length,
        totalTuristas: turistas.length,
        recursosDisponibles,
        alquileresPorEstado,
        ingresosPorMes,
        recursosMasAlquilados,
        categoriaIngresos,
      });
    } catch (error) {
      console.error('Error fetching reporte data:', error);
      toast.error('Error al cargar datos de reportes');
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    {
      title: 'Ingresos Totales',
      value: `S/ ${data.totalIngresos.toFixed(2)}`,
      icon: DollarSign,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: 'Total Alquileres',
      value: data.totalAlquileres,
      icon: Calendar,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Recursos',
      value: `${data.recursosDisponibles}/${data.totalRecursos}`,
      subtitle: 'disponibles',
      icon: Package,
      color: 'text-ocean',
      bgColor: 'bg-ocean/10',
    },
    {
      title: 'Turistas',
      value: data.totalTuristas,
      icon: Users,
      color: 'text-sunset-orange',
      bgColor: 'bg-sunset-orange/10',
    },
  ];

  return (
    <DashboardLayout title="Reportes" subtitle="Estadísticas y análisis del sistema">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <Card key={index} className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold mt-1">{loading ? '...' : stat.value}</p>
                  {stat.subtitle && (
                    <p className="text-xs text-muted-foreground">{stat.subtitle}</p>
                  )}
                </div>
                <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="ingresos" className="space-y-6">
        <TabsList>
          <TabsTrigger value="ingresos" className="gap-2">
            <TrendingUp className="w-4 h-4" />
            Ingresos
          </TabsTrigger>
          <TabsTrigger value="alquileres" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Alquileres
          </TabsTrigger>
          <TabsTrigger value="recursos" className="gap-2">
            <Package className="w-4 h-4" />
            Recursos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ingresos">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Ingresos por Mes</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-64 bg-muted animate-pulse rounded-lg" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={data.ingresosPorMes}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="mes" stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--background))',
                          border: '1px solid hsl(var(--border))',
                        }}
                        formatter={(value: number) => [`S/ ${value.toFixed(2)}`, 'Ingresos']}
                      />
                      <Line
                        type="monotone"
                        dataKey="ingresos"
                        stroke="hsl(var(--primary))"
                        strokeWidth={3}
                        dot={{ fill: 'hsl(var(--primary))' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ingresos por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-64 bg-muted animate-pulse rounded-lg" />
                ) : data.categoriaIngresos.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data.categoriaIngresos} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                      <YAxis
                        dataKey="categoria"
                        type="category"
                        width={100}
                        stroke="hsl(var(--muted-foreground))"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--background))',
                          border: '1px solid hsl(var(--border))',
                        }}
                        formatter={(value: number) => [`S/ ${value.toFixed(2)}`, 'Ingresos']}
                      />
                      <Bar dataKey="ingresos" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground">
                    Sin datos de categorías
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alquileres">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Estado de Alquileres</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-64 bg-muted animate-pulse rounded-lg" />
                ) : data.alquileresPorEstado.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={data.alquileresPorEstado}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) =>
                          `${name} ${(percent * 100).toFixed(0)}%`
                        }
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {data.alquileresPorEstado.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground">
                    Sin datos de alquileres
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resumen de Estados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.alquileresPorEstado.map((item, index) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between p-4 rounded-lg"
                      style={{ backgroundColor: `${COLORS[index % COLORS.length]}15` }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="font-medium">{item.name}</span>
                      </div>
                      <Badge variant="secondary" className="text-lg">
                        {item.value}
                      </Badge>
                    </div>
                  ))}
                  {data.alquileresPorEstado.length === 0 && !loading && (
                    <p className="text-muted-foreground text-center py-8">
                      No hay datos disponibles
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="recursos">
          <Card>
            <CardHeader>
              <CardTitle>Recursos Más Alquilados</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-64 bg-muted animate-pulse rounded-lg" />
              ) : data.recursosMasAlquilados.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.recursosMasAlquilados}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="nombre" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                      }}
                    />
                    <Bar dataKey="cantidad" fill="hsl(var(--ocean))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Sin datos de recursos alquilados
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
