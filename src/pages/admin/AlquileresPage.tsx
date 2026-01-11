import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Calendar, Search, Eye, Clock, CreditCard } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Alquiler {
  id_alquiler: string;
  fecha_hora_inicio: string;
  fecha_hora_fin_estimada: string;
  fecha_hora_fin_real: string | null;
  monto_total: number;
  estado_alquiler: string;
  estado_pago: string;
  metodo_pago: string | null;
  notas: string | null;
  created_at: string | null;
  turistas: {
    nombres: string;
    apellidos: string;
    email: string;
    telefono: string | null;
  } | null;
}

interface DetalleAlquiler {
  id_detalle: string;
  horas_alquiladas: number;
  precio_por_hora: number;
  subtotal: number;
  recursos: {
    nombre: string;
    codigo_identificacion: string;
  } | null;
}

const estadoAlquilerOptions = [
  { value: 'activo', label: 'Activo', color: 'bg-primary text-primary-foreground' },
  { value: 'completado', label: 'Completado', color: 'bg-success text-success-foreground' },
  { value: 'cancelado', label: 'Cancelado', color: 'bg-destructive text-destructive-foreground' },
];

const estadoPagoOptions = [
  { value: 'pendiente', label: 'Pendiente', color: 'bg-warning text-warning-foreground' },
  { value: 'pagado', label: 'Pagado', color: 'bg-success text-success-foreground' },
  { value: 'reembolsado', label: 'Reembolsado', color: 'bg-muted text-muted-foreground' },
];

