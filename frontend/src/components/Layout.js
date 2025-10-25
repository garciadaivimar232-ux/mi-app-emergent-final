import { useContext } from 'react';
import { AuthContext } from '../App';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { Gamepad2, Home, Clock, History, DollarSign, Settings, Users, LogOut } from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = ['main_admin', 'admin'].includes(user?.role);

  const navItems = [
    { path: '/dashboard', label: 'Inicio', icon: Home, show: true },
    { path: '/bookings', label: 'Reservas', icon: Clock, show: true },
    { path: '/history', label: 'Historial', icon: History, show: true },
    { path: '/consoles', label: 'Consolas', icon: Gamepad2, show: isAdmin },
    { path: '/prices', label: 'Precios', icon: DollarSign, show: isAdmin },
    { path: '/users', label: 'Usuarios', icon: Users, show: isAdmin },
    { path: '/earnings', label: 'Ganancias', icon: Settings, show: isAdmin },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-slate-900 border-r border-slate-800 p-6 overflow-y-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
            <Gamepad2 className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">Gaming Center</h2>
            <p className="text-slate-400 text-xs">{user?.username}</p>
          </div>
        </div>

        <nav className="space-y-2 mb-8">
          {navItems.filter(item => item.show).map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
                data-testid={`nav-${item.path.replace('/', '')}`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <Button
          onClick={handleLogout}
          variant="outline"
          className="w-full border-slate-700 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20"
          data-testid="logout-btn"
        >
          <LogOut className="w-5 h-5 mr-2" />
          Cerrar Sesión
        </Button>
      </aside>

      {/* Main content */}
      <main className="ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;