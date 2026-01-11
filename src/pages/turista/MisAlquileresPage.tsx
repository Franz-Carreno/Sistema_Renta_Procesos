import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  History, Clock, Calendar, Package, MapPin, AlertCircle, 
  CheckCircle2, Loader2, Eye, Waves, Timer, XCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, differenceInMinutes, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

interface Alquiler {
  id_alquiler: string;
  fecha_hora_inicio: string;
  fecha_hora_fin_estimada: string;
  fecha_hora_fin_real: string | null;
  monto_total: number;
  estado_alquiler: string;
  estado_pago: string;
  notas: string | null;
  promociones: {
    nombre: string;
    porcentaje_descuento: number;
  } | null;
  detalles: {
    id_detalle: string;
    horas_alquiladas: number;
    precio_por_hora: number;
    subtotal: number;
    recursos: {
      id_recurso: string;
      nombre: string;
      imagen_url: string | null;
      ubicacion: string | null;
    };
  }[];
}

export default function MisAlquileresPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [alquileres, setAlquileres] = useState<Alquiler[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlquiler, setSelectedAlquiler] = useState<Alquiler | null>(null);

  useEffect(() => {
    if (user) {
      fetchAlquileres();
    }
  }, [user]);

  async function fetchAlquileres() {
    try {
      // Primero obtener el id_turista
      const { data: turistaData, error: turistaError } = await supabase
        .from('turistas')
        .select('id_turista')
        .eq('user_id', user!.id)
        .single();

      if (turistaError) throw turistaError;

      // Obtener alquileres con detalles
      const { data, error } = await supabase
        .from('alquileres')
        .select(`
          *,
          promociones(*),
          detalle_alquileres(
            *,
            recursos(*)
          )
        `)
        .eq('id_turista', turistaData.id_turista)
        .order('fecha_hora_inicio', { ascending: false });

      if (error) throw error;

      // Mapear datos
      const mapped = (data || []).map((a: any) => ({
        ...a,
        detalles: a.detalle_alquileres.map((d: any) => ({
          ...d,
          recursos: d.recursos
        }))
      }));

      setAlquileres(mapped);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar tus alquileres',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'activo':
        return <Badge className="bg-success/10 text-success border-success/20"><Clock className="w-3 h-3 mr-1" />Activo</Badge>;
      case 'completado':
        return <Badge className="bg-primary/10 text-primary border-primary/20"><CheckCircle2 className="w-3 h-3 mr-1" />Completado</Badge>;
      case 'cancelado':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20"><XCircle className="w-3 h-3 mr-1" />Cancelado</Badge>;
      default:
        return <Badge variant="outline">{estado}</Badge>;
    }
  };

  const getPagoBadge = (estado: string) => {
    switch (estado) {
      case 'pagado':
        return <Badge className="bg-success/10 text-success border-success/20">Pagado</Badge>;
      case 'pendiente':
        return <Badge className="bg-warning/10 text-warning border-warning/20">Pendiente</Badge>;
      default:
        return <Badge variant="outline">{estado}</Badge>;
    }
  };

  const getTiempoRestante = (fechaFin: string) => {
    const fin = new Date(fechaFin);
    const ahora = new Date();
    
    if (isPast(fin)) {
      const minutos = Math.abs(differenceInMinutes(ahora, fin));
      const horas = Math.floor(minutos / 60);
      const mins = minutos % 60;
      return { text: `Excedido por ${horas}h ${mins}m`, excedido: true };
    }
    
    const minutos = differenceInMinutes(fin, ahora);
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return { text: `${horas}h ${mins}m restantes`, excedido: false };
  };

  const alquileresActivos = alquileres.filter(a => a.estado_alquiler === 'activo');
  const alquileresHistorial = alquileres.filter(a => a.estado_alquiler !== 'activo');

  if (loading) {
    return (
      <DashboardLayout title="Mis Alquileres" subtitle="Cargando...">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Mis Alquileres" subtitle="Gestiona tus alquileres activos e historial">
      <Tabs defaultValue="activos">
        <TabsList className="mb-6">
          <TabsTrigger value="activos" className="gap-2">
            <Clock className="w-4 h-4" />
            Activos ({alquileresActivos.length})
          </TabsTrigger>
          <TabsTrigger value="historial" className="gap-2">
            <History className="w-4 h-4" />
            Historial ({alquileresHistorial.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="activos">
          {alquileresActivos.length > 0 ? (
            <div className="space-y-4">
              {alquileresActivos.map((alquiler) => {
                const tiempo = getTiempoRestante(alquiler.fecha_hora_fin_estimada);
                return (
                  <Card key={alquiler.id_alquiler} className={tiempo.excedido ? 'border-destructive' : 'border-success'}>
                    <CardContent className="p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                        {/* Info principal */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            {getEstadoBadge(alquiler.estado_alquiler)}
                            {getPagoBadge(alquiler.estado_pago)}
                            {alquiler.promociones && (
                              <Badge variant="outline" className="text-xs">
                                {alquiler.promociones.porcentaje_descuento}% OFF
                              </Badge>
                            )}
                          </div>
                          
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Inicio</p>
                              <p className="font-medium">
                                {format(new Date(alquiler.fecha_hora_inicio), "d MMM yyyy, HH:mm", { locale: es })}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Devolución estimada</p>
                              <p className="font-medium">
                                {format(new Date(alquiler.fecha_hora_fin_estimada), "d MMM yyyy, HH:mm", { locale: es })}
                              </p>
                            </div>
                          </div>

                          {/* Equipos */}
                          <div className="mt-4">
                            <p className="text-sm text-muted-foreground mb-2">Equipos alquilados:</p>
                            <div className="flex flex-wrap gap-2">
                              {alquiler.detalles.map((detalle) => (
                                <div key={detalle.id_detalle} className="flex items-center gap-2 bg-muted rounded-full px-3 py-1">
                                  {detalle.recursos.imagen_url ? (
                                    <img src={detalle.recursos.imagen_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                                  ) : (
                                    <Waves className="w-4 h-4 text-primary" />
                                  )}
                                  <span className="text-sm">{detalle.recursos.nombre}</span>
                                  <Badge variant="secondary" className="text-xs">{detalle.horas_alquiladas}h</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Timer y total */}
                        <div className="flex flex-col items-center lg:items-end gap-3">
                          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                            tiempo.excedido ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'
                          }`}>
                            <Timer className="w-5 h-5" />
                            <span className="font-bold">{tiempo.text}</span>
                          </div>
                          
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Total</p>
                            <p className="text-2xl font-bold text-primary">S/ {alquiler.monto_total.toFixed(2)}</p>
                          </div>
                          
                          <Button variant="outline" size="sm" onClick={() => setSelectedAlquiler(alquiler)}>
                            <Eye className="w-4 h-4 mr-2" />
                            Ver detalles
                          </Button>
                        </div>
                      </div>

                      {tiempo.excedido && (
                        <div className="mt-4 bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-2">
                          <AlertCircle className="w-5 h-5 text-destructive" />
                          <p className="text-sm text-destructive">
                            El tiempo de alquiler ha excedido. Por favor devuelve los equipos lo antes posible para evitar cargos adicionales.
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Sin alquileres activos</h3>
              <p className="text-muted-foreground mb-4">
                No tienes ningún equipo alquilado actualmente
              </p>
              <Button variant="ocean" onClick={() => window.location.href = '/dashboard'}>
                Explorar catálogo
              </Button>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="historial">
          {alquileresHistorial.length > 0 ? (
            <div className="space-y-4">
              {alquileresHistorial.map((alquiler) => (
                <Card key={alquiler.id_alquiler}>
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          {getEstadoBadge(alquiler.estado_alquiler)}
                          {getPagoBadge(alquiler.estado_pago)}
                        </div>
                        
                        <div className="grid md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-muted-foreground">Fecha</p>
                            <p className="font-medium">
                              {format(new Date(alquiler.fecha_hora_inicio), "d MMM yyyy", { locale: es })}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Duración</p>
                            <p className="font-medium">
                              {alquiler.detalles.reduce((max, d) => Math.max(max, d.horas_alquiladas), 0)} horas
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Equipos</p>
                            <p className="font-medium">{alquiler.detalles.length} item(s)</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-center lg:items-end gap-2">
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Total pagado</p>
                          <p className="text-xl font-bold">S/ {alquiler.monto_total.toFixed(2)}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setSelectedAlquiler(alquiler)}>
                          <Eye className="w-4 h-4 mr-2" />
                          Ver detalles
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <History className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Sin historial</h3>
              <p className="text-muted-foreground">
                Tu historial de alquileres aparecerá aquí
              </p>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal de detalles */}
      <Dialog open={!!selectedAlquiler} onOpenChange={() => setSelectedAlquiler(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalle del Alquiler</DialogTitle>
          </DialogHeader>
          {selectedAlquiler && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                {getEstadoBadge(selectedAlquiler.estado_alquiler)}
                {getPagoBadge(selectedAlquiler.estado_pago)}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Inicio</p>
                  <p className="font-medium">
                    {format(new Date(selectedAlquiler.fecha_hora_inicio), "EEEE d 'de' MMMM, HH:mm", { locale: es })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Fin estimado</p>
                  <p className="font-medium">
                    {format(new Date(selectedAlquiler.fecha_hora_fin_estimada), "EEEE d 'de' MMMM, HH:mm", { locale: es })}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-3">Equipos alquilados</p>
                <div className="space-y-3">
                  {selectedAlquiler.detalles.map((detalle) => (
                    <div key={detalle.id_detalle} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted">
                        {detalle.recursos.imagen_url ? (
                          <img src={detalle.recursos.imagen_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Waves className="w-6 h-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{detalle.recursos.nombre}</p>
                        {detalle.recursos.ubicacion && (
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {detalle.recursos.ubicacion}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">{detalle.horas_alquiladas}h x S/ {detalle.precio_por_hora}</p>
                        <p className="font-bold">S/ {detalle.subtotal.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedAlquiler.promociones && (
                <div className="flex justify-between text-sm">
                  <span className="text-success">Descuento ({selectedAlquiler.promociones.nombre})</span>
                  <span className="text-success">-{selectedAlquiler.promociones.porcentaje_descuento}%</span>
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-lg font-medium">Total</span>
                <span className="text-2xl font-bold text-primary">S/ {selectedAlquiler.monto_total.toFixed(2)}</span>
              </div>

              {selectedAlquiler.notas && (
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-sm text-muted-foreground">Notas</p>
                  <p className="text-sm">{selectedAlquiler.notas}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
