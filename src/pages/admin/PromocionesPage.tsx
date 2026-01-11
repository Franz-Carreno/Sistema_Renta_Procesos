import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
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
import { Plus, Pencil, Trash2, Percent } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

type Promocion = Tables<'promociones'>;

export default function PromocionesPage() {
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPromocion, setSelectedPromocion] = useState<Promocion | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    porcentaje_descuento: '',
    fecha_inicio: '',
    fecha_fin: '',
    activo: true,
  });

  useEffect(() => {
    fetchPromociones();
  }, []);

  async function fetchPromociones() {
    try {
      const { data, error } = await supabase
        .from('promociones')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPromociones(data || []);
    } catch (error) {
      console.error('Error fetching promociones:', error);
      toast.error('Error al cargar promociones');
    } finally {
      setLoading(false);
    }
  }

  function openCreateDialog() {
    setSelectedPromocion(null);
    setFormData({
      nombre: '',
      descripcion: '',
      porcentaje_descuento: '',
      fecha_inicio: '',
      fecha_fin: '',
      activo: true,
    });
    setDialogOpen(true);
  }

  function openEditDialog(promocion: Promocion) {
    setSelectedPromocion(promocion);
    setFormData({
      nombre: promocion.nombre,
      descripcion: promocion.descripcion || '',
      porcentaje_descuento: promocion.porcentaje_descuento.toString(),
      fecha_inicio: promocion.fecha_inicio || '',
      fecha_fin: promocion.fecha_fin || '',
      activo: promocion.activo ?? true,
    });
    setDialogOpen(true);
  }

  function openDeleteDialog(promocion: Promocion) {
    setSelectedPromocion(promocion);
    setDeleteDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.nombre.trim() || !formData.porcentaje_descuento) {
      toast.error('Nombre y porcentaje son requeridos');
      return;
    }

    const porcentaje = parseInt(formData.porcentaje_descuento);
    if (porcentaje < 1 || porcentaje > 100) {
      toast.error('El porcentaje debe estar entre 1 y 100');
      return;
    }

    try {
      if (selectedPromocion) {
        const updateData: TablesUpdate<'promociones'> = {
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          porcentaje_descuento: porcentaje,
          fecha_inicio: formData.fecha_inicio || null,
          fecha_fin: formData.fecha_fin || null,
          activo: formData.activo,
        };

        const { error } = await supabase
          .from('promociones')
          .update(updateData)
          .eq('id_promocion', selectedPromocion.id_promocion);

        if (error) throw error;
        toast.success('Promoción actualizada correctamente');
      } else {
        const insertData: TablesInsert<'promociones'> = {
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          porcentaje_descuento: porcentaje,
          fecha_inicio: formData.fecha_inicio || null,
          fecha_fin: formData.fecha_fin || null,
          activo: formData.activo,
        };

        const { error } = await supabase.from('promociones').insert(insertData);

        if (error) throw error;
        toast.success('Promoción creada correctamente');
      }

      setDialogOpen(false);
      fetchPromociones();
    } catch (error) {
      console.error('Error saving promocion:', error);
      toast.error('Error al guardar la promoción');
    }
  }

  async function handleDelete() {
    if (!selectedPromocion) return;

    try {
      const { error } = await supabase
        .from('promociones')
        .delete()
        .eq('id_promocion', selectedPromocion.id_promocion);

      if (error) throw error;
      toast.success('Promoción eliminada correctamente');
      setDeleteDialogOpen(false);
      fetchPromociones();
    } catch (error) {
      console.error('Error deleting promocion:', error);
      toast.error('Error al eliminar la promoción');
    }
  }

  async function toggleActivo(promocion: Promocion) {
    try {
      const { error } = await supabase
        .from('promociones')
        .update({ activo: !promocion.activo })
        .eq('id_promocion', promocion.id_promocion);

      if (error) throw error;
      fetchPromociones();
      toast.success(`Promoción ${!promocion.activo ? 'activada' : 'desactivada'}`);
    } catch (error) {
      console.error('Error toggling promocion:', error);
      toast.error('Error al cambiar estado');
    }
  }

  return (
    <DashboardLayout title="Promociones" subtitle="Gestiona descuentos y campañas">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Percent className="w-5 h-5 text-primary" />
            Lista de Promociones
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="gap-2">
                <Plus className="w-4 h-4" />
                Nueva Promoción
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {selectedPromocion ? 'Editar Promoción' : 'Nueva Promoción'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre *</Label>
                  <Input
                    id="nombre"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="Ej: Verano 2025"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Textarea
                    id="descripcion"
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    placeholder="Descripción de la promoción..."
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="porcentaje">Porcentaje de Descuento (%) *</Label>
                  <Input
                    id="porcentaje"
                    type="number"
                    min="1"
                    max="100"
                    value={formData.porcentaje_descuento}
                    onChange={(e) =>
                      setFormData({ ...formData, porcentaje_descuento: e.target.value })
                    }
                    placeholder="Ej: 15"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fecha_inicio">Fecha Inicio</Label>
                    <Input
                      id="fecha_inicio"
                      type="date"
                      value={formData.fecha_inicio}
                      onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fecha_fin">Fecha Fin</Label>
                    <Input
                      id="fecha_fin"
                      type="date"
                      value={formData.fecha_fin}
                      onChange={(e) => setFormData({ ...formData, fecha_fin: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <Switch
                    id="activo"
                    checked={formData.activo}
                    onCheckedChange={(checked) => setFormData({ ...formData, activo: checked })}
                  />
                  <Label htmlFor="activo">Promoción activa</Label>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">{selectedPromocion ? 'Actualizar' : 'Crear'}</Button>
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
          ) : promociones.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead className="text-center">Descuento</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promociones.map((promocion) => (
                  <TableRow key={promocion.id_promocion}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{promocion.nombre}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-xs">
                          {promocion.descripcion || '-'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-lg font-bold">
                        {promocion.porcentaje_descuento}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {promocion.fecha_inicio && promocion.fecha_fin
                        ? `${format(new Date(promocion.fecha_inicio), 'dd/MM/yyyy')} - ${format(new Date(promocion.fecha_fin), 'dd/MM/yyyy')}`
                        : 'Sin límite de fechas'}
                    </TableCell>
                    <TableCell className="text-center">
                      <Switch
                        checked={promocion.activo ?? false}
                        onCheckedChange={() => toggleActivo(promocion)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(promocion)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => openDeleteDialog(promocion)}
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
              <Percent className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No hay promociones registradas</p>
              <Button onClick={openCreateDialog} className="mt-4">
                Crear primera promoción
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar promoción?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente la promoción "
              {selectedPromocion?.nombre}".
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
