import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Loader2 } from 'lucide-react';

import AdminDashboard from '@/components/dashboard/AdminDashboard';
import EmpleadoDashboard from '@/components/dashboard/EmpleadoDashboard';
import TuristaDashboard from '@/components/dashboard/TuristaDashboard';

export default function Dashboard() {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  switch (role) {
    case 'admin':
      return <AdminDashboard />;
    case 'empleado':
      return <EmpleadoDashboard />;
    case 'turista':
    default:
      return <TuristaDashboard />;
  }
}
