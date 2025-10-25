import { useState, useEffect } from 'react';
import { API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Calendar } from 'lucide-react';
import { format } from 'date-fns';

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async (date = null) => {
    try {
      const url = date ? `${API}/history?date=${date}` : `${API}/history`;
      const response = await axios.get(url);
      setHistory(response.data);
    } catch (error) {
      toast.error('Error al cargar el historial');
    } finally {
      setLoading(false);
    }
  };

  const handleDateFilter = (e) => {
    const date = e.target.value;
    setSelectedDate(date);
    if (date) {
      fetchHistory(date);
    } else {
      fetchHistory();
    }
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return format(date, 'dd/MM/yyyy HH:mm');
  };

  const totalRevenue = history.reduce((sum, item) => sum + item.price, 0);

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-12 text-slate-400">Cargando...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8" data-testid="history-page">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Historial</h1>
            <p className="text-slate-400">Revisa las reservas completadas</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="date"
                value={selectedDate}
                onChange={handleDateFilter}
                className="pl-10 bg-slate-800 border-slate-700"
                data-testid="date-filter"
              />
            </div>
            {selectedDate && (
              <Button
                onClick={() => {
                  setSelectedDate('');
                  fetchHistory();
                }}
                variant="outline"
                data-testid="clear-filter-btn"
              >
                Limpiar
              </Button>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <Card className="bg-slate-900/50 border-slate-800 p-12 text-center">
            <p className="text-slate-400">No hay registros en el historial</p>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-slate-900/50 border-slate-800 p-6" data-testid="total-sessions-card">
                <p className="text-slate-400 text-sm mb-1">Total de Sesiones</p>
                <p className="text-3xl font-bold text-white">{history.length}</p>
              </Card>
              <Card className="bg-slate-900/50 border-slate-800 p-6" data-testid="total-revenue-card">
                <p className="text-slate-400 text-sm mb-1">Ingresos Totales</p>
                <p className="text-3xl font-bold text-cyan-400">${totalRevenue.toFixed(2)}</p>
              </Card>
              <Card className="bg-slate-900/50 border-slate-800 p-6" data-testid="avg-duration-card">
                <p className="text-slate-400 text-sm mb-1">Duración Promedio</p>
                <p className="text-3xl font-bold text-white">
                  {Math.round(history.reduce((sum, item) => sum + item.duration_minutes, 0) / history.length)} min
                </p>
              </Card>
            </div>

            <Card className="bg-slate-900/50 border-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left p-4 text-slate-400 font-medium">Consola</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Categoría</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Usuario</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Inicio</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Fin</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Duración</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Precio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item, index) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-800 hover:bg-slate-800/50"
                        data-testid={`history-row-${index}`}
                      >
                        <td className="p-4 text-white">{item.console_name}</td>
                        <td className="p-4 text-slate-300">{item.category_name}</td>
                        <td className="p-4 text-slate-300">{item.username}</td>
                        <td className="p-4 text-slate-400 text-sm">{formatDateTime(item.start_time)}</td>
                        <td className="p-4 text-slate-400 text-sm">{formatDateTime(item.end_time)}</td>
                        <td className="p-4 text-white">{item.duration_minutes} min</td>
                        <td className="p-4 text-cyan-400 font-bold">${item.price}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
};

export default History;