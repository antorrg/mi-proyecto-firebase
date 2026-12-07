import { useLocation, useNavigate } from 'react-router';
import { SystemLogsView } from './components/SystemLogsView';
import { MessagesView } from '../messages/MessagesView';
import type { ConfigSubTab } from './configTypes';

const Config = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const queryParams = new URLSearchParams(location.search);
  const currentSub = queryParams.get('sub');
  const activeSubTab: ConfigSubTab = currentSub === 'messages' ? 'messages' : 'logs';

  const handleSubTabChange = (tab: ConfigSubTab) => {
    const params = new URLSearchParams(location.search);
    params.set('tab', 'config');
    params.set('sub', tab);
    navigate(`/admin?${params.toString()}`);
  };

  return (
    <div className="w-100 py-3">
      <div className="d-flex justify-content-center mb-4">
        <div
          className="btn-group p-1 bg-body-tertiary rounded-pill shadow-sm border"
          role="group"
          aria-label="Selector de configuración"
        >
          <button
            type="button"
            className={`btn btn-sm rounded-pill px-4 py-2 fw-semibold transition-all ${
              activeSubTab === 'logs'
                ? 'btn-primary shadow-sm'
                : 'btn-light text-secondary border-0 bg-transparent'
            }`}
            onClick={() => handleSubTabChange('logs')}
          >
            📋 Registros (Logs)
          </button>

          <button
            type="button"
            className={`btn btn-sm rounded-pill px-4 py-2 fw-semibold transition-all ${
              activeSubTab === 'messages'
                ? 'btn-primary shadow-sm'
                : 'btn-light text-secondary border-0 bg-transparent'
            }`}
            onClick={() => handleSubTabChange('messages')}
          >
            ✉️ Mensajes
          </button>
        </div>
      </div>

      <div className="container-fluid px-0">
        {activeSubTab === 'logs' && <SystemLogsView />}
        {activeSubTab === 'messages' && <MessagesView />}
      </div>
    </div>
  );
};

export default Config;
