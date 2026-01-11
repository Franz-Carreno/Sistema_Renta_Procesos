import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

type Categoria = Tables<'categorias'>;

export default function CategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCategoria, setSelectedCategoria] = useState<Categoria | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    tarifa_hora: '',
    imagen_url: '',
  });

  useEffect(() => {
    fetchCategorias();
  }, []);

  async function fetchCategorias() {
    try {
      const { data, error } = await supabase
        .from('categorias')
        .select('*')
        .order('nombre');

      if (error) throw error;
      setCategorias(data || []);
    } catch (error) {
      console.error('Error fetching categorias:', error);
      toast.error('Error al cargar categorías');
    } finally {
      setLoading(false);
    }
  }

  function openCreateDialog() {
    setSelectedCategoria(null);
    setFormData({ nombre: '', descripcion: '', tarifa_hora: '', imagen_url: '' });
    setDialogOpen(true);
  }

  function openEditDialog(categoria: Categoria) {
    setSelectedCategoria(categoria);
    setFormData({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion || '',
      tarifa_hora: categoria.tarifa_hora.toString(),
      imagen_url: categoria.imagen_url || '',
    });
    setDialogOpen(true);
  }

  function openDeleteDialog(categoria: Categoria) {
    setSelectedCategoria(categoria);
    setDeleteDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!formData.nombre.trim()) {
      toast.error('El nombre es requerido');
      return;
    }

    try {
      if (selectedCategoria) {
        const updateData: TablesUpdate<'categorias'> = {
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          tarifa_hora: parseFloat(formData.tarifa_hora) || 0,
          imagen_url: formData.imagen_url.trim() || null,
        };

        const { error } = await supabase
          .from('categorias')
          .update(updateData)
          .eq('id_categoria', selectedCategoria.id_categoria);

        if (error) throw error;
        toast.success('Categoría actualizada correctamente');
      } else {
        const insertData: TablesInsert<'categorias'> = {
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          tarifa_hora: parseFloat(formData.tarifa_hora) || 0,
          imagen_url: formData.imagen_url.trim() || null,
        };

        const { error } = await supabase
          .from('categorias')
          .insert(insertData);

        if (error) throw error;
        toast.success('Categoría creada correctamente');
      }

      setDialogOpen(false);
      fetchCategorias();
    } catch (error) {
      console.error('Error saving categoria:', error);
      toast.error('Error al guardar la categoría');
    }
  }

  async function handleDelete() {
    if (!selectedCategoria) return;

    try {
      const { error } = await supabase
        .from('categorias')
        .delete()
        .eq('id_categoria', selectedCategoria.id_categoria);

      if (error) throw error;
      toast.success('Categoría eliminada correctamente');
      setDeleteDialogOpen(false);
      fetchCategorias();
    } catch (error) {
      console.error('Error deleting categoria:', error);
      toast.error('Error al eliminar. Puede tener recursos asociados.');
    }
  }

  return (
    <DashboardLayout title="Categorías" subtitle="Gestiona las categorías de recursos">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Tags className="w-5 h-5 text-primary" />
            Lista de Categorías
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="gap-2">
                <Plus className="w-4 h-4" />
                Nueva Categoría
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {selectedCategoria ? 'Editar Categoría' : 'Nueva Categoría'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre *</Label>
                  <Input
                    id="nombre"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="Ej: Motos Acuáticas"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Textarea
                    id="descripcion"
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    placeholder="Descripción de la categoría..."
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tarifa_hora">Tarifa por Hora (S/)</Label>
                  <Input
                    id="tarifa_hora"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.tarifa_hora}
                    onChange={(e) => setFormData({ ...formData, tarifa_hora: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imagen_url">URL de Imagen</Label>
                  <Input
                    id="imagen_url"
                    value={formData.imagen_url}
                    onChange={(e) => setFormData({ ...formData, imagen_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {selectedCategoria ? 'Actualizar' : 'Crear'}
                  </Button>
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
          ) : categorias.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Tarifa/Hora</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categorias.map((categoria) => (
                  <TableRow key={categoria.id_categoria}>
                    <TableCell className="font-medium">{categoria.nombre}</TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {categoria.descripcion || '-'}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      S/ {Number(categoria.tarifa_hora).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(categoria)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => openDeleteDialog(categoria)}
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
              <Tags className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No hay categorías registradas</p>
              <Button onClick={openCreateDialog} className="mt-4">
                Crear primera categoría
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar categoría?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente la categoría
              "{selectedCategoria?.nombre}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
