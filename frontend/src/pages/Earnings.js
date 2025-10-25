import { useState, useEffect } from 'react';
import { API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { TrendingUp, DollarSign, Clock, Calendar } from 'lucide-react';

const Earnings = () => {
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEarnings();
  }, []);

  const fetchEarnings = async () => {
    try {
      const response = await axios.get(`${API}/stats/earnings`);
      setEarnings(response.data);
    } catch (error) {
      toast.error('Error al cargar las ganancias');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-12 text-slate-400">Cargando...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8" data-testid="earnings-page">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Ganancias</h1>
          <p className="text-slate-400">Visualiza las estadísticas financieras del centro</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-cyan-500/20 p-8" data-testid="daily-earnings-card">
            <div className="flex items-start justify-between mb-6">
              <div className="p-4 bg-cyan-500/10 rounded-2xl">
                <Calendar className="w-8 h-8 text-cyan-400" />
              </div>
              <span className="text-slate-400 text-sm">Hoy</span>
            </div>
            <p className="text-slate-400 mb-2">Ganancias del Día</p>
            <p className="text-5xl font-bold text-white mb-4">${earnings?.daily_earnings || 0}</p>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <span className="text-slate-400 text-sm">{earnings?.today_bookings || 0} reservas completadas</span>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20 p-8" data-testid="total-earnings-card">
            <div className="flex items-start justify-between mb-6">
              <div className="p-4 bg-green-500/10 rounded-2xl">
                <TrendingUp className="w-8 h-8 text-green-400" />
              </div>
              <span className="text-slate-400 text-sm">Total</span>
            </div>
            <p className="text-slate-400 mb-2">Ganancias Totales</p>
            <p className="text-5xl font-bold text-white mb-4">${earnings?.total_earnings || 0}</p>
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-slate-400" />
              <span className="text-slate-400 text-sm">{earnings?.total_bookings || 0} reservas históricas</span>
            </div>
          </Card>
        </div>

        <Card className="bg-slate-900/50 border-slate-800 p-8">
          <h2 className="text-2xl font-bold text-white mb-6">Estadísticas</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-800/50 rounded-lg p-6">
              <p className="text-slate-400 text-sm mb-2">Promedio por Reserva</p>
              <p className="text-3xl font-bold text-cyan-400">
                ${earnings?.total_bookings > 0 
                  ? (earnings.total_earnings / earnings.total_bookings).toFixed(2) 
                  : '0.00'
                }
              </p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-6">
              <p className="text-slate-400 text-sm mb-2">Reservas Hoy</p>
              <p className="text-3xl font-bold text-white">{earnings?.today_bookings || 0}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-6">
              <p className="text-slate-400 text-sm mb-2">Reservas Totales</p>
              <p className="text-3xl font-bold text-white">{earnings?.total_bookings || 0}</p>
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Earnings;