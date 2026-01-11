import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Waves, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

const signupSchema = loginSchema.extend({
  nombres: z.string().min(2, 'Ingresa tu nombre'),
  apellidos: z.string().min(2, 'Ingresa tus apellidos'),
  num_documento: z.string().min(8, 'Documento inválido'),
  tipo_documento: z.string().min(1, 'Selecciona tipo de documento'),
  nacionalidad: z.string().min(2, 'Ingresa tu nacionalidad'),
  telefono: z.string().optional(),
});

export default function Auth() {
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(searchParams.get('mode') === 'signup');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    nombres: '',
    apellidos: '',
    num_documento: '',
    tipo_documento: 'DNI',
    nacionalidad: 'Peruana',
    telefono: '',
  });

  const navigate = useNavigate();
  const { signIn, signUp, user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      if (isSignUp) {
        const result = signupSchema.safeParse(formData);
        if (!result.success) {
          const fieldErrors: Record<string, string> = {};
          result.error.errors.forEach(err => {
            if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
          });
          setErrors(fieldErrors);
          setLoading(false);
          return;
        }

        const { error } = await signUp(formData.email, formData.password, {
          nombres: formData.nombres,
          apellidos: formData.apellidos,
          num_documento: formData.num_documento,
          tipo_documento: formData.tipo_documento,
          nacionalidad: formData.nacionalidad,
          telefono: formData.telefono || undefined,
        });

        if (error) {
          if (error.message.includes('already registered')) {
            toast({
              title: 'Usuario ya registrado',
              description: 'Este correo ya tiene una cuenta. Intenta iniciar sesión.',
              variant: 'destructive',
            });
          } else {
            toast({
              title: 'Error al registrarse',
              description: error.message,
              variant: 'destructive',
            });
          }
        } else {
          toast({
            title: '¡Cuenta creada!',
            description: 'Bienvenido a NorteRent. Ahora puedes explorar nuestro catálogo.',
          });
          navigate('/dashboard');
        }
      } else {
        const result = loginSchema.safeParse(formData);
        if (!result.success) {
          const fieldErrors: Record<string, string> = {};
          result.error.errors.forEach(err => {
            if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
          });
          setErrors(fieldErrors);
          setLoading(false);
          return;
        }

        const { error } = await signIn(formData.email, formData.password);

        if (error) {
          if (error.message.includes('Invalid login')) {
            toast({
              title: 'Credenciales inválidas',
              description: 'El correo o contraseña son incorrectos.',
              variant: 'destructive',
            });
          } else {
            toast({
              title: 'Error al iniciar sesión',
              description: error.message,
              variant: 'destructive',
            });
          }
        } else {
          toast({
            title: '¡Bienvenido!',
            description: 'Has iniciado sesión correctamente.',
          });
          navigate('/dashboard');
        }
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Ocurrió un error inesperado. Intenta de nuevo.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-8">
            <Waves className="w-8 h-8 text-primary" />
            <span className="text-xl font-display font-bold">NorteRent</span>
          </Link>

          <Card className="border-border/50 shadow-medium">
            <CardHeader>
              <CardTitle className="text-2xl font-display">
                {isSignUp ? 'Crear Cuenta' : 'Iniciar Sesión'}
              </CardTitle>
              <CardDescription>
                {isSignUp 
                  ? 'Regístrate para alquilar equipos turísticos' 
                  : 'Accede a tu cuenta para continuar'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="nombres">Nombres</Label>
                        <Input
                          id="nombres"
                          value={formData.nombres}
                          onChange={e => handleChange('nombres', e.target.value)}
                          placeholder="Juan"
                          disabled={loading}
                        />
                        {errors.nombres && <p className="text-xs text-destructive">{errors.nombres}</p>}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="apellidos">Apellidos</Label>
                        <Input
                          id="apellidos"
                          value={formData.apellidos}
                          onChange={e => handleChange('apellidos', e.target.value)}
                          placeholder="Pérez García"
                          disabled={loading}
                        />
                        {errors.apellidos && <p className="text-xs text-destructive">{errors.apellidos}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="tipo_documento">Tipo Documento</Label>
                        <Select 
                          value={formData.tipo_documento}
                          onValueChange={val => handleChange('tipo_documento', val)}
                          disabled={loading}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DNI">DNI</SelectItem>
                            <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                            <SelectItem value="Carnet Extranjería">Carnet de Extranjería</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="num_documento">N° Documento</Label>
                        <Input
                          id="num_documento"
                          value={formData.num_documento}
                          onChange={e => handleChange('num_documento', e.target.value)}
                          placeholder="12345678"
                          disabled={loading}
                        />
                        {errors.num_documento && <p className="text-xs text-destructive">{errors.num_documento}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="nacionalidad">Nacionalidad</Label>
                        <Input
                          id="nacionalidad"
                          value={formData.nacionalidad}
                          onChange={e => handleChange('nacionalidad', e.target.value)}
                          placeholder="Peruana"
                          disabled={loading}
                        />
                        {errors.nacionalidad && <p className="text-xs text-destructive">{errors.nacionalidad}</p>}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="telefono">Teléfono (opcional)</Label>
                        <Input
                          id="telefono"
                          value={formData.telefono}
                          onChange={e => handleChange('telefono', e.target.value)}
                          placeholder="987654321"
                          disabled={loading}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Correo Electrónico</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={e => handleChange('email', e.target.value)}
                    placeholder="juan@ejemplo.com"
                    disabled={loading}
                  />
                  {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={e => handleChange('password', e.target.value)}
                      placeholder="••••••••"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
                </div>

                <Button 
                  type="submit" 
                  variant="ocean" 
                  className="w-full" 
                  size="lg"
                  disabled={loading}
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSignUp ? 'Crear Cuenta' : 'Iniciar Sesión'}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  {isSignUp 
                    ? '¿Ya tienes cuenta? Inicia sesión' 
                    : '¿No tienes cuenta? Regístrate'}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right side - Decorative */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-8" style={{ background: 'var(--gradient-hero)' }}>
        <div className="text-center text-white max-w-md">
          <Waves className="w-16 h-16 mx-auto mb-8 animate-float" />
          <h2 className="text-3xl font-display font-bold mb-4">
            Aventura en la Costa Norte
          </h2>
          <p className="text-white/80">
            Explora las mejores playas del Perú con nuestros equipos de alquiler. 
            Cuatrimotos, motos acuáticas, surf y más te esperan.
          </p>
        </div>
      </div>
    </div>
  );
}
