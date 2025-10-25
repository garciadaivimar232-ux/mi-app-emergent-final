import { useState, useEffect } from 'react';
import { API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { DollarSign, Plus } from 'lucide-react';

const Prices = () => {
  const [categories, setCategories] = useState([]);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    category_id: '',
    price_per_hour: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [categoriesRes, pricesRes] = await Promise.all([
        axios.get(`${API}/categories`),
        axios.get(`${API}/prices`)
      ]);
      setCategories(categoriesRes.data);
      setPrices(pricesRes.data);
    } catch (error) {
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/prices`, {
        category_id: formData.category_id,
        price_per_hour: parseFloat(formData.price_per_hour),
        date: formData.date
      });
      toast.success('Precio guardado');
      setShowDialog(false);
      setFormData({
        category_id: '',
        price_per_hour: '',
        date: new Date().toISOString().split('T')[0]
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar el precio');
    }
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : 'Sin categoría';
  };

  const getPriceForCategory = (categoryId, date) => {
    const price = prices.find(p => p.category_id === categoryId && p.date === date);
    return price ? price.price_per_hour : null;
  };

  const today = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-12 text-slate-400">Cargando...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8" data-testid="prices-page">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Gestión de Precios</h1>
            <p className="text-slate-400">Configura los precios por categoría y fecha</p>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button
                className="bg-cyan-600 hover:bg-cyan-700"
                data-testid="add-price-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nuevo Precio
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Configurar Precio</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Categoría</Label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-white"
                    data-testid="price-category-select"
                  >
                    <option value="">Selecciona una categoría</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Precio por hora ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price_per_hour}
                    onChange={(e) => setFormData({ ...formData, price_per_hour: e.target.value })}
                    required
                    placeholder="10.00"
                    data-testid="price-amount-input"
                  />
                </div>
                <div>
                  <Label>Fecha</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    data-testid="price-date-input"
                  />
                </div>
                <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" data-testid="save-price-btn">
                  Guardar Precio
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Precios de Hoy</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((category) => {
              const todayPrice = getPriceForCategory(category.id, today);
              return (
                <Card
                  key={category.id}
                  className="bg-slate-900/50 border-slate-800 p-6 card-hover"
                  data-testid={`price-card-${category.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-cyan-500/10 rounded-xl">
                        <DollarSign className="w-6 h-6 text-cyan-400" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white">{category.name}</h3>
                        <p className="text-sm text-slate-400">{category.description}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-4">
                    {todayPrice ? (
                      <>
                        <p className="text-slate-400 text-sm mb-1">Precio por hora</p>
                        <p className="text-3xl font-bold text-cyan-400">${todayPrice}</p>
                      </>
                    ) : (
                      <p className="text-slate-400 text-sm">No hay precio configurado para hoy</p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Historial de Precios</h2>
          <Card className="bg-slate-900/50 border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left p-4 text-slate-400 font-medium">Categoría</th>
                    <th className="text-left p-4 text-slate-400 font-medium">Precio por Hora</th>
                    <th className="text-left p-4 text-slate-400 font-medium">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((price) => (
                    <tr
                      key={price.id}
                      className="border-b border-slate-800 hover:bg-slate-800/50"
                      data-testid={`price-row-${price.id}`}
                    >
                      <td className="p-4 text-white">{getCategoryName(price.category_id)}</td>
                      <td className="p-4 text-cyan-400 font-bold">${price.price_per_hour}</td>
                      <td className="p-4 text-slate-400">{price.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Prices;