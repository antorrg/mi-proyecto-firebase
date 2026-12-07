import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router';
import { Loader } from '@mi-app/components';
import AdminNav from './AdminNav';
import { useAuth } from '../../Auth/AuthContext/AuthContext';
import { useUserStore } from '../features/user/userStore';

const Admin = () => {
  const { user } = useAuth();
  const fetchUserProfile = useUserStore((state) => state.fetchUserProfile);

  useEffect(() => {
    if (user?.id) {
      fetchUserProfile(user.id);
    }
  }, [user?.id, fetchUserProfile]);

  return (
    <div className="backgroundOnlyImage min-vh-100">
      <AdminNav />
      <Suspense fallback={<Loader fullScreen={false} scale={0.7} text="Cargando..." />}>
        <Outlet />
      </Suspense>
    </div>
  );
};

export default Admin;
