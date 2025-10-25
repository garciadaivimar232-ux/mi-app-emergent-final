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
import { Gamepad2, Plus, Pencil, Trash2, Tag } from 'lucide-react';

const Consoles = () => {
  const [consoles, setConsoles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [editingConsole, setEditingConsole] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    status: 'available'
  });
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    description: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [consolesRes, categoriesRes] = await Promise.all([
        axios.get(`${API}/consoles`),
        axios.get(`${API}/categories`)
      ]);
      setConsoles(consolesRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitConsole = async (e) => {
    e.preventDefault();
    try {
      if (editingConsole) {
        await axios.put(`${API}/consoles/${editingConsole.id}`, formData);
        toast.success('Consola actualizada');
      } else {
        await axios.post(`${API}/consoles`, formData);
        toast.success('Consola creada');
      }
      setShowDialog(false);
      setEditingConsole(null);
      setFormData({ name: '', category_id: '', status: 'available' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar la consola');
    }
  };

  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await axios.put(`${API}/categories/${editingCategory.id}`, categoryFormData);
        toast.success('Categoría actualizada');
      } else {
        await axios.post(`${API}/categories`, categoryFormData);
        toast.success('Categoría creada');
      }
      setShowCategoryDialog(false);
      setEditingCategory(null);
      setCategoryFormData({ name: '', description: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar la categoría');
    }
  };

  const handleDeleteConsole = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar esta consola?')) return;
    try {
      await axios.delete(`${API}/consoles/${id}`);
      toast.success('Consola eliminada');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al eliminar');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar esta categoría?')) return;
    try {
      await axios.delete(`${API}/categories/${id}`);
      toast.success('Categoría eliminada');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al eliminar');
    }
  };

  const openEditConsole = (console) => {
    setEditingConsole(console);
    setFormData({
      name: console.name,
      category_id: console.category_id,
      status: console.status
    });
    setShowDialog(true);
  };

  const openEditCategory = (category) => {
    setEditingCategory(category);
    setCategoryFormData({
      name: category.name,
      description: category.description || ''
    });
    setShowCategoryDialog(true);
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : 'Sin categoría';
  };

  const getStatusBadge = (status) => {
    const badges = {
      available: 'status-available',
      in_use: 'status-in-use',
      maintenance: 'status-maintenance'
    };
    const labels = {
      available: 'Disponible',
      in_use: 'En uso',
      maintenance: 'Mantenimiento'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${badges[status]}`}>
        {labels[status]}
      </span>
    );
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
      <div className="space-y-8" data-testid="consoles-page">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Gestión de Consolas</h1>
            <p className="text-slate-400">Administra tus consolas y PCs</p>
          </div>
          <div className="flex gap-3">
            <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
              <DialogTrigger asChild>
                <Button
                  className="bg-slate-700 hover:bg-slate-600"
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryFormData({ name: '', description: '' });
                  }}
                  data-testid="add-category-btn"
                >
                  <Tag className="w-4 h-4 mr-2" />
                  Nueva Categoría
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmitCategory} className="space-y-4">
                  <div>
                    <Label>Nombre</Label>
                    <Input
                      value={categoryFormData.name}
                      onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                      required
                      placeholder="PlayStation 5"
                      data-testid="category-name-input"
                    />
                  </div>
                  <div>
                    <Label>Descripción</Label>
                    <Input
                      value={categoryFormData.description}
                      onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                      placeholder="Consola de última generación"
                      data-testid="category-description-input"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" data-testid="save-category-btn">
                    {editingCategory ? 'Actualizar' : 'Crear'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={showDialog} onOpenChange={setShowDialog}>
              <DialogTrigger asChild>
                <Button
                  className="bg-cyan-600 hover:bg-cyan-700"
                  onClick={() => {
                    setEditingConsole(null);
                    setFormData({ name: '', category_id: '', status: 'available' });
                  }}
                  data-testid="add-console-btn"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Consola/PC
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingConsole ? 'Editar Consola/PC' : 'Nueva Consola/PC'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmitConsole} className="space-y-4">
                  <div>
                    <Label>Nombre</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      placeholder="PS5 #1"
                      data-testid="console-name-input"
                    />
                  </div>
                  <div>
                    <Label>Categoría</Label>
                    <select
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-white"
                      data-testid="console-category-select"
                    >
                      <option value="">Selecciona una categoría</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Estado</Label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-white"
                      data-testid="console-status-select"
                    >
                      <option value="available">Disponible</option>
                      <option value="in_use">En uso</option>
                      <option value="maintenance">Mantenimiento</option>
                    </select>
                  </div>
                  <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" data-testid="save-console-btn">
                    {editingConsole ? 'Actualizar' : 'Crear'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Categories */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Categorías</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((category) => (
              <Card key={category.id} className="bg-slate-900/50 border-slate-800 p-6" data-testid={`category-${category.id}`}>
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-lg font-bold text-white">{category.name}</h3>
                    <p className="text-sm text-slate-400">{category.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEditCategory(category)}
                      data-testid={`edit-category-${category.id}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteCategory(category.id)}
                      className="text-red-400 hover:text-red-300"
                      data-testid={`delete-category-${category.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Consoles */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Consolas y PCs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {consoles.map((console) => (
              <Card key={console.id} className="bg-slate-900/50 border-slate-800 p-6 card-hover" data-testid={`console-${console.id}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-cyan-500/10 rounded-xl">
                      <Gamepad2 className="w-6 h-6 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{console.name}</h3>
                      <p className="text-sm text-slate-400">{getCategoryName(console.category_id)}</p>
                    </div>
                  </div>
                </div>
                <div className="mb-4">
                  {getStatusBadge(console.status)}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => openEditConsole(console)}
                    className="flex-1 bg-slate-700 hover:bg-slate-600"
                    data-testid={`edit-console-${console.id}`}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDeleteConsole(console.id)}
                    className="bg-red-600 hover:bg-red-700"
                    data-testid={`delete-console-${console.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Consoles;