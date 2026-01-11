import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Package, Clock, MapPin, Waves, ShoppingCart, Star, Search, 
  X, Calendar as CalendarIcon, AlertCircle, CheckCircle2, Loader2,
  Plus, Minus, Trash2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, addHours, isAfter, parseISO, isBefore, startOfDay, set } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface Recurso {
  id_recurso: string;
  nombre: string;
  descripcion: string | null;
  estado: string;
  ubicacion: string | null;
  imagen_url: string | null;
  tarifa_hora_override: number | null;
  categorias: {
    id_categoria: string;
    nombre: string;
    tarifa_hora: number;
  } | null;
}

interface AlquilerActivo {
  id_recurso: string;
  fecha_hora_inicio: string;
  fecha_hora_fin_estimada: string;
}

interface CartItem {
  recurso: Recurso;
}

interface Categoria {
  id_categoria: string;
  nombre: string;
}

// Generar opciones de hora (6:00 AM a 10:00 PM)
const generateHourOptions = () => {
  const hours = [];
  for (let i = 6; i <= 22; i++) {
    hours.push({
      value: i,
      label: `${i.toString().padStart(2, '0')}:00`
    });
  }
  return hours;
};

const HOUR_OPTIONS = generateHourOptions();

export default function CatalogoPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [alquileresActivos, setAlquileresActivos] = useState<AlquilerActivo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  
  // Fecha y hora seleccionada - por defecto hoy y hora actual
  const now = new Date();
  const currentHour = Math.max(6, Math.min(now.getHours(), 21));
  const [selectedDate, setSelectedDate] = useState<Date>(now);
  const [startHour, setStartHour] = useState<number>(currentHour);
  const [endHour, setEndHour] = useState<number>(Math.min(currentHour + 2, 22));
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('all');
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  // Validar horas cuando cambian
  useEffect(() => {
    if (endHour <= startHour) {
      setEndHour(Math.min(startHour + 1, 22));
    }
  }, [startHour, endHour]);

  async function fetchData() {
    try {
      setLoading(true);
      
      // Fetch recursos con categorías
      const { data: recursosData, error: recursosError } = await supabase
        .from('recursos')
        .select('*, categorias(*)')
        .order('nombre');

      if (recursosError) throw recursosError;
      
      // Fetch categorías
      const { data: categoriasData, error: categoriasError } = await supabase
        .from('categorias')
        .select('id_categoria, nombre')
        .order('nombre');

      if (categoriasError) throw categoriasError;
      
      // Fetch alquileres activos para ver disponibilidad
      const { data: alquileresData, error: alquileresError } = await supabase
        .from('detalle_alquileres')
        .select(`
          id_recurso,
          alquileres!inner(
            estado_alquiler,
            fecha_hora_inicio,
            fecha_hora_fin_estimada
          )
        `)
        .eq('alquileres.estado_alquiler', 'activo');

      if (alquileresError) throw alquileresError;
      
      // Procesar alquileres activos
      const activos: AlquilerActivo[] = (alquileresData || []).map((item: any) => ({
        id_recurso: item.id_recurso,
        fecha_hora_inicio: item.alquileres.fecha_hora_inicio,
        fecha_hora_fin_estimada: item.alquileres.fecha_hora_fin_estimada
      }));
      
      setRecursos(recursosData as Recurso[]);
      setCategorias(categoriasData || []);
      setAlquileresActivos(activos);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los recursos',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  const getTarifa = (recurso: Recurso) => {
    return recurso.tarifa_hora_override ?? recurso.categorias?.tarifa_hora ?? 0;
  };

  // Obtener fecha/hora de inicio y fin del periodo seleccionado
  const getSelectedPeriod = () => {
    const inicio = set(selectedDate, { hours: startHour, minutes: 0, seconds: 0, milliseconds: 0 });
    const fin = set(selectedDate, { hours: endHour, minutes: 0, seconds: 0, milliseconds: 0 });
    return { inicio, fin };
  };

  const getTotalHours = () => endHour - startHour;

  // Verificar si un recurso está disponible en el periodo seleccionado
  const getDisponibilidad = (recursoId: string): { disponible: boolean; conflicto?: AlquilerActivo } => {
    const { inicio, fin } = getSelectedPeriod();
    
    // Buscar alquileres que se solapan con el periodo seleccionado
    const conflicto = alquileresActivos.find(a => {
      if (a.id_recurso !== recursoId) return false;
      
      const alquilerInicio = parseISO(a.fecha_hora_inicio);
      const alquilerFin = parseISO(a.fecha_hora_fin_estimada);
      
      // Verificar si ya pasó
      if (isAfter(now, alquilerFin)) return false;
      
      // Verificar solapamiento
      const haySolapamiento = isBefore(inicio, alquilerFin) && isAfter(fin, alquilerInicio);
      return haySolapamiento;
    });
    
    return { disponible: !conflicto, conflicto };
  };

  const addToCart = (recurso: Recurso) => {
    const existing = cart.find(item => item.recurso.id_recurso === recurso.id_recurso);
    if (existing) {
      toast({
        title: 'Ya en el carrito',
        description: `${recurso.nombre} ya está en tu carrito`,
      });
      return;
    }
    setCart([...cart, { recurso }]);
    toast({
      title: 'Agregado al carrito',
      description: `${recurso.nombre} añadido`,
    });
  };

  const removeFromCart = (recursoId: string) => {
    setCart(cart.filter(item => item.recurso.id_recurso !== recursoId));
  };

  const isInCart = (recursoId: string) => {
    return cart.some(item => item.recurso.id_recurso === recursoId);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (getTarifa(item.recurso) * getTotalHours()), 0);

  const proceedToCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: 'Carrito vacío',
        description: 'Agrega al menos un equipo para continuar',
        variant: 'destructive',
      });
      return;
    }

    if (getTotalHours() < 1) {
      toast({
        title: 'Horario inválido',
        description: 'La hora de fin debe ser mayor que la hora de inicio',
        variant: 'destructive',
      });
      return;
    }

    const { inicio, fin } = getSelectedPeriod();
    
    // Guardar carrito y periodo en sessionStorage
    sessionStorage.setItem('rental_cart', JSON.stringify({
      items: cart.map(item => ({
        recursoId: item.recurso.id_recurso,
        nombre: item.recurso.nombre,
        tarifaHora: getTarifa(item.recurso),
        imagenUrl: item.recurso.imagen_url
      })),
      fechaInicio: inicio.toISOString(),
      fechaFin: fin.toISOString(),
      horas: getTotalHours()
    }));
    
    navigate('/dashboard/checkout');
  };

  // Filtrar recursos
  const filteredRecursos = recursos.filter(recurso => {
    const matchesSearch = recurso.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      recurso.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategoria = selectedCategoria === 'all' || 
      recurso.categorias?.id_categoria === selectedCategoria;
    
    const disp = getDisponibilidad(recurso.id_recurso);
    const matchesAvailable = !showOnlyAvailable || disp.disponible;
    
    return matchesSearch && matchesCategoria && matchesAvailable;
  });

  return (
    <DashboardLayout title="Catálogo de Equipos" subtitle="Selecciona los equipos que deseas alquilar">
      {/* Selector de fecha y hora */}
      <Card className="mb-6 border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarIcon className="w-5 h-5 text-primary" />
            Selecciona fecha y horario del alquiler
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
            {/* Selector de fecha */}
            <div className="space-y-2">
              <Label>Fecha</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-[200px] justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccionar</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    disabled={(date) => isBefore(startOfDay(date), startOfDay(now))}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Hora inicio */}
            <div className="space-y-2">
              <Label>Desde</Label>
              <Select value={startHour.toString()} onValueChange={(v) => setStartHour(parseInt(v))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOUR_OPTIONS.map((h) => (
                    <SelectItem key={h.value} value={h.value.toString()}>
                      {h.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Hora fin */}
            <div className="space-y-2">
              <Label>Hasta</Label>
              <Select value={endHour.toString()} onValueChange={(v) => setEndHour(parseInt(v))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOUR_OPTIONS.filter(h => h.value > startHour).map((h) => (
                    <SelectItem key={h.value} value={h.value.toString()}>
                      {h.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Resumen */}
            <div className="flex items-center gap-4 px-4 py-2 bg-primary/10 rounded-lg">
              <Clock className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-medium">{getTotalHours()} hora(s)</p>
                <p className="text-xs text-muted-foreground">
                  {format(getSelectedPeriod().inicio, "d MMM, HH:mm", { locale: es })} - {format(getSelectedPeriod().fin, "HH:mm", { locale: es })}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar equipos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={selectedCategoria} onValueChange={setSelectedCategoria}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categorias.map((cat) => (
                  <SelectItem key={cat.id_categoria} value={cat.id_categoria}>
                    {cat.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={showOnlyAvailable ? 'default' : 'outline'}
              onClick={() => setShowOnlyAvailable(!showOnlyAvailable)}
              className="whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Solo disponibles
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Carrito flotante */}
      {cart.length > 0 && (
        <Card className="mb-6 border-primary bg-primary/5 sticky top-4 z-40">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 cursor-pointer" onClick={() => setShowCart(!showCart)}>
                <div className="relative">
                  <ShoppingCart className="w-6 h-6 text-primary" />
                  <Badge className="absolute -top-2 -right-2 w-5 h-5 p-0 flex items-center justify-center text-xs">
                    {cart.length}
                  </Badge>
                </div>
                <div>
                  <p className="font-semibold">{cart.length} equipo(s) × {getTotalHours()} hora(s)</p>
                  <p className="text-sm text-muted-foreground">
                    Total: S/ {cartTotal.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowCart(!showCart)}>
                  {showCart ? 'Ocultar' : 'Ver carrito'}
                </Button>
                <Button variant="ocean" onClick={proceedToCheckout}>
                  Continuar Reserva
                </Button>
              </div>
            </div>

            {/* Detalle del carrito */}
            {showCart && (
              <div className="mt-4 pt-4 border-t border-border space-y-3">
                <div className="bg-muted/50 rounded-lg p-3 text-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <CalendarIcon className="w-4 h-4 text-primary" />
                    <span className="font-medium">Horario seleccionado:</span>
                  </div>
                  <p className="text-muted-foreground">
                    {format(getSelectedPeriod().inicio, "EEEE d 'de' MMMM, HH:mm", { locale: es })} - {format(getSelectedPeriod().fin, "HH:mm", { locale: es })}
                  </p>
                </div>
                {cart.map((item) => (
                  <div key={item.recurso.id_recurso} className="flex items-center gap-4 bg-background rounded-lg p-3">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      {item.recurso.imagen_url ? (
                        <img src={item.recurso.imagen_url} alt={item.recurso.nombre} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Waves className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.recurso.nombre}</p>
                      <p className="text-sm text-muted-foreground">S/ {getTarifa(item.recurso)}/hora × {getTotalHours()}h</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">S/ {(getTarifa(item.recurso) * getTotalHours()).toFixed(2)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeFromCart(item.recurso.id_recurso)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Grid de recursos */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filteredRecursos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecursos.map((recurso) => {
            const disp = getDisponibilidad(recurso.id_recurso);
            const inCart = isInCart(recurso.id_recurso);
            const tarifa = getTarifa(recurso);
            
            return (
              <Card 
                key={recurso.id_recurso}
                className={`group overflow-hidden transition-all duration-300 ${
                  inCart 
                    ? 'ring-2 ring-primary shadow-glow' 
                    : !disp.disponible
                    ? 'opacity-75'
                    : 'card-hover'
                }`}
              >
                <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                  {recurso.imagen_url ? (
                    <img 
                      src={recurso.imagen_url} 
                      alt={recurso.nombre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-ocean-light">
                      <Waves className="w-12 h-12 text-primary/50" />
                    </div>
                  )}
                  
                  {/* Badge de estado */}
                  {disp.disponible ? (
                    <Badge className="absolute top-3 right-3 bg-success text-white">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Disponible
                    </Badge>
                  ) : (
                    <Badge className="absolute top-3 right-3 bg-warning text-warning-foreground">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Ocupado
                    </Badge>
                  )}
                  
                  {/* Overlay si está en carrito */}
                  {inCart && (
                    <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <Star className="w-6 h-6" />
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="p-4">
                  <Badge variant="outline" className="text-xs mb-2">
                    {recurso.categorias?.nombre || 'General'}
                  </Badge>
                  <h3 className="font-semibold mb-1 group-hover:text-primary transition-colors">
                    {recurso.nombre}
                  </h3>
                  {recurso.descripcion && (
                    <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                      {recurso.descripcion}
                    </p>
                  )}
                  {recurso.ubicacion && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                      <MapPin className="w-3 h-3" />
                      {recurso.ubicacion}
                    </div>
                  )}
                  
                  {/* Info de disponibilidad si está ocupado */}
                  {!disp.disponible && disp.conflicto && (
                    <div className="bg-warning/10 text-warning-foreground rounded-lg p-2 mb-3 text-xs">
                      <div className="flex items-center gap-1 font-medium">
                        <CalendarIcon className="w-3 h-3" />
                        Reservado hasta:
                      </div>
                      <p className="mt-1">
                        {format(parseISO(disp.conflicto.fecha_hora_fin_estimada), "EEEE d 'de' MMMM, HH:mm", { locale: es })}
                      </p>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-primary" />
                        <span className="font-bold text-primary">S/ {tarifa}</span>
                        <span className="text-xs text-muted-foreground">/hora</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {getTotalHours()}h = S/ {(tarifa * getTotalHours()).toFixed(2)}
                      </p>
                    </div>
                    
                    {disp.disponible ? (
                      inCart ? (
                        <Button 
                          size="sm" 
                          variant="destructive"
                          onClick={() => removeFromCart(recurso.id_recurso)}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Quitar
                        </Button>
                      ) : (
                        <Button 
                          size="sm" 
                          variant="ocean"
                          onClick={() => addToCart(recurso)}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Agregar
                        </Button>
                      )
                    ) : (
                      <Button size="sm" variant="outline" disabled>
                        No disponible
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No se encontraron equipos</h3>
          <p className="text-muted-foreground">Intenta con otros filtros o fecha/hora</p>
        </Card>
      )}
    </DashboardLayout>
  );
}
