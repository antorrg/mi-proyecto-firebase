import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { ConfirmModal, Loader, toast } from '@mi-app/components';
import { useAuth } from '../../../Auth/AuthContext/AuthContext';
import TabsLayout from './TabsLayout';
import Config from '../../features/config/Config';
import ViewImages from '../../features/images/ViewImages';
import Products from '../../features/product/Products';
import Users from '../../features/user/Users';
import FrontPage from '../../features/frontPage/FrontPage';
import About from '../../features/about/About';
import Videos from '../../features/videos/Videos';

const TabsPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [logoutAction, setLogoutAction] = useState(false);

  const queryParams = new URLSearchParams(location.search);
  const activeTab = queryParams.get('tab') || 'producto';

  const handleTabChange = (selectedTab: string) => {
    navigate(`/admin?tab=${selectedTab}`);
  };

  const handleOpenLogoutModal = () => {
    setLogoutAction(true);
  };

  const handleConfirmLogout = async () => {
    setLogoutAction(false);
    if (isLoading) return;
    setIsLoading(true);
    try {
      await logout();
      toast.success('Sesión cerrada');
      navigate('/', { replace: true });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const setAction = () => handleTabChange('producto');

  return (
    <>
      <ConfirmModal
        isOpen={logoutAction}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutAction(false)}
        title="Cerrar sesión"
        message="¿Está seguro de cerrar sesión?"
        confirmText="Sí, cerrar sesión"
        cancelText="Cancelar"
      />

      {isLoading ? <Loader fullScreen={false} scale={0.7} text="Cerrando sesión..." /> : null}
      <TabsLayout
        activeTab={activeTab}
        handleTabChange={handleTabChange}
        sessionCleaner={handleOpenLogoutModal}
        isLoading={isLoading}
      >
        {activeTab === 'producto' && <Products />}
        {activeTab === 'portada' && <FrontPage />}
        {activeTab === 'about' && <About />}
        {activeTab === 'users' && <Users />}
        {activeTab === 'imagenes' && <ViewImages />}
        {activeTab === 'videos' && <Videos setAction={setAction} />}
        {activeTab === 'config' && <Config />}
      </TabsLayout>
    </>
  );
};

export default TabsPage;
