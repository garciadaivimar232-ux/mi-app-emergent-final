import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../App';
import { API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Clock, Gamepad2, X, Play } from 'lucide-react';

const Bookings = () => {
  const { user } = useContext(AuthContext);
  const [activeBookings, setActiveBookings] = useState([]);
  const [consoles, setConsoles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedConsole, setSelectedConsole] = useState(null);
  const [duration, setDuration] = useState('');
  const [timeType, setTimeType] = useState('minutes');
  const [calculatedPrice, setCalculatedPrice] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      checkExpiredBookings();
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [bookingsRes, consolesRes, categoriesRes] = await Promise.all([
        axios.get(`${API}/bookings/active`),
        axios.get(`${API}/consoles`),
        axios.get(`${API}/categories`)
      ]);
      setActiveBookings(bookingsRes.data);
      setConsoles(consolesRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const checkExpiredBookings = async () => {
    const now = new Date();
    for (const booking of activeBookings) {
      const endTime = new Date(booking.booking.end_time);
      if (now >= endTime) {
        toast.success(`¡Tiempo terminado para ${booking.console.name}!`, {
          duration: 10000
        });
        // Auto-complete the booking
        try {
          await axios.post(`${API}/bookings/${booking.booking.id}/complete`);
          fetchData();
        } catch (error) {
          console.error('Error completing booking:', error);
        }
      }
    }
  };

  const calculatePrice = async (consoleId, durationMinutes) => {
    try {
      const console = consoles.find(c => c.id === consoleId);
      if (!console) return 0;

      const today = new Date().toISOString().split('T')[0];
      const priceRes = await axios.get(`${API}/prices/category/${console.category_id}?date=${today}`);
      const pricePerHour = priceRes.data.price_per_hour;
      const totalPrice = (durationMinutes / 60) * pricePerHour;
      return totalPrice.toFixed(2);
    } catch (error) {
      toast.error('No hay precio configurado para hoy');
      return 0;
    }
  };

  const handleConsoleSelect = async (console) => {
    setSelectedConsole(console);
    setShowDialog(true);
    if (duration) {
      const durationMinutes = timeType === 'hours' ? parseInt(duration) * 60 : parseInt(duration);
      const price = await calculatePrice(console.id, durationMinutes);
      setCalculatedPrice(price);
    }
  };

  const handleDurationChange = async (value) => {
    setDuration(value);
    if (selectedConsole && value) {
      const durationMinutes = timeType === 'hours' ? parseInt(value) * 60 : parseInt(value);
      const price = await calculatePrice(selectedConsole.id, durationMinutes);
      setCalculatedPrice(price);
    }
  };

  const handleTimeTypeChange = async (type) => {
    setTimeType(type);
    if (selectedConsole && duration) {
      const durationMinutes = type === 'hours' ? parseInt(duration) * 60 : parseInt(duration);
      const price = await calculatePrice(selectedConsole.id, durationMinutes);
      setCalculatedPrice(price);
    }
  };

  const handleCreateBooking = async () => {
    if (!duration || parseInt(duration) <= 0) {
      toast.error('Ingresa una duración válida');
      return;
    }

    try {
      const durationMinutes = timeType === 'hours' ? parseInt(duration) * 60 : parseInt(duration);
      await axios.post(`${API}/bookings`, {
        console_id: selectedConsole.id,
        duration_minutes: durationMinutes
      });
      toast.success('Reserva creada exitosamente');
      setShowDialog(false);
      setSelectedConsole(null);
      setDuration('');
      setCalculatedPrice(0);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al crear la reserva');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('¿Estás seguro de cancelar esta reserva?')) return;
    try {
      await axios.post(`${API}/bookings/${bookingId}/cancel`);
      toast.success('Reserva cancelada');
      fetchData();
    } catch (error) {
      toast.error('Error al cancelar la reserva');
    }
  };

  const handleCompleteBooking = async (bookingId) => {
    try {
      await axios.post(`${API}/bookings/${bookingId}/complete`);
      toast.success('Reserva completada');
      fetchData();
    } catch (error) {
      toast.error('Error al completar la reserva');
    }
  };

  const getTimeRemaining = (endTime) => {
    const end = new Date(endTime);
    const now = currentTime;
    const diff = end - now;

    if (diff <= 0) return { minutes: 0, seconds: 0, isExpired: true };

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { minutes, seconds, isExpired: false };
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : '';
  };

  const availableConsoles = consoles.filter(c => c.status === 'available');

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-12 text-slate-400">Cargando...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8" data-testid="bookings-page">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Reservas</h1>
          <p className="text-slate-400">Gestiona las reservas activas y crea nuevas</p>
        </div>

        {/* Active Bookings */}
        {activeBookings.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-4">Reservas Activas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeBookings.map((booking) => {
                const timeRemaining = getTimeRemaining(booking.booking.end_time);
                const isWarning = timeRemaining.minutes < 5 && !timeRemaining.isExpired;
                return (
                  <Card
                    key={booking.booking.id}
                    className={`p-6 ${
                      timeRemaining.isExpired
                        ? 'bg-red-900/20 border-red-500/30'
                        : isWarning
                        ? 'timer-warning'
                        : 'timer-active bg-slate-900/50 border-slate-800'
                    }`}
                    data-testid={`booking-${booking.booking.id}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-cyan-500/10 rounded-xl">
                          <Gamepad2 className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">{booking.console.name}</h3>
                          <p className="text-sm text-slate-400">{booking.category.name}</p>
                          <p className="text-sm text-slate-400">Por: {booking.user.username}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-cyan-400">
                          {String(timeRemaining.minutes).padStart(2, '0')}:
                          {String(timeRemaining.seconds).padStart(2, '0')}
                        </p>
                        <p className="text-xs text-slate-400">
                          {timeRemaining.isExpired ? '¡Terminado!' : 'Tiempo restante'}
                        </p>
                      </div>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-3 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Duración:</span>
                        <span className="text-white">{booking.booking.duration_minutes} min</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Precio:</span>
                        <span className="text-white">${booking.booking.price}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleCompleteBooking(booking.booking.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        data-testid={`complete-booking-${booking.booking.id}`}
                      >
                        Completar
                      </Button>
                      <Button
                        onClick={() => handleCancelBooking(booking.booking.id)}
                        className="flex-1 bg-red-600 hover:bg-red-700"
                        data-testid={`cancel-booking-${booking.booking.id}`}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Cancelar
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Available Consoles */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Consolas Disponibles</h2>
          {availableConsoles.length === 0 ? (
            <Card className="bg-slate-900/50 border-slate-800 p-12 text-center">
              <p className="text-slate-400">No hay consolas disponibles en este momento</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {availableConsoles.map((console) => (
                <Card
                  key={console.id}
                  className="bg-slate-900/50 border-slate-800 p-6 card-hover cursor-pointer"
                  onClick={() => handleConsoleSelect(console)}
                  data-testid={`available-console-${console.id}`}
                >
                  <div className="text-center">
                    <div className="p-4 bg-cyan-500/10 rounded-xl inline-block mb-3">
                      <Gamepad2 className="w-8 h-8 text-cyan-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">{console.name}</h3>
                    <p className="text-sm text-slate-400 mb-3">{getCategoryName(console.category_id)}</p>
                    <Button className="w-full bg-cyan-600 hover:bg-cyan-700">
                      <Play className="w-4 h-4 mr-2" />
                      Reservar
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Booking Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent data-testid="booking-dialog">
            <DialogHeader>
              <DialogTitle>Crear Reserva - {selectedConsole?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Tipo de tiempo</Label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <Button
                    type="button"
                    variant={timeType === 'minutes' ? 'default' : 'outline'}
                    onClick={() => handleTimeTypeChange('minutes')}
                    className={timeType === 'minutes' ? 'bg-cyan-600' : ''}
                    data-testid="time-type-minutes"
                  >
                    Minutos
                  </Button>
                  <Button
                    type="button"
                    variant={timeType === 'hours' ? 'default' : 'outline'}
                    onClick={() => handleTimeTypeChange('hours')}
                    className={timeType === 'hours' ? 'bg-cyan-600' : ''}
                    data-testid="time-type-hours"
                  >
                    Horas
                  </Button>
                </div>
              </div>

              <div>
                <Label>Duración ({timeType === 'hours' ? 'horas' : 'minutos'})</Label>
                <Input
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  placeholder={timeType === 'hours' ? 'Ej: 2' : 'Ej: 30'}
                  data-testid="duration-input"
                />
              </div>

              {calculatedPrice > 0 && (
                <div className="bg-slate-800 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Precio total:</span>
                    <span className="text-2xl font-bold text-cyan-400" data-testid="calculated-price">
                      ${calculatedPrice}
                    </span>
                  </div>
                </div>
              )}

              <Button
                onClick={handleCreateBooking}
                className="w-full bg-cyan-600 hover:bg-cyan-700"
                disabled={!duration || calculatedPrice === 0}
                data-testid="create-booking-btn"
              >
                Crear Reserva
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default Bookings;