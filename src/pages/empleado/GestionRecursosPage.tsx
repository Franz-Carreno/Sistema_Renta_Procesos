import { useState, useEffect, useRef } from 'react';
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
import { Package, Plus, Pencil, Image, Upload, Search, X } from 'lucide-react';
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

export default function GestionRecursosPage() {
  const [recursos, setRecursos] = useState<Recurso[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRecurso, setSelectedRecurso] = useState<Recurso | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        supabase.from('categorias').select('*').order('nombre'),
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

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten archivos de imagen');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no debe superar 5MB');
      return;
    }

    setUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `recursos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('recursos')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('recursos')
        .getPublicUrl(filePath);

      setFormData({ ...formData, imagen_url: urlData.publicUrl });
      toast.success('Imagen subida correctamente');
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Error al subir la imagen');
    } finally {
      setUploading(false);
    }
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

  async function updateEstado(recursoId: string, nuevoEstado: string) {
    try {
      const { error } = await supabase
        .from('recursos')
        .update({ estado: nuevoEstado })
        .eq('id_recurso', recursoId);

      if (error) throw error;
      toast.success('Estado actualizado');
      fetchData();
    } catch (error) {
      console.error('Error updating estado:', error);
      toast.error('Error al actualizar estado');
    }
  }

  function getEstadoBadge(estado: string) {
    const option = estadoOptions.find((o) => o.value === estado);
    return <Badge className={option?.color || 'bg-muted'}>{option?.label || estado}</Badge>;
  }

  const filteredRecursos = recursos.filter(
    (r) =>
      r.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.codigo_identificacion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.categorias?.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout title="Gestión de Recursos" subtitle="Registra y configura recursos para alquiler">
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Inventario de Recursos
          </CardTitle>
          <div className="flex gap-3">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar recurso..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openCreateDialog} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Nuevo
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
                      <Label>Categoría</Label>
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
                      <Label>Estado</Label>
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
                      <Label>Ubicación</Label>
                      <Input
                        value={formData.ubicacion}
                        onChange={(e) => setFormData({ ...formData, ubicacion: e.target.value })}
                        placeholder="Ej: Playa Huanchaco"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Tarifa Especial (S/h)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.tarifa_hora_override}
                        onChange={(e) =>
                          setFormData({ ...formData, tarifa_hora_override: e.target.value })
                        }
                        placeholder="Usar categoría"
                      />
                    </div>
                  </div>

                  {/* Image Upload */}
                  <div className="space-y-2">
                    <Label>Imagen</Label>
                    <div className="flex gap-3">
                      {formData.imagen_url ? (
                        <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                          <img
                            src={formData.imagen_url}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6"
                            onClick={() => setFormData({ ...formData, imagen_url: '' })}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <div
                          className="w-24 h-24 border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {uploading ? (
                            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Image className="w-8 h-8 text-muted-foreground" />
                          )}
                        </div>
                      )}
                      <div className="flex-1">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="gap-2"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                        >
                          <Upload className="w-4 h-4" />
                          {uploading ? 'Subiendo...' : 'Subir Imagen'}
                        </Button>
                        <p className="text-xs text-muted-foreground mt-1">
                          Máx. 5MB. JPG, PNG o WebP
                        </p>
                      </div>
                    </div>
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
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : filteredRecursos.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Imagen</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead>Ubicación</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecursos.map((recurso) => (
                  <TableRow key={recurso.id_recurso}>
                    <TableCell>
                      {recurso.imagen_url ? (
                        <img
                          src={recurso.imagen_url}
                          alt={recurso.nombre}
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                          <Image className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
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
                    <TableCell>
                      <Select
                        value={recurso.estado}
                        onValueChange={(val) => updateEstado(recurso.id_recurso, val)}
                      >
                        <SelectTrigger className="w-36 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {estadoOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(recurso)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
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
    </DashboardLayout>
  );
}
