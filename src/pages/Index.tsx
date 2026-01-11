import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Waves, MapPin, Clock, Star, ChevronRight, Shield, Users, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import heroImage from '@/assets/hero-beach.jpg';

interface Categoria {
  id_categoria: string;
  nombre: string;
  descripcion: string | null;
  tarifa_hora: number;
  imagen_url: string | null;
}

interface Recurso {
  id_recurso: string;
  nombre: string;
  descripcion: string | null;
  estado: string;
  ubicacion: string | null;
  imagen_url: string | null;
  tarifa_hora_override: number | null;
  categorias: Categoria | null;
}

export default function Index() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [catRes, recRes] = await Promise.all([
          supabase.from('categorias').select('*').limit(6),
          supabase.from('recursos').select('*, categorias(*)').eq('estado', 'disponible').limit(8),
        ]);

        if (catRes.data) setCategorias(catRes.data);
        if (recRes.data) setRecursos(recRes.data as Recurso[]);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const getTarifa = (recurso: Recurso) => {
    return recurso.tarifa_hora_override ?? recurso.categorias?.tarifa_hora ?? 0;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-strong">
        <div className="container-custom flex items-center justify-between h-16 px-4">
          <Link to="/" className="flex items-center gap-2">
            <Waves className="w-8 h-8 text-primary" />
            <span className="text-xl font-display font-bold text-foreground">NorteRent</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#catalogo" className="text-muted-foreground hover:text-foreground transition-colors">Catálogo</a>
            <a href="#como-funciona" className="text-muted-foreground hover:text-foreground transition-colors">Cómo Funciona</a>
            <a href="#ubicaciones" className="text-muted-foreground hover:text-foreground transition-colors">Ubicaciones</a>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Iniciar Sesión</Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button variant="ocean" size="sm">Registrarse</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroImage})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/40 to-background" />
        </div>

        <div className="relative z-10 container-custom px-4 text-center">
          <Badge variant="secondary" className="mb-6 animate-fade-up">
            <Sparkles className="w-3 h-3 mr-1" />
            Costa Norte del Perú
          </Badge>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold mb-6 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            <span className="text-foreground">Vive la</span>{' '}
            <span className="gradient-text">Aventura</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 animate-fade-up" style={{ animationDelay: '0.2s' }}>
            Alquila vehículos y equipos turísticos por horas. Cuatrimotos, motos acuáticas, 
            bicicletas, equipos de surf y más en las mejores playas del norte peruano.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-up" style={{ animationDelay: '0.3s' }}>
            <Link to="/auth?mode=signup">
              <Button variant="ocean" size="xl" className="w-full sm:w-auto">
                Comenzar Aventura
                <ChevronRight className="w-5 h-5" />
              </Button>
            </Link>
            <a href="#catalogo">
              <Button variant="glass" size="xl" className="w-full sm:w-auto">
                Ver Catálogo
              </Button>
            </a>
          </div>

          <div className="grid grid-cols-3 gap-8 mt-16 max-w-xl mx-auto animate-fade-up" style={{ animationDelay: '0.4s' }}>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">50+</div>
              <div className="text-sm text-muted-foreground">Equipos</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">10+</div>
              <div className="text-sm text-muted-foreground">Ubicaciones</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">24/7</div>
              <div className="text-sm text-muted-foreground">Disponible</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="catalogo" className="section-padding bg-muted/30">
        <div className="container-custom">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4">Nuestro Catálogo</Badge>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Categorías de Equipos
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Descubre nuestra variedad de vehículos y equipos para tu aventura perfecta
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="h-48 animate-pulse bg-muted" />
              ))}
            </div>
          ) : categorias.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categorias.map((cat, index) => (
                <Card 
                  key={cat.id_categoria} 
                  className="group p-6 card-hover cursor-pointer bg-card border-border/50"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Waves className="w-6 h-6 text-primary" />
                    </div>
                    <Badge variant="secondary">
                      S/ {cat.tarifa_hora}/hora
                    </Badge>
                  </div>
                  <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">
                    {cat.nombre}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {cat.descripcion || 'Equipos de primera calidad para tu aventura'}
                  </p>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Las categorías estarán disponibles pronto</p>
              <Link to="/auth" className="mt-4 inline-block">
                <Button variant="ocean">Regístrate para ser notificado</Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Featured Resources */}
      {recursos.length > 0 && (
        <section className="section-padding">
          <div className="container-custom">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4">Disponibles Ahora</Badge>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
                Equipos Destacados
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {recursos.map((recurso, index) => (
                <Card 
                  key={recurso.id_recurso}
                  className="group overflow-hidden card-hover"
                  style={{ animationDelay: `${index * 0.05}s` }}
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
                    <Badge className="absolute top-3 right-3 bg-success text-white">
                      Disponible
                    </Badge>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-xs">
                        {recurso.categorias?.nombre || 'General'}
                      </Badge>
                    </div>
                    <h3 className="font-semibold mb-1 group-hover:text-primary transition-colors">
                      {recurso.nombre}
                    </h3>
                    {recurso.ubicacion && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                        <MapPin className="w-3 h-3" />
                        {recurso.ubicacion}
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-primary" />
                        <span className="font-bold text-primary">S/ {getTarifa(recurso)}</span>
                        <span className="text-xs text-muted-foreground">/hora</span>
                      </div>
                      <Link to="/auth?mode=signup">
                        <Button size="sm" variant="ocean">Alquilar</Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How it works */}
      <section id="como-funciona" className="section-padding bg-muted/30">
        <div className="container-custom">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">Simple y Rápido</Badge>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              ¿Cómo Funciona?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Regístrate',
                description: 'Crea tu cuenta en segundos con tu documento de identidad',
                icon: Users,
              },
              {
                step: '02',
                title: 'Elige tu Equipo',
                description: 'Selecciona uno o varios equipos del catálogo disponible',
                icon: Waves,
              },
              {
                step: '03',
                title: 'Disfruta',
                description: 'Paga fácil y comienza tu aventura de inmediato',
                icon: Star,
              },
            ].map((item, index) => (
              <div 
                key={item.step}
                className="relative text-center p-8"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-6">
                  <item.icon className="w-8 h-8 text-primary" />
                </div>
                <div className="text-5xl font-display font-bold text-primary/20 absolute top-0 right-8">
                  {item.step}
                </div>
                <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="section-padding">
        <div className="container-custom">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-4">Tu Seguridad Primero</Badge>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-6">
                Alquila con Total Confianza
              </h2>
              <p className="text-muted-foreground mb-8">
                Todos nuestros equipos están asegurados y pasan por rigurosos controles 
                de mantenimiento. Además, contamos con personal capacitado para 
                orientarte en tu aventura.
              </p>
              <div className="space-y-4">
                {[
                  'Equipos certificados y en perfecto estado',
                  'Seguro incluido en todos los alquileres',
                  'Atención 24/7 durante tu experiencia',
                  'Múltiples métodos de pago: Yape, Plin, tarjeta',
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center">
                      <Shield className="w-3 h-3 text-success" />
                    </div>
                    <span className="text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-3xl bg-gradient-to-br from-primary/20 via-ocean-light to-sand-light flex items-center justify-center">
                <div className="text-center">
                  <div className="text-6xl font-display font-bold gradient-text mb-2">100%</div>
                  <div className="text-lg text-muted-foreground">Satisfacción Garantizada</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding">
        <div className="container-custom">
          <div 
            className="relative rounded-3xl overflow-hidden p-8 md:p-16 text-center"
            style={{ background: 'var(--gradient-hero)' }}
          >
            <div className="absolute inset-0 bg-[url('/noise.png')] opacity-5" />
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                ¿Listo para la Aventura?
              </h2>
              <p className="text-white/80 max-w-xl mx-auto mb-8">
                Únete a miles de turistas que ya disfrutan de las mejores experiencias 
                en la costa norte del Perú
              </p>
              <Link to="/auth?mode=signup">
                <Button variant="sand" size="xl">
                  Crear Cuenta Gratis
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border">
        <div className="container-custom px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <Waves className="w-6 h-6 text-primary" />
              <span className="font-display font-bold">NorteRent</span>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              © 2024 NorteRent. Alquiler turístico en la costa norte del Perú.
            </p>
            <div className="flex items-center gap-4">
              <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Acceder
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
