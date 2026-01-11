import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { 
  ShoppingCart, Waves, Clock, FileText, CreditCard, 
  ArrowLeft, ArrowRight, AlertCircle, CheckCircle2, Loader2,
  User, Trash2, Tag, Percent, Printer, Download, Calendar
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface CartData {
  items: {
    recursoId: string;
    nombre: string;
    tarifaHora: number;
    imagenUrl: string | null;
  }[];
  fechaInicio: string;
  fechaFin: string;
  horas: number;
}

interface Promocion {
  id_promocion: string;
  nombre: string;
  descripcion: string | null;
  porcentaje_descuento: number;
}

interface TuristaInfo {
  id_turista: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  num_documento: string;
  tipo_documento: string;
  nacionalidad: string;
}

interface AlquilerConfirmado {
  id_alquiler: string;
  fecha_hora_inicio: string;
  fecha_hora_fin_estimada: string;
  monto_total: number;
  created_at: string;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const boletaRef = useRef<HTMLDivElement>(null);
  
  const [cartData, setCartData] = useState<CartData | null>(null);
  const [turistaInfo, setTuristaInfo] = useState<TuristaInfo | null>(null);
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [selectedPromocion, setSelectedPromocion] = useState<string>('none');
  const [notas, setNotas] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState(1); // 1: Resumen, 2: Contrato, 3: Pago, 4: Boleta
  const [alquilerConfirmado, setAlquilerConfirmado] = useState<AlquilerConfirmado | null>(null);

  useEffect(() => {
    loadData();
  }, [user]);

  async function loadData() {
    try {
      // Cargar carrito de sessionStorage
      const savedCart = sessionStorage.getItem('rental_cart');
      if (!savedCart) {
        navigate('/dashboard');
        return;
      }
      setCartData(JSON.parse(savedCart));

      // Cargar info del turista
      if (user) {
        const { data: turistaData, error: turistaError } = await supabase
          .from('turistas')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (turistaError) throw turistaError;
        setTuristaInfo(turistaData);
      }

      // Cargar promociones activas
      const { data: promocionesData, error: promocionesError } = await supabase
        .from('promociones')
        .select('*')
        .eq('activo', true);

      if (promocionesError) throw promocionesError;
      setPromociones(promocionesData || []);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los datos',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  const removeCartItem = (recursoId: string) => {
    if (!cartData) return;
    const newItems = cartData.items.filter(item => item.recursoId !== recursoId);
    if (newItems.length === 0) {
      sessionStorage.removeItem('rental_cart');
      navigate('/dashboard');
      return;
    }
    const newCartData = { ...cartData, items: newItems };
    setCartData(newCartData);
    sessionStorage.setItem('rental_cart', JSON.stringify(newCartData));
  };

  if (!cartData) {
    return null;
  }

  const subtotal = cartData.items.reduce((sum, item) => sum + (item.tarifaHora * cartData.horas), 0);
  const promocion = promociones.find(p => p.id_promocion === selectedPromocion);
  const descuento = promocion ? (subtotal * promocion.porcentaje_descuento / 100) : 0;
  const total = subtotal - descuento;
  const fechaInicio = parseISO(cartData.fechaInicio);
  const fechaFin = parseISO(cartData.fechaFin);

  const handleConfirmarAlquiler = async () => {
    if (!acceptTerms) {
      toast({
        title: 'Términos requeridos',
        description: 'Debes aceptar los términos y condiciones',
        variant: 'destructive',
      });
      return;
    }

    if (!turistaInfo) {
      toast({
        title: 'Error',
        description: 'No se encontró tu información de turista',
        variant: 'destructive',
      });
      return;
    }

    setProcessing(true);
    try {
      // Crear el alquiler
      const { data: alquilerData, error: alquilerError } = await supabase
        .from('alquileres')
        .insert({
          id_turista: turistaInfo.id_turista,
          fecha_hora_inicio: cartData.fechaInicio,
          fecha_hora_fin_estimada: cartData.fechaFin,
          monto_total: total,
          id_promocion_aplicada: selectedPromocion !== 'none' ? selectedPromocion : null,
          notas: notas || null,
          estado_alquiler: 'activo',
          estado_pago: 'pendiente',
        })
        .select()
        .single();

      if (alquilerError) throw alquilerError;

      // Crear los detalles del alquiler
      const detalles = cartData.items.map(item => ({
        id_alquiler: alquilerData.id_alquiler,
        id_recurso: item.recursoId,
        horas_alquiladas: cartData.horas,
        precio_por_hora: item.tarifaHora,
        subtotal: item.tarifaHora * cartData.horas,
      }));

      const { error: detallesError } = await supabase
        .from('detalle_alquileres')
        .insert(detalles);

      if (detallesError) throw detallesError;

      // Actualizar estado de recursos a 'alquilado'
      for (const item of cartData.items) {
        await supabase
          .from('recursos')
          .update({ estado: 'alquilado' })
          .eq('id_recurso', item.recursoId);
      }

      // Limpiar carrito
      sessionStorage.removeItem('rental_cart');

      // Guardar alquiler confirmado y mostrar boleta
      setAlquilerConfirmado(alquilerData);
      setStep(4);

      toast({
        title: '¡Reserva confirmada!',
        description: 'Tu alquiler ha sido registrado exitosamente',
      });
    } catch (error: any) {
      console.error('Error:', error);
      toast({
        title: 'Error al procesar',
        description: error.message || 'No se pudo completar la reserva',
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <DashboardLayout title="Procesando..." subtitle="">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  // Paso 4: Boleta
  if (step === 4 && alquilerConfirmado) {
    return (
      <DashboardLayout title="¡Reserva Confirmada!" subtitle="Tu boleta de alquiler">
        <div className="max-w-2xl mx-auto">
          {/* Botones de acción */}
          <div className="flex gap-3 mb-6 print:hidden">
            <Button onClick={handlePrint} variant="outline">
              <Printer className="w-4 h-4 mr-2" />
              Imprimir Boleta
            </Button>
            <Button onClick={() => navigate('/dashboard/mis-alquileres')} variant="ocean">
              Ver Mis Alquileres
            </Button>
          </div>

          {/* Boleta */}
          <Card ref={boletaRef} className="print:shadow-none print:border-2 print:border-black">
            <CardContent className="p-8">
              {/* Header */}
              <div className="text-center border-b-2 border-dashed pb-6 mb-6">
                <h1 className="text-2xl font-bold text-primary">NorteRent</h1>
                <p className="text-muted-foreground">Alquiler de Equipos de Playa</p>
                <p className="text-sm text-muted-foreground mt-2">RUC: 20612345678</p>
              </div>

              {/* Título boleta */}
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold">BOLETA DE VENTA</h2>
                <p className="text-sm text-muted-foreground">
                  N° {alquilerConfirmado.id_alquiler.slice(0, 8).toUpperCase()}
                </p>
                <p className="text-sm text-muted-foreground">
                  Fecha: {format(new Date(alquilerConfirmado.created_at), "dd/MM/yyyy HH:mm", { locale: es })}
                </p>
              </div>

              {/* Datos del cliente */}
              <div className="bg-muted/50 rounded-lg p-4 mb-6">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Datos del Cliente
                </h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Nombre:</span>
                    <p className="font-medium">{turistaInfo?.nombres} {turistaInfo?.apellidos}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Documento:</span>
                    <p className="font-medium">{turistaInfo?.tipo_documento}: {turistaInfo?.num_documento}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Email:</span>
                    <p className="font-medium">{turistaInfo?.email}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Teléfono:</span>
                    <p className="font-medium">{turistaInfo?.telefono || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Periodo del alquiler */}
              <div className="bg-primary/5 rounded-lg p-4 mb-6">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  Periodo del Alquiler
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Inicio:</span>
                    <p className="font-medium">{format(fechaInicio, "EEEE d 'de' MMMM, HH:mm", { locale: es })}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Fin:</span>
                    <p className="font-medium">{format(fechaFin, "EEEE d 'de' MMMM, HH:mm", { locale: es })}</p>
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-border">
                  <span className="text-muted-foreground text-sm">Duración:</span>
                  <span className="font-bold text-primary ml-2">{cartData.horas} hora(s)</span>
                </div>
              </div>

              {/* Detalle de equipos */}
              <div className="mb-6">
                <h3 className="font-semibold mb-3">Detalle de Equipos</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Descripción</th>
                      <th className="text-center py-2">Hrs</th>
                      <th className="text-right py-2">P.Unit</th>
                      <th className="text-right py-2">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cartData.items.map((item) => (
                      <tr key={item.recursoId} className="border-b border-dashed">
                        <td className="py-2">{item.nombre}</td>
                        <td className="text-center py-2">{cartData.horas}</td>
                        <td className="text-right py-2">S/ {item.tarifaHora.toFixed(2)}</td>
                        <td className="text-right py-2">S/ {(item.tarifaHora * cartData.horas).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totales */}
              <div className="border-t-2 border-dashed pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>S/ {subtotal.toFixed(2)}</span>
                </div>
                {descuento > 0 && (
                  <div className="flex justify-between text-sm text-success">
                    <span>Descuento ({promocion?.nombre})</span>
                    <span>-S/ {descuento.toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>TOTAL A PAGAR</span>
                  <span className="text-primary">S/ {total.toFixed(2)}</span>
                </div>
              </div>

              {/* Estado de pago */}
              <div className="mt-6 text-center">
                <Badge variant="outline" className="text-lg px-4 py-2">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  PAGO PENDIENTE
                </Badge>
                <p className="text-sm text-muted-foreground mt-2">
                  Realizar el pago al momento de recoger los equipos
                </p>
              </div>

              {/* Footer */}
              <div className="mt-8 pt-6 border-t-2 border-dashed text-center text-xs text-muted-foreground">
                <p>¡Gracias por su preferencia!</p>
                <p className="mt-1">Recuerde devolver los equipos antes de las {format(fechaFin, "HH:mm")}</p>
                <p className="mt-2">Consultas: info@norterent.com | Tel: +51 999 888 777</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Confirmar Reserva" subtitle="Revisa y confirma tu alquiler">
      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-8">
        <div className="flex items-center gap-4">
          {[
            { num: 1, label: 'Resumen', icon: ShoppingCart },
            { num: 2, label: 'Contrato', icon: FileText },
            { num: 3, label: 'Confirmación', icon: CheckCircle2 },
          ].map((s, i) => (
            <div key={s.num} className="flex items-center">
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                  step >= s.num
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                <s.icon className="w-4 h-4" />
                <span className="hidden md:inline font-medium">{s.label}</span>
              </div>
              {i < 2 && (
                <div className={`w-8 h-0.5 mx-2 ${step > s.num ? 'bg-primary' : 'bg-muted'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Panel principal */}
        <div className="lg:col-span-2 space-y-6">
          {step === 1 && (
            <>
              {/* Periodo seleccionado */}
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Calendar className="w-5 h-5 text-primary" />
                    Periodo del Alquiler
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                      <Label className="text-muted-foreground">Fecha y hora de inicio</Label>
                      <p className="font-medium">{format(fechaInicio, "EEEE d 'de' MMMM, HH:mm", { locale: es })}</p>
                    </div>
                    <div className="flex-1">
                      <Label className="text-muted-foreground">Fecha y hora de fin</Label>
                      <p className="font-medium">{format(fechaFin, "EEEE d 'de' MMMM, HH:mm", { locale: es })}</p>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-background rounded-lg">
                      <Clock className="w-5 h-5 text-primary" />
                      <span className="font-bold text-primary">{cartData.horas} hora(s)</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Datos del cliente */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Datos del Cliente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {turistaInfo ? (
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-muted-foreground">Nombre completo</Label>
                        <p className="font-medium">{turistaInfo.nombres} {turistaInfo.apellidos}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Documento</Label>
                        <p className="font-medium">{turistaInfo.tipo_documento}: {turistaInfo.num_documento}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Email</Label>
                        <p className="font-medium">{turistaInfo.email}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Teléfono</Label>
                        <p className="font-medium">{turistaInfo.telefono || 'No registrado'}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No se encontraron datos del cliente</p>
                  )}
                </CardContent>
              </Card>

              {/* Items del carrito */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    Equipos Seleccionados ({cartData.items.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cartData.items.map((item) => (
                    <div key={item.recursoId} className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        {item.imagenUrl ? (
                          <img src={item.imagenUrl} alt={item.nombre} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Waves className="w-8 h-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold">{item.nombre}</p>
                        <p className="text-sm text-muted-foreground">S/ {item.tarifaHora}/hora × {cartData.horas}h</p>
                      </div>
                      <div className="text-right min-w-20">
                        <p className="font-bold text-primary">S/ {(item.tarifaHora * cartData.horas).toFixed(2)}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeCartItem(item.recursoId)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Promociones */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="w-5 h-5" />
                    Promoción (opcional)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Select value={selectedPromocion} onValueChange={setSelectedPromocion}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una promoción" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sin promoción</SelectItem>
                      {promociones.map((promo) => (
                        <SelectItem key={promo.id_promocion} value={promo.id_promocion}>
                          <div className="flex items-center gap-2">
                            <Percent className="w-4 h-4" />
                            {promo.nombre} - {promo.porcentaje_descuento}% OFF
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {promocion && (
                    <p className="text-sm text-success mt-2">
                      {promocion.descripcion || `Ahorra S/ ${descuento.toFixed(2)} con esta promoción`}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Notas */}
              <Card>
                <CardHeader>
                  <CardTitle>Notas adicionales</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="¿Alguna solicitud especial? (opcional)"
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    rows={3}
                  />
                </CardContent>
              </Card>
            </>
          )}

          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Términos y Condiciones del Alquiler
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-6 max-h-96 overflow-y-auto text-sm space-y-4">
                  <h3 className="font-bold text-lg">CONTRATO DE ALQUILER DE EQUIPOS DE PLAYA</h3>
                  
                  <p><strong>ARRENDADOR:</strong> NorteRent S.A.C.</p>
                  <p><strong>ARRENDATARIO:</strong> {turistaInfo?.nombres} {turistaInfo?.apellidos}</p>
                  <p><strong>DOCUMENTO:</strong> {turistaInfo?.tipo_documento} {turistaInfo?.num_documento}</p>
                  <p><strong>FECHA:</strong> {format(fechaInicio, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })}</p>

                  <Separator />

                  <h4 className="font-semibold">CLÁUSULAS:</h4>
                  
                  <p><strong>PRIMERA:</strong> El ARRENDADOR cede en alquiler al ARRENDATARIO los equipos detallados en el presente documento por el tiempo acordado.</p>
                  
                  <p><strong>SEGUNDA:</strong> El ARRENDATARIO se compromete a:</p>
                  <ul className="list-disc pl-6 space-y-1">
                    <li>Utilizar los equipos únicamente para su propósito destinado</li>
                    <li>Devolver los equipos en las mismas condiciones en que fueron entregados</li>
                    <li>No subalquilar ni ceder los equipos a terceros</li>
                    <li>Respetar los horarios de devolución acordados</li>
                  </ul>
                  
                  <p><strong>TERCERA:</strong> En caso de daño, pérdida o robo de los equipos, el ARRENDATARIO se compromete a pagar el valor de reposición según la lista de precios vigente.</p>
                  
                  <p><strong>CUARTA:</strong> El tiempo de alquiler es desde las {format(fechaInicio, 'HH:mm')} hasta las {format(fechaFin, 'HH:mm')} del {format(fechaFin, "d 'de' MMMM", { locale: es })}. El tiempo extra se cobrará según la tarifa por hora vigente.</p>
                  
                  <p><strong>QUINTA:</strong> El ARRENDATARIO declara conocer y aceptar las normas de uso y seguridad de los equipos alquilados.</p>

                  <Separator />

                  <h4 className="font-semibold">EQUIPOS DEL PRESENTE CONTRATO:</h4>
                  <ul className="list-disc pl-6">
                    {cartData.items.map(item => (
                      <li key={item.recursoId}>{item.nombre} - {cartData.horas} hora(s) - S/ {(item.tarifaHora * cartData.horas).toFixed(2)}</li>
                    ))}
                  </ul>
                  
                  <p className="font-bold">TOTAL A PAGAR: S/ {total.toFixed(2)}</p>
                  <p><strong>HORA DE DEVOLUCIÓN:</strong> {format(fechaFin, "HH:mm 'del' d 'de' MMMM", { locale: es })}</p>
                </div>

                <div className="flex items-start gap-3 p-4 bg-primary/5 rounded-lg">
                  <Checkbox
                    id="terms"
                    checked={acceptTerms}
                    onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                  />
                  <label htmlFor="terms" className="text-sm cursor-pointer">
                    He leído y acepto los términos y condiciones del contrato de alquiler. 
                    Entiendo mis responsabilidades como arrendatario y me comprometo a cumplirlas.
                  </label>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Método de Pago
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-warning/10 border border-warning/20 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-warning-foreground">Pago en punto de entrega</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      El pago se realizará al momento de recoger los equipos en nuestro punto de alquiler.
                      Aceptamos efectivo, tarjetas y transferencias.
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <Card className="p-4 border-2 border-primary cursor-pointer">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-2">
                        <CreditCard className="w-6 h-6 text-primary" />
                      </div>
                      <p className="font-medium">Efectivo</p>
                    </div>
                  </Card>
                  <Card className="p-4 border-2 border-muted cursor-pointer hover:border-primary/50 transition-colors">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                        <CreditCard className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <p className="font-medium">Tarjeta</p>
                    </div>
                  </Card>
                  <Card className="p-4 border-2 border-muted cursor-pointer hover:border-primary/50 transition-colors">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                        <CreditCard className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <p className="font-medium">Yape/Plin</p>
                    </div>
                  </Card>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Resumen lateral */}
        <div className="space-y-6">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle>Resumen del Pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                {cartData.items.map(item => (
                  <div key={item.recursoId} className="flex justify-between">
                    <span className="text-muted-foreground">{item.nombre} ({cartData.horas}h)</span>
                    <span>S/ {(item.tarifaHora * cartData.horas).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              
              <Separator />
              
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>S/ {subtotal.toFixed(2)}</span>
              </div>
              
              {descuento > 0 && (
                <div className="flex justify-between text-sm text-success">
                  <span>Descuento ({promocion?.porcentaje_descuento}%)</span>
                  <span>-S/ {descuento.toFixed(2)}</span>
                </div>
              )}
              
              <Separator />
              
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span className="text-primary">S/ {total.toFixed(2)}</span>
              </div>

              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Clock className="w-4 h-4" />
                  <span>Horario del alquiler</span>
                </div>
                <p className="font-medium">{format(fechaInicio, "d MMM HH:mm", { locale: es })} - {format(fechaFin, "HH:mm", { locale: es })}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Devolver antes de las {format(fechaFin, 'HH:mm')}
                </p>
              </div>

              <div className="space-y-2">
                {step > 1 && (
                  <Button variant="outline" className="w-full" onClick={() => setStep(step - 1)}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Volver
                  </Button>
                )}
                
                {step < 3 ? (
                  <Button 
                    variant="ocean" 
                    className="w-full" 
                    onClick={() => setStep(step + 1)}
                    disabled={step === 2 && !acceptTerms}
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button 
                    variant="ocean" 
                    className="w-full" 
                    onClick={handleConfirmarAlquiler}
                    disabled={processing || !acceptTerms}
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Procesando...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Confirmar Reserva
                      </>
                    )}
                  </Button>
                )}
              </div>

              <Button 
                variant="ghost" 
                className="w-full text-muted-foreground" 
                onClick={() => navigate('/dashboard')}
              >
                Cancelar
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
