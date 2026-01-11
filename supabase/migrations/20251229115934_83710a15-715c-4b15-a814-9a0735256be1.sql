-- Crear enum para roles
CREATE TYPE public.app_role AS ENUM ('admin', 'empleado', 'turista');

-- Tabla: Rol
CREATE TABLE public.roles (
  id_rol UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_rol app_role NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insertar roles por defecto
INSERT INTO public.roles (nombre_rol) VALUES 
  ('admin'),
  ('empleado'),
  ('turista');

-- Tabla: user_roles (para asignar roles a usuarios)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Función para verificar rol (security definer para evitar recursión RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Función para obtener rol del usuario
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- Tabla: Turista (perfil extendido)
CREATE TABLE public.turistas (
  id_turista UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  num_documento TEXT NOT NULL,
  tipo_documento TEXT NOT NULL DEFAULT 'DNI',
  nacionalidad TEXT NOT NULL DEFAULT 'Peruana',
  telefono TEXT,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla: Empleados
CREATE TABLE public.empleados (
  id_empleado UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  num_documento TEXT NOT NULL,
  telefono TEXT,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla: Categoria Recursos
CREATE TABLE public.categorias (
  id_categoria UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL UNIQUE,
  descripcion TEXT,
  tarifa_hora DECIMAL(10,2) NOT NULL DEFAULT 0,
  imagen_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla: Recurso
CREATE TABLE public.recursos (
  id_recurso UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_categoria UUID REFERENCES public.categorias(id_categoria) ON DELETE SET NULL,
  codigo_identificacion TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  estado TEXT NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible', 'alquilado', 'mantenimiento')),
  ubicacion TEXT,
  imagen_url TEXT,
  tarifa_hora_override DECIMAL(10,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla: Promocion
CREATE TABLE public.promociones (
  id_promocion UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  descripcion TEXT,
  porcentaje_descuento INTEGER NOT NULL CHECK (porcentaje_descuento >= 0 AND porcentaje_descuento <= 100),
  fecha_inicio DATE,
  fecha_fin DATE,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla: Alquiler
CREATE TABLE public.alquileres (
  id_alquiler UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_turista UUID REFERENCES public.turistas(id_turista) ON DELETE CASCADE NOT NULL,
  fecha_hora_inicio TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  fecha_hora_fin_estimada TIMESTAMP WITH TIME ZONE NOT NULL,
  fecha_hora_fin_real TIMESTAMP WITH TIME ZONE,
  monto_total DECIMAL(10,2) NOT NULL DEFAULT 0,
  id_promocion_aplicada UUID REFERENCES public.promociones(id_promocion),
  metodo_pago TEXT CHECK (metodo_pago IN ('efectivo', 'yape', 'plin', 'tarjeta', 'transferencia')),
  estado_pago TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado_pago IN ('pendiente', 'pagado', 'cancelado')),
  estado_alquiler TEXT NOT NULL DEFAULT 'activo' CHECK (estado_alquiler IN ('activo', 'completado', 'cancelado')),
  notas TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
-- Tabla: Detalle Alquiler
CREATE TABLE public.detalle_alquileres (
  id_detalle UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_alquiler UUID REFERENCES public.alquileres(id_alquiler) ON DELETE CASCADE NOT NULL,
  id_recurso UUID REFERENCES public.recursos(id_recurso) ON DELETE SET NULL NOT NULL,
  horas_alquiladas DECIMAL(4,2) NOT NULL CHECK (horas_alquiladas > 0),
  precio_por_hora DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS en todas las tablas
ALTER TABLE public.roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.turistas DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.empleados DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.recursos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.promociones DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.alquileres DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.detalle_alquileres DISABLE ROW LEVEL SECURITY;


-- Políticas RLS para roles (lectura pública)
CREATE POLICY "Roles son públicos" ON public.roles FOR SELECT USING (true);

-- Políticas RLS para user_roles
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert roles" ON public.user_roles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update roles" ON public.user_roles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete roles" ON public.user_roles FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Políticas RLS para turistas
CREATE POLICY "Turistas pueden ver su propio perfil" ON public.turistas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Turistas pueden actualizar su perfil" ON public.turistas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Turistas pueden crear su perfil" ON public.turistas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins y empleados pueden ver turistas" ON public.turistas FOR SELECT USING (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado')
);
CREATE POLICY "Admins pueden gestionar turistas" ON public.turistas FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Políticas RLS para empleados
CREATE POLICY "Empleados pueden ver su perfil" ON public.empleados FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins pueden gestionar empleados" ON public.empleados FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Políticas RLS para categorias (lectura pública)
CREATE POLICY "Categorias son públicas" ON public.categorias FOR SELECT USING (true);
CREATE POLICY "Admins y empleados pueden gestionar categorias" ON public.categorias FOR ALL USING (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado')
);

-- Políticas RLS para recursos (lectura pública)
CREATE POLICY "Recursos son públicos" ON public.recursos FOR SELECT USING (true);
CREATE POLICY "Admins y empleados pueden gestionar recursos" ON public.recursos FOR ALL USING (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado')
);

-- Políticas RLS para promociones (lectura pública de activas)
CREATE POLICY "Promociones activas son públicas" ON public.promociones FOR SELECT USING (activo = true);
CREATE POLICY "Admins pueden gestionar promociones" ON public.promociones FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Políticas RLS para alquileres
CREATE POLICY "Turistas pueden ver sus alquileres" ON public.alquileres FOR SELECT USING (
  id_turista IN (SELECT id_turista FROM public.turistas WHERE user_id = auth.uid())
);
CREATE POLICY "Empleados y admins pueden ver todos los alquileres" ON public.alquileres FOR SELECT USING (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado')
);
CREATE POLICY "Empleados y admins pueden crear alquileres" ON public.alquileres FOR INSERT WITH CHECK (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado') OR
  id_turista IN (SELECT id_turista FROM public.turistas WHERE user_id = auth.uid())
);
CREATE POLICY "Empleados y admins pueden actualizar alquileres" ON public.alquileres FOR UPDATE USING (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado')
);

-- Políticas RLS para detalle_alquileres
CREATE POLICY "Ver detalle de propios alquileres" ON public.detalle_alquileres FOR SELECT USING (
  id_alquiler IN (
    SELECT a.id_alquiler FROM public.alquileres a
    JOIN public.turistas t ON a.id_turista = t.id_turista
    WHERE t.user_id = auth.uid()
  )
);
CREATE POLICY "Empleados y admins pueden gestionar detalles" ON public.detalle_alquileres FOR ALL USING (
  public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'empleado')
);

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers para updated_at
CREATE TRIGGER update_turistas_updated_at
  BEFORE UPDATE ON public.turistas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_recursos_updated_at
  BEFORE UPDATE ON public.recursos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger para asignar rol de turista automáticamente al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'turista');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


------------------------------
-- Create storage bucket for resource images
INSERT INTO storage.buckets (id, name, public)
VALUES ('recursos', 'recursos', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Anyone can view resource images (public bucket)
CREATE POLICY "Resource images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'recursos');

-- Policy: Admins and employees can upload resource images
CREATE POLICY "Admins and employees can upload resource images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'recursos' 
  AND (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'empleado'::app_role)
  )
);

-- Policy: Admins and employees can update resource images
CREATE POLICY "Admins and employees can update resource images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'recursos' 
  AND (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'empleado'::app_role)
  )
);

-- Policy: Admins and employees can delete resource images
CREATE POLICY "Admins and employees can delete resource images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'recursos' 
  AND (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'empleado'::app_role)
  )
);

-- Enable required extensions for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT * FROM cron.job;

-- 1. Habilitar extensiones requeridas
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- 2. Programar el cron job que ejecuta la edge function cada minuto
SELECT cron.schedule(
  'check-expired-rentals',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://zqugtnpmxeaokczcwqcu.supabase.co/functions/v1/check-expired-rentals',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpxdWd0bnBteGVhb2tjemN3cWN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMTUzOTgsImV4cCI6MjA4MjU5MTM5OH0.savav0rxdzuLorGroNfxyq84YmCI8dvs4N0Vvd5u3Iw"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);

SELECT cron.schedule(
  'check-expired-rentals-job',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://aqtcvkmeehbylzdcwcrt.supabase.co/functions/v1/check-expired-rentals',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFxdGN2a21lZWhieWx6ZGN3Y3J0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc2NzYxMTEsImV4cCI6MjA4MzI1MjExMX0.jWXs746SYJ6tKKkTowAHdQwZwpDFiri14STGrMwfqTw"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);

-- 1. Crear una función que lance una excepción (error)
CREATE OR REPLACE FUNCTION public.prevent_delete_turistas()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Acción denegada: No está permitido eliminar registros de la tabla turistas. Considere desactivar el usuario o usar borrado lógico.';
END;
$$;

-- 2. Crear el trigger que se activa ANTES de cualquier intento de borrado
CREATE TRIGGER trigger_block_delete_turistas
BEFORE DELETE ON public.turistas
FOR EACH ROW
EXECUTE FUNCTION public.prevent_delete_turistas();



select * from public.turistas

insert into public.turistas(id_turista, user_id, nombres, apellidos, num_documento, tipo_documento, nacionalidad, telefono)

delete from public.turistas
where nombres = 'owen'

alter table public.turistas DISABLE TRIGGER trigger_block_delete_turistas

DROP TRIGGER IF EXISTS trigger_block_delete_turistas ON public.turistas;
DROP FUNCTION IF EXISTS public.prevent_delete_turistas();

CREATE OR REPLACE FUNCTION public.check_historial_alquileres()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Verificamos si existe al menos un alquiler asociado al turista que se intenta borrar
    IF EXISTS (SELECT 1 FROM public.alquileres WHERE id_turista = OLD.id_turista) THEN
        RAISE EXCEPTION 'No se puede eliminar este turista: Tiene un historial de alquileres asociado.';
    END IF;

    -- Si no tiene alquileres, permitimos el borrado devolviendo el registro antiguo
    RETURN OLD;
END;
$$;

CREATE TRIGGER trigger_check_alquileres_before_delete
BEFORE DELETE ON public.turistas
FOR EACH ROW
EXECUTE FUNCTION public.check_historial_alquileres();


