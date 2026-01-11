import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Users, UserCheck, Trash2, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Tables } from '@/integrations/supabase/types';

type UserRole = Tables<'user_roles'>;
type Turista = Tables<'turistas'>;
type Empleado = Tables<'empleados'>;

interface UserWithRole {
  user_id: string;
  role: 'admin' | 'empleado' | 'turista';
  created_at: string | null;
}

const roleLabels: Record<string, { label: string; color: string }> = {
  admin: { label: 'Administrador', color: 'bg-primary text-primary-foreground' },
  empleado: { label: 'Empleado', color: 'bg-ocean text-white' },
  turista: { label: 'Turista', color: 'bg-secondary text-secondary-foreground' },
};

export default function UsuariosPage() {
  const [userRoles, setUserRoles] = useState<UserWithRole[]>([]);
  const [turistas, setTuristas] = useState<Turista[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<{ id: string; type: 'turista' | 'empleado' } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [rolesRes, turistasRes, empleadosRes] = await Promise.all([
        supabase.from('user_roles').select('*').order('created_at', { ascending: false }),
        supabase.from('turistas').select('*').order('apellidos'),
        supabase.from('empleados').select('*').order('apellidos'),
      ]);

      if (rolesRes.error) throw rolesRes.error;
      if (turistasRes.error) throw turistasRes.error;
      if (empleadosRes.error) throw empleadosRes.error;

      setUserRoles(rolesRes.data || []);
      setTuristas(turistasRes.data || []);
      setEmpleados(empleadosRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error al cargar datos de usuarios');
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(userId: string, newRole: 'admin' | 'empleado' | 'turista') {
    try {
      const { error } = await supabase
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', userId);

      if (error) throw error;
      toast.success('Rol actualizado correctamente');
      fetchData();
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error('Error al actualizar el rol');
    }
  }

  function openDeleteDialog(id: string, type: 'turista' | 'empleado') {
    setSelectedUser({ id, type });
    setDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (!selectedUser) return;

    try {
      if (selectedUser.type === 'turista') {
        const { error } = await supabase
          .from('turistas')
          .delete()
          .eq('id_turista', selectedUser.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('empleados')
          .delete()
          .eq('id_empleado', selectedUser.id);
        if (error) throw error;
      }

      toast.success('Usuario eliminado correctamente');
      setDeleteDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Error al eliminar. El usuario puede tener datos asociados.');
    }
  }

  return (
    <DashboardLayout title="Gestión de Usuarios" subtitle="Administra usuarios y roles del sistema">
      <Tabs defaultValue="roles" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="roles" className="gap-2">
            <Shield className="w-4 h-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="turistas" className="gap-2">
            <Users className="w-4 h-4" />
            Turistas
          </TabsTrigger>
          <TabsTrigger value="empleados" className="gap-2">
            <UserCheck className="w-4 h-4" />
            Empleados
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roles">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Asignación de Roles
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
                  ))}
                </div>
              ) : userRoles.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuario ID</TableHead>
                      <TableHead>Rol Actual</TableHead>
                      <TableHead>Registrado</TableHead>
                      <TableHead>Cambiar Rol</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userRoles.map((user) => (
                      <TableRow key={user.user_id}>
                        <TableCell className="font-mono text-sm">
                          {user.user_id.slice(0, 8)}...
                        </TableCell>
                        <TableCell>
                          <Badge className={roleLabels[user.role]?.color}>
                            {roleLabels[user.role]?.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.created_at
                            ? format(new Date(user.created_at), 'dd/MM/yyyy')
                            : '-'}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={user.role}
                            onValueChange={(value: 'admin' | 'empleado' | 'turista') =>
                              handleRoleChange(user.user_id, value)
                            }
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Administrador</SelectItem>
                              <SelectItem value="empleado">Empleado</SelectItem>
                              <SelectItem value="turista">Turista</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <Shield className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No hay usuarios registrados</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="turistas">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Lista de Turistas ({turistas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
                  ))}
                </div>
              ) : turistas.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre Completo</TableHead>
                      <TableHead>Documento</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead>Nacionalidad</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {turistas.map((turista) => (
                      <TableRow key={turista.id_turista}>
                        <TableCell className="font-medium">
                          {turista.nombres} {turista.apellidos}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-muted-foreground">
                            {turista.tipo_documento}:
                          </span>{' '}
                          {turista.num_documento}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{turista.email}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {turista.telefono || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{turista.nacionalidad}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => openDeleteDialog(turista.id_turista, 'turista')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No hay turistas registrados</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="empleados">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-primary" />
                Lista de Empleados ({empleados.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
                  ))}
                </div>
              ) : empleados.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre Completo</TableHead>
                      <TableHead>Documento</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {empleados.map((empleado) => (
                      <TableRow key={empleado.id_empleado}>
                        <TableCell className="font-medium">
                          {empleado.nombres} {empleado.apellidos}
                        </TableCell>
                        <TableCell>{empleado.num_documento}</TableCell>
                        <TableCell className="text-muted-foreground">{empleado.email}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {empleado.telefono || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => openDeleteDialog(empleado.id_empleado, 'empleado')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <UserCheck className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No hay empleados registrados</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminarán los datos del{' '}
              {selectedUser?.type === 'turista' ? 'turista' : 'empleado'}.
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
