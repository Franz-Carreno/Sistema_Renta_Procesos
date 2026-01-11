import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

type Recurso = Tables<'recursos'> & { categorias: { nombre: string } | null };
type Categoria = Tables<'categorias'>;

const estadoOptions = [
  { value: 'disponible', label: 'Disponible', color: 'bg-success text-success-foreground' },
  { value: 'alquilado', label: 'Alquilado', color: 'bg-primary text-primary-foreground' },
  { value: 'mantenimiento', label: 'En Mantenimiento', color: 'bg-warning text-warning-foreground' },
  { value: 'inactivo', label: 'Inactivo', color: 'bg-muted text-muted-foreground' },
];

export default function RecursosPage() {
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRecurso, setSelectedRecurso] = useState<Recurso | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    codigo_identificacion: '',
    id_categoria: '',
    estado: 'disponible',
    ubicacion: '',
    tarifa_hora_override: '',
    imagen_url: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [recursosRes, categoriasRes] = await Promise.all([
        supabase
          .from('recursos')
          .select('*, categorias(nombre)')
          .order('nombre'),
        supabase
          .from('categorias')
          .select('*')
          .order('nombre'),
      ]);

      if (recursosRes.error) throw recursosRes.error;
      if (categoriasRes.error) throw categoriasRes.error;

      setRecursos(recursosRes.data || []);
      setCategorias(categoriasRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }

  function openCreateDialog() {
    setSelectedRecurso(null);
    setFormData({
      nombre: '',
      descripcion: '',
      codigo_identificacion: '',
      id_categoria: '',
      estado: 'disponible',
      ubicacion: '',
      tarifa_hora_override: '',
      imagen_url: '',
    });
    setDialogOpen(true);
  }

  function openEditDialog(recurso: Recurso) {
    setSelectedRecurso(recurso);
    setFormData({
      nombre: recurso.nombre,
      descripcion: recurso.descripcion || '',
      codigo_identificacion: recurso.codigo_identificacion,
      id_categoria: recurso.id_categoria || '',
      estado: recurso.estado,
      ubicacion: recurso.ubicacion || '',
      tarifa_hora_override: recurso.tarifa_hora_override?.toString() || '',
      imagen_url: recurso.imagen_url || '',
    });
    setDialogOpen(true);
  }

  function openDeleteDialog(recurso: Recurso) {
    setSelectedRecurso(recurso);
    setDeleteDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.nombre.trim() || !formData.codigo_identificacion.trim()) {
      toast.error('Nombre y código son requeridos');
      return;
    }

    try {
      if (selectedRecurso) {
        const updateData: TablesUpdate<'recursos'> = {
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          codigo_identificacion: formData.codigo_identificacion.trim(),
          id_categoria: formData.id_categoria || null,
          estado: formData.estado,
          ubicacion: formData.ubicacion.trim() || null,
          tarifa_hora_override: formData.tarifa_hora_override
            ? parseFloat(formData.tarifa_hora_override)
            : null,
          imagen_url: formData.imagen_url.trim() || null,
        };

        const { error } = await supabase
          .from('recursos')
          .update(updateData)
          .eq('id_recurso', selectedRecurso.id_recurso);

        if (error) throw error;
        toast.success('Recurso actualizado correctamente');
      } else {
        const insertData: TablesInsert<'recursos'> = {
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          codigo_identificacion: formData.codigo_identificacion.trim(),
          id_categoria: formData.id_categoria || null,
          estado: formData.estado,
          ubicacion: formData.ubicacion.trim() || null,
          tarifa_hora_override: formData.tarifa_hora_override
            ? parseFloat(formData.tarifa_hora_override)
            : null,
          imagen_url: formData.imagen_url.trim() || null,
        };

        const { error } = await supabase.from('recursos').insert(insertData);

        if (error) throw error;
        toast.success('Recurso creado correctamente');
      }

      setDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('Error saving recurso:', error);
      if (error.code === '23505') {
        toast.error('El código de identificación ya existe');
      } else {
        toast.error('Error al guardar el recurso');
      }
    }
  }

  async function handleDelete() {
    if (!selectedRecurso) return;

    try {
      const { error } = await supabase
        .from('recursos')
        .delete()
        .eq('id_recurso', selectedRecurso.id_recurso);

      if (error) throw error;
      toast.success('Recurso eliminado correctamente');
      setDeleteDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error deleting recurso:', error);
      toast.error('Error al eliminar. El recurso puede tener alquileres asociados.');
    }
  }

  function getEstadoBadge(estado: string) {
    const option = estadoOptions.find((o) => o.value === estado);
    return (
      <Badge className={option?.color || 'bg-muted'}>
        {option?.label || estado}
      </Badge>
    );
  }

  return (
    <DashboardLayout title="Recursos" subtitle="Gestiona el inventario de equipos">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Inventario de Recursos
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="gap-2">
                <Plus className="w-4 h-4" />
                Nuevo Recurso
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {selectedRecurso ? 'Editar Recurso' : 'Nuevo Recurso'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nombre">Nombre *</Label>
                    <Input
                      id="nombre"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      placeholder="Ej: Jet Ski Yamaha"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="codigo">Código *</Label>
                    <Input
                      id="codigo"
                      value={formData.codigo_identificacion}
                      onChange={(e) =>
                        setFormData({ ...formData, codigo_identificacion: e.target.value })
                      }
                      placeholder="Ej: JS-001"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Textarea
                    id="descripcion"
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    placeholder="Descripción del recurso..."
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="categoria">Categoría</Label>
                    <Select
                      value={formData.id_categoria}
                      onValueChange={(value) => setFormData({ ...formData, id_categoria: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar..." />
                      </SelectTrigger>
                      <SelectContent>
                        {categorias.map((cat) => (
                          <SelectItem key={cat.id_categoria} value={cat.id_categoria}>
                            {cat.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="estado">Estado</Label>
                    <Select
                      value={formData.estado}
                      onValueChange={(value) => setFormData({ ...formData, estado: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {estadoOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ubicacion">Ubicación</Label>
                    <Input
                      id="ubicacion"
                      value={formData.ubicacion}
                      onChange={(e) => setFormData({ ...formData, ubicacion: e.target.value })}
                      placeholder="Ej: Playa Huanchaco"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tarifa">Tarifa Especial (S/h)</Label>
                    <Input
                      id="tarifa"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.tarifa_hora_override}
                      onChange={(e) =>
                        setFormData({ ...formData, tarifa_hora_override: e.target.value })
                      }
                      placeholder="Dejar vacío para usar categoría"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imagen">URL de Imagen</Label>
                  <Input
                    id="imagen"
                    value={formData.imagen_url}
                    onChange={(e) => setFormData({ ...formData, imagen_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">{selectedRecurso ? 'Actualizar' : 'Crear'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : recursos.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead>Ubicación</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recursos.map((recurso) => (
                  <TableRow key={recurso.id_recurso}>
                    <TableCell className="font-mono text-sm">
                      {recurso.codigo_identificacion}
                    </TableCell>
                    <TableCell className="font-medium">{recurso.nombre}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {recurso.categorias?.nombre || '-'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {recurso.ubicacion || '-'}
                    </TableCell>
                    <TableCell>{getEstadoBadge(recurso.estado)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(recurso)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => openDeleteDialog(recurso)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No hay recursos registrados</p>
              <Button onClick={openCreateDialog} className="mt-4">
                Agregar primer recurso
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar recurso?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente el recurso
              "{selectedRecurso?.nombre}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
