import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  User,
  Clock,
  CreditCard,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

type Turista = Tables<'turistas'>;
type Recurso = Tables<'recursos'> & { categorias: { nombre: string; tarifa_hora: number } | null };
type Promocion = Tables<'promociones'>;

interface CarritoItem {
  recurso: Recurso;
  horas: number;
  precioHora: number;
  subtotal: number;
}

const metodosPago = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'yape', label: 'Yape' },
  { value: 'plin', label: 'Plin' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia' },
];

export default function NuevoAlquilerPage() {
  const navigate = useNavigate();
  const [turistas, setTuristas] = useState<Turista[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [selectedTurista, setSelectedTurista] = useState<Turista | null>(null);
  const [turistaSearch, setTuristaSearch] = useState('');
  const [turistaDialogOpen, setTuristaDialogOpen] = useState(false);
  const [carrito, setCarrito] = useState<CarritoItem[]>([]);
  const [horasDefault, setHorasDefault] = useState(1);
  const [selectedPromocion, setSelectedPromocion] = useState<string>('');
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [notas, setNotas] = useState('');

  // New turista form
  const [newTuristaDialogOpen, setNewTuristaDialogOpen] = useState(false);
  const [newTurista, setNewTurista] = useState({
    nombres: '',
    apellidos: '',
    tipo_documento: 'DNI',
    num_documento: '',
    email: '',
    telefono: '',
    nacionalidad: 'Peruana',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [turistasRes, recursosRes, promocionesRes] = await Promise.all([
        supabase.from('turistas').select('*').order('apellidos'),
        supabase
          .from('recursos')
          .select('*, categorias(nombre, tarifa_hora)')
          .eq('estado', 'disponible')
          .order('nombre'),
        supabase
          .from('promociones')
          .select('*')
          .eq('activo', true)
          .order('nombre'),
      ]);

      if (turistasRes.error) throw turistasRes.error;
      if (recursosRes.error) throw recursosRes.error;
      if (promocionesRes.error) throw promocionesRes.error;

      setTuristas(turistasRes.data || []);
      setRecursos(recursosRes.data || []);
      setPromociones(promocionesRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }

  function getPrecioHora(recurso: Recurso): number {
    return recurso.tarifa_hora_override ?? recurso.categorias?.tarifa_hora ?? 0;
  }

  function addToCarrito(recurso: Recurso) {
    if (carrito.find((item) => item.recurso.id_recurso === recurso.id_recurso)) {
      toast.error('Este recurso ya está en el carrito');
      return;
    }

    const precioHora = getPrecioHora(recurso);
    const subtotal = precioHora * horasDefault;

    setCarrito([
      ...carrito,
      {
        recurso,
        horas: horasDefault,
        precioHora,
        subtotal,
      },
    ]);
    toast.success(`${recurso.nombre} agregado al carrito`);
  }

  function updateHoras(recursoId: string, horas: number) {
    if (horas < 1) return;
    setCarrito(
      carrito.map((item) =>
        item.recurso.id_recurso === recursoId
          ? { ...item, horas, subtotal: item.precioHora * horas }
          : item
      )
    );
  }

  function removeFromCarrito(recursoId: string) {
    setCarrito(carrito.filter((item) => item.recurso.id_recurso !== recursoId));
  }

  function getSubtotal(): number {
    return carrito.reduce((sum, item) => sum + item.subtotal, 0);
  }

  function getDescuento(): number {
    if (!selectedPromocion) return 0;
    const promo = promociones.find((p) => p.id_promocion === selectedPromocion);
    if (!promo) return 0;
    return (getSubtotal() * promo.porcentaje_descuento) / 100;
  }

  function getTotal(): number {
    return getSubtotal() - getDescuento();
  }

  const filteredTuristas = turistas.filter(
    (t) =>
      t.nombres.toLowerCase().includes(turistaSearch.toLowerCase()) ||
      t.apellidos.toLowerCase().includes(turistaSearch.toLowerCase()) ||
      t.num_documento.includes(turistaSearch)
  );

  const recursosDisponibles = recursos.filter(
    (r) => !carrito.find((item) => item.recurso.id_recurso === r.id_recurso)
  );

  async function handleCreateTurista(e: React.FormEvent) {
    e.preventDefault();
    
    if (!newTurista.nombres || !newTurista.apellidos || !newTurista.num_documento || !newTurista.email) {
      toast.error('Complete los campos obligatorios');
      return;
    }

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No hay sesión activa');

      const { data, error } = await supabase
        .from('turistas')
        .insert({
          ...newTurista,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setTuristas([...turistas, data]);
      setSelectedTurista(data);
      setNewTuristaDialogOpen(false);
      setNewTurista({
        nombres: '',
        apellidos: '',
        tipo_documento: 'DNI',
        num_documento: '',
        email: '',
        telefono: '',
        nacionalidad: 'Peruana',
      });
      toast.success('Turista registrado correctamente');
    } catch (error: any) {
      console.error('Error creating turista:', error);
      if (error.code === '23505') {
        toast.error('Ya existe un turista con ese documento');
      } else {
        toast.error('Error al registrar turista');
      }
    }
  }

  async function handleSubmit() {
    if (!selectedTurista) {
      toast.error('Seleccione un turista');
      return;
    }
    if (carrito.length === 0) {
      toast.error('Agregue al menos un recurso');
      return;
    }

    setSubmitting(true);

    try {
      const horasMax = Math.max(...carrito.map((item) => item.horas));
      const fechaInicio = new Date();
      const fechaFinEstimada = new Date(fechaInicio.getTime() + horasMax * 60 * 60 * 1000);

      // Create alquiler
      const { data: alquiler, error: alquilerError } = await supabase
        .from('alquileres')
        .insert({
          id_turista: selectedTurista.id_turista,
          fecha_hora_inicio: fechaInicio.toISOString(),
          fecha_hora_fin_estimada: fechaFinEstimada.toISOString(),
          monto_total: getTotal(),
          id_promocion_aplicada: selectedPromocion || null,
          metodo_pago: metodoPago,
          estado_alquiler: 'activo',
          estado_pago: 'pagado',
          notas: notas || null,
        })
        .select()
        .single();

      if (alquilerError) throw alquilerError;

      // Create detalles
      const detalles = carrito.map((item) => ({
        id_alquiler: alquiler.id_alquiler,
        id_recurso: item.recurso.id_recurso,
        horas_alquiladas: item.horas,
        precio_por_hora: item.precioHora,
        subtotal: item.subtotal,
      }));

      const { error: detallesError } = await supabase
        .from('detalle_alquileres')
        .insert(detalles);

      if (detallesError) throw detallesError;

      // Update recursos status
      const recursoIds = carrito.map((item) => item.recurso.id_recurso);
      const { error: updateError } = await supabase
        .from('recursos')
        .update({ estado: 'alquilado' })
        .in('id_recurso', recursoIds);

      if (updateError) throw updateError;

      toast.success('Alquiler registrado correctamente');
      navigate('/dashboard/alquileres');
    } catch (error) {
      console.error('Error creating alquiler:', error);
      toast.error('Error al registrar el alquiler');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <DashboardLayout title="Nuevo Alquiler" subtitle="Registra un nuevo alquiler">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Nuevo Alquiler" subtitle="Registra un nuevo alquiler">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Cliente */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Cliente
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedTurista ? (
                <div className="flex items-center justify-between p-4 bg-success/10 rounded-lg border border-success/20">
                  <div>
                    <p className="font-semibold">
                      {selectedTurista.nombres} {selectedTurista.apellidos}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {selectedTurista.tipo_documento}: {selectedTurista.num_documento}
                    </p>
                    <p className="text-sm text-muted-foreground">{selectedTurista.email}</p>
                  </div>
                  <Button variant="outline" onClick={() => setSelectedTurista(null)}>
                    Cambiar
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Dialog open={turistaDialogOpen} onOpenChange={setTuristaDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex-1 gap-2">
                        <Search className="w-4 h-4" />
                        Buscar Cliente
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                      <DialogHeader>
                        <DialogTitle>Seleccionar Cliente</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            placeholder="Buscar por nombre o documento..."
                            value={turistaSearch}
                            onChange={(e) => setTuristaSearch(e.target.value)}
                            className="pl-9"
                          />
                        </div>
                        <div className="max-h-64 overflow-y-auto space-y-2">
                          {filteredTuristas.length > 0 ? (
                            filteredTuristas.map((turista) => (
                              <div
                                key={turista.id_turista}
                                className="p-3 border rounded-lg cursor-pointer hover:bg-muted transition-colors"
                                onClick={() => {
                                  setSelectedTurista(turista);
                                  setTuristaDialogOpen(false);
                                }}
                              >
                                <p className="font-medium">
                                  {turista.nombres} {turista.apellidos}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {turista.tipo_documento}: {turista.num_documento}
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="text-center text-muted-foreground py-4">
                              No se encontraron resultados
                            </p>
                          )}
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={newTuristaDialogOpen} onOpenChange={setNewTuristaDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="gap-2">
                        <Plus className="w-4 h-4" />
                        Nuevo
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Registrar Nuevo Cliente</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleCreateTurista} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Nombres *</Label>
                            <Input
                              value={newTurista.nombres}
                              onChange={(e) =>
                                setNewTurista({ ...newTurista, nombres: e.target.value })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Apellidos *</Label>
                            <Input
                              value={newTurista.apellidos}
                              onChange={(e) =>
                                setNewTurista({ ...newTurista, apellidos: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Tipo Documento</Label>
                            <Select
                              value={newTurista.tipo_documento}
                              onValueChange={(v) =>
                                setNewTurista({ ...newTurista, tipo_documento: v })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="DNI">DNI</SelectItem>
                                <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                                <SelectItem value="CE">Carné de Extranjería</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Número Documento *</Label>
                            <Input
                              value={newTurista.num_documento}
                              onChange={(e) =>
                                setNewTurista({ ...newTurista, num_documento: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Email *</Label>
                          <Input
                            type="email"
                            value={newTurista.email}
                            onChange={(e) =>
                              setNewTurista({ ...newTurista, email: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Teléfono</Label>
                            <Input
                              value={newTurista.telefono}
                              onChange={(e) =>
                                setNewTurista({ ...newTurista, telefono: e.target.value })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Nacionalidad</Label>
                            <Input
                              value={newTurista.nacionalidad}
                              onChange={(e) =>
                                setNewTurista({ ...newTurista, nacionalidad: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-4">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setNewTuristaDialogOpen(false)}
                          >
                            Cancelar
                          </Button>
                          <Button type="submit">Registrar</Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recursos */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                Recursos Disponibles
              </CardTitle>
              <div className="flex items-center gap-2">
                <Label className="text-sm">Horas por defecto:</Label>
                <Input
                  type="number"
                  min="1"
                  max="24"
                  value={horasDefault}
                  onChange={(e) => setHorasDefault(parseInt(e.target.value) || 1)}
                  className="w-20"
                />
              </div>
            </CardHeader>
            <CardContent>
              {recursosDisponibles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {recursosDisponibles.map((recurso) => (
                    <div
                      key={recurso.id_recurso}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{recurso.nombre}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Badge variant="outline" className="text-xs">
                            {recurso.categorias?.nombre || 'Sin categoría'}
                          </Badge>
                          <span className="font-semibold text-primary">
                            S/ {getPrecioHora(recurso).toFixed(2)}/h
                          </span>
                        </div>
                      </div>
                      <Button size="sm" onClick={() => addToCarrito(recurso)}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  {recursos.length === 0
                    ? 'No hay recursos disponibles'
                    : 'Todos los recursos están en el carrito'}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Carrito */}
        <div className="space-y-6">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                Carrito ({carrito.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {carrito.length > 0 ? (
                <>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {carrito.map((item) => (
                      <div
                        key={item.recurso.id_recurso}
                        className="p-3 border rounded-lg space-y-2"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{item.recurso.nombre}</p>
                            <p className="text-xs text-muted-foreground">
                              S/ {item.precioHora.toFixed(2)}/hora
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive"
                            onClick={() => removeFromCarrito(item.recurso.id_recurso)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() =>
                                updateHoras(item.recurso.id_recurso, item.horas - 1)
                              }
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center font-medium">{item.horas}h</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() =>
                                updateHoras(item.recurso.id_recurso, item.horas + 1)
                              }
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                          <span className="font-bold">S/ {item.subtotal.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t pt-4 space-y-3">
                    <div className="space-y-2">
                      <Label>Promoción</Label>
                      <Select value={selectedPromocion} onValueChange={setSelectedPromocion}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sin promoción" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Sin promoción</SelectItem>
                          {promociones.map((promo) => (
                            <SelectItem key={promo.id_promocion} value={promo.id_promocion}>
                              {promo.nombre} (-{promo.porcentaje_descuento}%)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Método de Pago</Label>
                      <Select value={metodoPago} onValueChange={setMetodoPago}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {metodosPago.map((m) => (
                            <SelectItem key={m.value} value={m.value}>
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Notas</Label>
                      <Textarea
                        value={notas}
                        onChange={(e) => setNotas(e.target.value)}
                        placeholder="Observaciones..."
                        rows={2}
                      />
                    </div>
                  </div>

                  <div className="border-t pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal</span>
                      <span>S/ {getSubtotal().toFixed(2)}</span>
                    </div>
                    {getDescuento() > 0 && (
                      <div className="flex justify-between text-sm text-success">
                        <span>Descuento</span>
                        <span>- S/ {getDescuento().toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span className="text-primary">S/ {getTotal().toFixed(2)}</span>
                    </div>
                  </div>

                  <Button
                    className="w-full gap-2"
                    size="lg"
                    onClick={handleSubmit}
                    disabled={submitting || !selectedTurista}
                  >
                    {submitting ? (
                      'Procesando...'
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Confirmar Alquiler
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <div className="text-center py-8">
                  <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-muted-foreground text-sm">
                    Agregue recursos al carrito
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
