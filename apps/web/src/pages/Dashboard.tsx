import { useEffect, useState } from 'react';
import { 
  Grid, Typography, Button, Dialog, DialogTitle, DialogContent, 
  TextField, DialogActions, Box, Card, CardContent, Chip, IconButton 
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import TerminalIcon from '@mui/icons-material/Terminal';
import api from '../api/client';
import { socket } from '../api/socket';

interface Metric {
  cpuUsage: number;
  ramUsage: number;
  ramTotal: number;
  diskUsage: number;
  diskTotal: number;
  netIn: number;
  netOut: number;
  timestamp: string;
}

interface Server {
  id: string;
  name: string;
  status: string;
  metrics: Metric[];
}

const Dashboard = () => {
  const [servers, setServers] = useState<Server[]>([]);
  const [open, setOpen] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [installCommand, setInstallCommand] = useState('');
  const [commandDialogOpen, setCommandDialogOpen] = useState(false);

  const fetchServers = async () => {
    try {
      const res = await api.get('/servers');
      setServers(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchServers();
    socket.connect();

    socket.on('dashboard-update', (data: any) => {
      setServers((prev) => prev.map((s) => {
        if (s.id === data.serverId) {
          return {
            ...s,
            status: data.status,
            metrics: [data] // Replace or push
          };
        }
        return s;
      }));
    });

    return () => {
      socket.off('dashboard-update');
      socket.disconnect();
    };
  }, []);

  const handleAddServer = async () => {
    try {
      const res = await api.post('/servers', { name: newServerName });
      setOpen(false);
      setNewServerName('');
      fetchServers();
      // Show install command immediately
      const cmdRes = await api.get(`/servers/${res.data.id}/install-command`);
      setInstallCommand(cmdRes.data.command);
      setCommandDialogOpen(true);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await api.delete(`/servers/${id}`);
      fetchServers();
    } catch (error) {
      console.error(error);
    }
  };

  const showCommand = async (id: string) => {
    try {
      const res = await api.get(`/servers/${id}/install-command`);
      setInstallCommand(res.data.command);
      setCommandDialogOpen(true);
    } catch (error) {
      console.error(error);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Dashboard</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
          Add Server
        </Button>
      </Box>

      <Grid container spacing={3}>
        {servers.map((server) => {
          const metric = server.metrics[0];
          return (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={server.id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">{server.name}</Typography>
                    <Chip 
                      label={server.status} 
                      color={server.status === 'online' ? 'success' : 'error'} 
                      size="small" 
                    />
                  </Box>
                  
                  {metric ? (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        CPU: {metric.cpuUsage.toFixed(1)}%
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        RAM: {formatBytes(metric.ramUsage)} / {formatBytes(metric.ramTotal)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Disk: {formatBytes(metric.diskUsage)} / {formatBytes(metric.diskTotal)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Net: ↓{formatBytes(metric.netIn)}/s ↑{formatBytes(metric.netOut)}/s
                      </Typography>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">No data received yet</Typography>
                  )}

                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                    <IconButton onClick={() => showCommand(server.id)} size="small">
                      <TerminalIcon />
                    </IconButton>
                    <IconButton onClick={() => handleDelete(server.id)} size="small" color="error">
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Add Server Dialog */}
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>Add New VPS</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Server Name"
            fullWidth
            value={newServerName}
            onChange={(e) => setNewServerName(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleAddServer} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>

      {/* Install Command Dialog */}
      <Dialog open={commandDialogOpen} onClose={() => setCommandDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Install Agent</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>Run this command on your VPS:</Typography>
          <Box 
            component="pre" 
            sx={{ 
              p: 2, 
              bgcolor: 'background.paper', 
              borderRadius: 1, 
              overflowX: 'auto',
              border: '1px solid #444' 
            }}
          >
            {installCommand}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCommandDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Dashboard;
