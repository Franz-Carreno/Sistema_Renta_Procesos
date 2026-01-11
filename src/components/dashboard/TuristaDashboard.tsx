import { Routes, Route, useLocation } from 'react-router-dom';

import CatalogoPage from '@/pages/turista/CatalogoPage';
import CheckoutPage from '@/pages/turista/CheckoutPage';
import MisAlquileresPage from '@/pages/turista/MisAlquileresPage';
import PerfilPage from '@/pages/turista/PerfilPage';

export default function TuristaDashboard() {
  const location = useLocation();

  if (location.pathname === '/dashboard') {
    return <CatalogoPage />;
  }

  return (
    <Routes>
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="mis-alquileres" element={<MisAlquileresPage />} />
      <Route path="perfil" element={<PerfilPage />} />
    </Routes>
  );
}