export default function AlquileresPage() {
  const [alquileres, setAlquileres] = useState<Alquiler[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEstado, setFilterEstado] = useState<string>('todos');
  const [selectedAlquiler, setSelectedAlquiler] = useState<Alquiler | null>(null);
  const [detalles, setDetalles] = useState<DetalleAlquiler[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    fetchAlquileres();
  }, []);

  async function fetchAlquileres() {
    try {
      const { data, error } = await supabase
        .from('alquileres')
        .select('*, turistas(nombres, apellidos, email, telefono)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAlquileres(data || []);
    } catch (error) {
      console.error('Error fetching alquileres:', error);
      toast.error('Error al cargar alquileres');
    } finally {
      setLoading(false);
    }
  }

  async function fetchDetalles(alquilerId: string) {
    setDetailsLoading(true);
    try {
      const { data, error } = await supabase
        .from('detalle_alquileres')
        .select('*, recursos(nombre, codigo_identificacion)')
        .eq('id_alquiler', alquilerId);

      if (error) throw error;
      setDetalles(data || []);
    } catch (error) {
      console.error('Error fetching detalles:', error);
      toast.error('Error al cargar detalles');
    } finally {
      setDetailsLoading(false);
    }
  }

  function openDetailsDialog(alquiler: Alquiler) {
    setSelectedAlquiler(alquiler);
    fetchDetalles(alquiler.id_alquiler);
  }

  async function updateEstadoAlquiler(alquilerId: string, nuevoEstado: string) {
    try {
      const updateData: Record<string, string> = { estado_alquiler: nuevoEstado };
      if (nuevoEstado === 'completado') {
        updateData.fecha_hora_fin_real = new Date().toISOString();
      }

      const { error } = await supabase
        .from('alquileres')
        .update(updateData)
        .eq('id_alquiler', alquilerId);

      if (error) throw error;
      toast.success('Estado actualizado');
      fetchAlquileres();
    } catch (error) {
      console.error('Error updating estado:', error);
      toast.error('Error al actualizar estado');
    }
  }

  async function updateEstadoPago(alquilerId: string, nuevoEstado: string) {
    try {
      const { error } = await supabase
        .from('alquileres')
        .update({ estado_pago: nuevoEstado })
        .eq('id_alquiler', alquilerId);

      if (error) throw error;
      toast.success('Estado de pago actualizado');
      fetchAlquileres();
    } catch (error) {
      console.error('Error updating pago:', error);
      toast.error('Error al actualizar pago');
    }
  }

  const filteredAlquileres = alquileres.filter((a) => {
    const matchesSearch =
      a.turistas?.nombres.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.turistas?.apellidos.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.id_alquiler.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = filterEstado === 'todos' || a.estado_alquiler === filterEstado;

    return matchesSearch && matchesFilter;
  });

  function getEstadoBadge(estado: string, options: typeof estadoAlquilerOptions) {
    const option = options.find((o) => o.value === estado);
    return <Badge className={option?.color || 'bg-muted'}>{option?.label || estado}</Badge>;
  }

  return (
    <DashboardLayout title="Alquileres" subtitle="Historial y gestión de alquileres">
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Historial de Alquileres
            </CardTitle>
            <div className="flex gap-3">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={filterEstado} onValueChange={setFilterEstado}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filtrar..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {estadoAlquilerOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : filteredAlquileres.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Fecha Inicio</TableHead>
                  <TableHead>Fin Estimado</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Pago</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAlquileres.map((alquiler) => (
                  <TableRow key={alquiler.id_alquiler}>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {alquiler.turistas?.nombres} {alquiler.turistas?.apellidos}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {alquiler.turistas?.email}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {format(new Date(alquiler.fecha_hora_inicio), 'dd/MM/yyyy HH:mm', {
                        locale: es,
                      })}
                    </TableCell>
                    <TableCell>
                      {format(new Date(alquiler.fecha_hora_fin_estimada), 'dd/MM/yyyy HH:mm', {
                        locale: es,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      S/ {Number(alquiler.monto_total).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={alquiler.estado_alquiler}
                        onValueChange={(val) => updateEstadoAlquiler(alquiler.id_alquiler, val)}
                      >
                        <SelectTrigger className="w-32 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {estadoAlquilerOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={alquiler.estado_pago}
                        onValueChange={(val) => updateEstadoPago(alquiler.id_alquiler, val)}
                      >
                        <SelectTrigger className="w-32 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {estadoPagoOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openDetailsDialog(alquiler)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No hay alquileres registrados</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedAlquiler} onOpenChange={() => setSelectedAlquiler(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Detalle del Alquiler
            </DialogTitle>
          </DialogHeader>
          {selectedAlquiler && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Cliente</p>
                  <p className="font-medium">
                    {selectedAlquiler.turistas?.nombres} {selectedAlquiler.turistas?.apellidos}
                  </p>
                  <p className="text-sm text-muted-foreground">{selectedAlquiler.turistas?.email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Contacto</p>
                  <p className="font-medium">{selectedAlquiler.turistas?.telefono || '-'}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Inicio</p>
                    <p className="font-medium text-sm">
                      {format(new Date(selectedAlquiler.fecha_hora_inicio), 'dd/MM/yyyy HH:mm')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Fin Estimado</p>
                    <p className="font-medium text-sm">
                      {format(new Date(selectedAlquiler.fecha_hora_fin_estimada), 'dd/MM/yyyy HH:mm')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Método Pago</p>
                    <p className="font-medium text-sm">{selectedAlquiler.metodo_pago || '-'}</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Recursos Alquilados</h4>
                {detailsLoading ? (
                  <div className="h-20 bg-muted animate-pulse rounded-lg" />
                ) : detalles.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Recurso</TableHead>
                        <TableHead className="text-center">Horas</TableHead>
                        <TableHead className="text-right">Precio/Hora</TableHead>
                        <TableHead className="text-right">Subtotal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detalles.map((detalle) => (
                        <TableRow key={detalle.id_detalle}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{detalle.recursos?.nombre}</p>
                              <p className="text-xs text-muted-foreground font-mono">
                                {detalle.recursos?.codigo_identificacion}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">{detalle.horas_alquiladas}</TableCell>
                          <TableCell className="text-right">
                            S/ {Number(detalle.precio_por_hora).toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            S/ {Number(detalle.subtotal).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-muted-foreground text-center py-4">Sin detalles</p>
                )}
              </div>

              <div className="flex justify-between items-center p-4 bg-primary/5 rounded-lg">
                <span className="font-semibold">Total</span>
                <span className="text-2xl font-bold text-primary">
                  S/ {Number(selectedAlquiler.monto_total).toFixed(2)}
                </span>
              </div>

              {selectedAlquiler.notas && (
                <div>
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
