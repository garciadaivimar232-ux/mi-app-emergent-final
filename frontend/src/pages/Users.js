import { useState, useEffect } from 'react';
import { API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { CheckCircle, XCircle, Users } from 'lucide-react';

const UsersPage = () => {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const fetchPendingUsers = async () => {
    try {
      const response = await axios.get(`${API}/auth/pending-users`);
      setPendingUsers(response.data);
    } catch (error) {
      toast.error('Error al cargar usuarios pendientes');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId) => {
    try {
      await axios.post(`${API}/auth/approve-user/${userId}`);
      toast.success('Usuario aprobado');
      fetchPendingUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al aprobar usuario');
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      main_admin: 'Administrador Principal',
      admin: 'Administrador',
      employee: 'Empleado'
    };
    return labels[role] || role;
  };

  const getRoleBadge = (role) => {
    const colors = {
      main_admin: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
      admin: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
      employee: 'bg-green-500/10 text-green-400 border-green-500/30'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${colors[role]}`}>
        {getRoleLabel(role)}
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
      <div className="space-y-8" data-testid="users-page">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Gestión de Usuarios</h1>
          <p className="text-slate-400">Aprueba nuevos usuarios para el sistema</p>
        </div>

        {pendingUsers.length === 0 ? (
          <Card className="bg-slate-900/50 border-slate-800 p-12 text-center">
            <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No hay usuarios pendientes de aprobación</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pendingUsers.map((user) => (
              <Card
                key={user.id}
                className="bg-slate-900/50 border-slate-800 p-6 card-hover"
                data-testid={`pending-user-${user.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">{user.username}</h3>
                    <p className="text-slate-400 text-sm mb-2">{user.email}</p>
                    {getRoleBadge(user.role)}
                  </div>
                </div>
                
                <div className="bg-slate-800/50 rounded-lg p-3 mb-4">
                  <p className="text-slate-400 text-sm">Fecha de registro</p>
                  <p className="text-white">
                    {new Date(user.created_at).toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>

                <Button
                  onClick={() => handleApprove(user.id)}
                  className="w-full bg-green-600 hover:bg-green-700"
                  data-testid={`approve-user-${user.id}`}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Aprobar Usuario
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default UsersPage;