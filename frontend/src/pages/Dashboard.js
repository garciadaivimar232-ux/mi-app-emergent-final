import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../App';
import { API } from '../App';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Gamepad2, Clock, TrendingUp, Users } from 'lucide-react';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeBookings: 0,
    totalConsoles: 0,
    earnings: null
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [bookingsRes, consolesRes] = await Promise.all([
        axios.get(`${API}/bookings/active`),
        axios.get(`${API}/consoles`)
      ]);

      let earnings = null;
      if (['main_admin', 'admin'].includes(user.role)) {
        const earningsRes = await axios.get(`${API}/stats/earnings`);
        earnings = earningsRes.data;
      }

      setStats({
        activeBookings: bookingsRes.data.length,
        totalConsoles: consolesRes.data.length,
        earnings
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = ['main_admin', 'admin'].includes(user?.role);

  return (
    <Layout>
      <div className="space-y-8" data-testid="dashboard">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Bienvenido, {user?.username}</h1>
          <p className="text-slate-400">
            {user?.role === 'main_admin' ? 'Administrador Principal' : 
             user?.role === 'admin' ? 'Administrador' : 'Empleado'}
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-400">Cargando estadísticas...</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-slate-900/50 border-slate-800 p-6 card-hover" data-testid="active-bookings-card">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-cyan-500/10 rounded-xl">
                    <Clock className="w-6 h-6 text-cyan-400" />
                  </div>
                </div>
                <p className="text-slate-400 text-sm mb-1">Reservas Activas</p>
                <p className="text-3xl font-bold text-white">{stats.activeBookings}</p>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800 p-6 card-hover" data-testid="total-consoles-card">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-green-500/10 rounded-xl">
                    <Gamepad2 className="w-6 h-6 text-green-400" />
                  </div>
                </div>
                <p className="text-slate-400 text-sm mb-1">Total Consolas/PCs</p>
                <p className="text-3xl font-bold text-white">{stats.totalConsoles}</p>
              </Card>

              {isAdmin && stats.earnings && (
                <>
                  <Card className="bg-slate-900/50 border-slate-800 p-6 card-hover" data-testid="daily-earnings-card">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-yellow-500/10 rounded-xl">
                        <TrendingUp className="w-6 h-6 text-yellow-400" />
                      </div>
                    </div>
                    <p className="text-slate-400 text-sm mb-1">Ganancias Hoy</p>
                    <p className="text-3xl font-bold text-white">${stats.earnings.daily_earnings}</p>
                  </Card>

                  <Card className="bg-slate-900/50 border-slate-800 p-6 card-hover" data-testid="total-earnings-card">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-purple-500/10 rounded-xl">
                        <TrendingUp className="w-6 h-6 text-purple-400" />
                      </div>
                    </div>
                    <p className="text-slate-400 text-sm mb-1">Ganancias Totales</p>
                    <p className="text-3xl font-bold text-white">${stats.earnings.total_earnings}</p>
                  </Card>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-slate-900/50 border-slate-800 p-8" data-testid="quick-actions-card">
                <h2 className="text-2xl font-bold text-white mb-6">Acciones Rápidas</h2>
                <div className="space-y-3">
                  <Button
                    onClick={() => navigate('/bookings')}
                    className="w-full justify-start bg-cyan-600 hover:bg-cyan-700"
                    data-testid="new-booking-btn"
                  >
                    <Clock className="w-5 h-5 mr-2" />
                    Nueva Reserva
                  </Button>
                  <Button
                    onClick={() => navigate('/history')}
                    className="w-full justify-start bg-slate-800 hover:bg-slate-700"
                    data-testid="view-history-btn"
                  >
                    Ver Historial
                  </Button>
                  {isAdmin && (
                    <>
                      <Button
                        onClick={() => navigate('/consoles')}
                        className="w-full justify-start bg-slate-800 hover:bg-slate-700"
                        data-testid="manage-consoles-btn"
                      >
                        <Gamepad2 className="w-5 h-5 mr-2" />
                        Gestionar Consolas
                      </Button>
                      <Button
                        onClick={() => navigate('/prices')}
                        className="w-full justify-start bg-slate-800 hover:bg-slate-700"
                        data-testid="manage-prices-btn"
                      >
                        Gestionar Precios
                      </Button>
                    </>
                  )}
                </div>
              </Card>

              {isAdmin && (
                <Card className="bg-slate-900/50 border-slate-800 p-8" data-testid="admin-panel-card">
                  <h2 className="text-2xl font-bold text-white mb-6">Panel de Administración</h2>
                  <div className="space-y-3">
                    <Button
                      onClick={() => navigate('/users')}
                      className="w-full justify-start bg-slate-800 hover:bg-slate-700"
                      data-testid="manage-users-btn"
                    >
                      <Users className="w-5 h-5 mr-2" />
                      Gestionar Usuarios
                    </Button>
                    <Button
                      onClick={() => navigate('/earnings')}
                      className="w-full justify-start bg-slate-800 hover:bg-slate-700"
                      data-testid="view-earnings-btn"
                    >
                      <TrendingUp className="w-5 h-5 mr-2" />
                      Ver Ganancias
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;