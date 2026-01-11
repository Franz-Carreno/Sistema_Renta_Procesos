import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Package, Clock, CheckCircle2, AlertTriangle, Timer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format, differenceInMinutes, differenceInHours } from 'date-fns';
import { es } from 'date-fns/locale';

interface RecursoAlquilado {
  id_detalle: string;
  horas_alquiladas: number;
  precio_por_hora: number;
  subtotal: number;
  recursos: {
    id_recurso: string;
    nombre: string;
    codigo_identificacion: string;
    imagen_url: string | null;
  } | null;
  alquileres: {
    id_alquiler: string;
    fecha_hora_inicio: string;
    fecha_hora_fin_estimada: string;
    estado_alquiler: string;
    turistas: {
      nombres: string;
      apellidos: string;
      telefono: string | null;
    } | null;
  } | null;
}

export default function RecursosAlquiladosPage() {
  const [recursosAlquilados, setRecursosAlquilados] = useState<RecursoAlquilado[]>([]);
  const [loading, setLoading] = useState(true);
  const [finalizarDialogOpen, setFinalizarDialogOpen] = useState(false);
  const [selectedRecurso, setSelectedRecurso] = useState<RecursoAlquilado | null>(null);

  useEffect(() => {
    fetchRecursosAlquilados();
    // Refresh every minute
    const interval = setInterval(fetchRecursosAlquilados, 60000);
    return () => clearInterval(interval);
  }, []);

  async function fetchRecursosAlquilados() {
    try {
      const { data, error } = await supabase
        .from('detalle_alquileres')
        .select(`
          *,
          recursos(id_recurso, nombre, codigo_identificacion, imagen_url),
          alquileres(
            id_alquiler,
            fecha_hora_inicio,
            fecha_hora_fin_estimada,
            estado_alquiler,
            turistas(nombres, apellidos, telefono)
          )
        `)
        .eq('alquileres.estado_alquiler', 'activo')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Filter only active rentals
      const activos = (data || []).filter(
        (item) => item.alquileres?.estado_alquiler === 'activo'
      );

      setRecursosAlquilados(activos);
    } catch (error) {
      console.error('Error fetching recursos alquilados:', error);
      toast.error('Error al cargar recursos alquilados');
    } finally {
      setLoading(false);
    }
  }

  function getTimeStatus(fechaFin: string) {
    const now = new Date();
    const fin = new Date(fechaFin);
    const diffMinutes = differenceInMinutes(fin, now);

    if (diffMinutes < 0) {
      const overMinutes = Math.abs(diffMinutes);
      const overHours = Math.floor(overMinutes / 60);
      const overMins = overMinutes % 60;
      return {
        status: 'overdue',
        label: `Excedido ${overHours > 0 ? `${overHours}h ` : ''}${overMins}min`,
        color: 'text-destructive',
        bgColor: 'bg-destructive/10',
      };
    } else if (diffMinutes <= 30) {
      return {
        status: 'warning',
        label: `${diffMinutes} min restantes`,
        color: 'text-warning',
        bgColor: 'bg-warning/10',
      };
    } else {
      const hours = Math.floor(diffMinutes / 60);
      const mins = diffMinutes % 60;
      return {
        status: 'ok',
        label: `${hours > 0 ? `${hours}h ` : ''}${mins}min restantes`,
        color: 'text-success',
        bgColor: 'bg-success/10',
      };
    }
  }

  function openFinalizarDialog(recurso: RecursoAlquilado) {
    setSelectedRecurso(recurso);
    setFinalizarDialogOpen(true);
  }

  async function handleFinalizar() {
    if (!selectedRecurso?.recursos) return;

    try {
      // Update recurso status
      const { error: recursoError } = await supabase
        .from('recursos')
        .update({ estado: 'disponible' })
        .eq('id_recurso', selectedRecurso.recursos.id_recurso);

      if (recursoError) throw recursoError;

      // Check if all resources from this rental are returned
      const { data: detallesRes } = await supabase
        .from('detalle_alquileres')
        .select('id_recurso')
        .eq('id_alquiler', selectedRecurso.alquileres?.id_alquiler);

      const otrosRecursos = (detallesRes || []).filter(
        (d) => d.id_recurso !== selectedRecurso.recursos?.id_recurso
      );

      if (otrosRecursos.length === 0) {
        // All resources returned, mark rental as completed
        const { error: alquilerError } = await supabase
          .from('alquileres')
          .update({
            estado_alquiler: 'completado',
            fecha_hora_fin_real: new Date().toISOString(),
          })
          .eq('id_alquiler', selectedRecurso.alquileres?.id_alquiler);

        if (alquilerError) throw alquilerError;
      }

      toast.success('Recurso devuelto correctamente');
      setFinalizarDialogOpen(false);
      fetchRecursosAlquilados();
    } catch (error) {
      console.error('Error finalizing recurso:', error);
      toast.error('Error al procesar la devolución');
    }
  }

  const overdueCount = recursosAlquilados.filter((r) => {
    if (!r.alquileres) return false;
    return new Date(r.alquileres.fecha_hora_fin_estimada) < new Date();
  }).length;

  return (
    <DashboardLayout
      title="Recursos Alquilados"
      subtitle="Control de recursos actualmente en alquiler"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En Alquiler</p>
                <p className="text-3xl font-bold text-primary">
                  {loading ? '...' : recursosAlquilados.length}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10">
                <Package className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">A Tiempo</p>
                <p className="text-3xl font-bold text-success">
                  {loading ? '...' : recursosAlquilados.length - overdueCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-success/10">
                <Timer className="w-6 h-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Tiempo Excedido</p>
                <p className="text-3xl font-bold text-destructive">
                  {loading ? '...' : overdueCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-destructive/10">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Recursos Actualmente Alquilados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : recursosAlquilados.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recurso</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Inicio</TableHead>
                  <TableHead>Fin Estimado</TableHead>
                  <TableHead>Estado Tiempo</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recursosAlquilados.map((item) => {
                  const timeStatus = item.alquileres
                    ? getTimeStatus(item.alquileres.fecha_hora_fin_estimada)
                    : null;

                  return (
                    <TableRow key={item.id_detalle}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {item.recursos?.imagen_url ? (
                            <img
                              src={item.recursos.imagen_url}
                              alt={item.recursos.nombre}
                              className="w-10 h-10 object-cover rounded-lg"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                              <Package className="w-5 h-5 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{item.recursos?.nombre}</p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {item.recursos?.codigo_identificacion}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">
                            {item.alquileres?.turistas?.nombres}{' '}
                            {item.alquileres?.turistas?.apellidos}
                          </p>
                          {item.alquileres?.turistas?.telefono && (
                            <p className="text-xs text-muted-foreground">
                              {item.alquileres.turistas.telefono}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.alquileres &&
                          format(new Date(item.alquileres.fecha_hora_inicio), 'HH:mm', {
                            locale: es,
                          })}
                      </TableCell>
                      <TableCell>
                        {item.alquileres &&
                          format(new Date(item.alquileres.fecha_hora_fin_estimada), 'HH:mm', {
                            locale: es,
                          })}
                      </TableCell>
                      <TableCell>
                        {timeStatus && (
                          <Badge className={`${timeStatus.bgColor} ${timeStatus.color} border-0`}>
                            {timeStatus.status === 'overdue' && (
                              <AlertTriangle className="w-3 h-3 mr-1" />
                            )}
                            {timeStatus.label}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={() => openFinalizarDialog(item)}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Devolver
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No hay recursos en alquiler actualmente</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={finalizarDialogOpen} onOpenChange={setFinalizarDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar devolución?</AlertDialogTitle>
            <AlertDialogDescription>
              El recurso "{selectedRecurso?.recursos?.nombre}" será marcado como disponible
              nuevamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleFinalizar}>
              Confirmar Devolución
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
