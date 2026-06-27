import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../api/client';
import type { Device, User } from '../types';
import { 
  Smartphone, 
  PlusCircle, 
  Edit, 
  Trash2, 
  X, 
  Check, 
  AlertCircle, 
  Cpu,
  Monitor,
  HardDrive
} from 'lucide-react';

const deviceSchema = z.object({
  manufacturer: z.string().min(1, 'Manufacturer is required'),
  model_name: z.string().min(1, 'Model name is required'),
  device_code: z.string().min(1, 'Device identifier code is required'),
  screen_resolution: z.string().regex(/^\d+x\d+$/, 'Resolution must match format WidthxHeight (e.g. 1080x2400)'),
  android_version_default: z.string().min(1, 'Android version is required'),
  cpu_architecture: z.string().min(1, 'CPU architecture is required'),
  ram_gb: z.number().int().min(1, 'RAM size must be at least 1 GB'),
  is_active: z.boolean()
});

type DeviceFields = z.infer<typeof deviceSchema>;

export default function Devices() {
  const { user } = useOutletContext<{ user: User }>();
  const queryClient = useQueryClient();
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<DeviceFields>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      is_active: true
    }
  });

  // 1. Fetch devices
  const { data: devices, isLoading } = useQuery<Device[]>({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await api.get('/devices');
      return res.data;
    }
  });

  // 2. Mutations
  const createMutation = useMutation({
    mutationFn: (data: DeviceFields) => api.post('/devices', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      handleCloseForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to register device.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: number; payload: DeviceFields }) => 
      api.put(`/devices/${data.id}`, data.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      handleCloseForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to update device.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/devices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      if (selectedDevice?.id === editingId) setSelectedDevice(null);
    }
  });

  // Handlers
  const handleOpenCreate = () => {
    reset({
      manufacturer: '',
      model_name: '',
      device_code: '',
      screen_resolution: '',
      android_version_default: '',
      cpu_architecture: 'ARM64-v8a',
      ram_gb: 8,
      is_active: true
    });
    setEditingId(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (device: Device, e: React.MouseEvent) => {
    e.stopPropagation();
    setValue('manufacturer', device.manufacturer);
    setValue('model_name', device.model_name);
    setValue('device_code', device.device_code);
    setValue('screen_resolution', device.screen_resolution);
    setValue('android_version_default', device.android_version_default);
    setValue('cpu_architecture', device.cpu_architecture);
    setValue('ram_gb', device.ram_gb);
    setValue('is_active', device.is_active);
    setEditingId(device.id);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError(null);
    reset();
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this device configuration from the catalog?')) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = (data: DeviceFields) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, payload: data });
    } else {
      createMutation.mutate(data);
    }
  };

  const canEdit = user?.role === 'Admin';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Columns: Devices Grid */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Smartphone className="h-6 w-6 text-brand-500" />
              Device Catalog
            </h1>
            <p className="text-xs text-gray-400 mt-1">Manage physical hardware profiles targeting validation runs.</p>
          </div>
          {canEdit && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 text-xs font-semibold tracking-wide transition-all shadow-md shadow-brand-600/15"
            >
              <PlusCircle className="h-4 w-4" />
              Register Device
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : devices && devices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {devices.map(d => (
              <div
                key={d.id}
                onClick={() => setSelectedDevice(d)}
                className={`glass-card p-6 cursor-pointer flex flex-col justify-between border-2 transition-all ${
                  selectedDevice?.id === d.id 
                    ? 'border-brand-500/80 bg-brand-600/5 shadow-brand-500/5' 
                    : 'border-gray-800/50 hover:bg-gray-900/10'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400 bg-brand-500/5 px-2 py-0.5 rounded border border-brand-500/10">
                        {d.manufacturer}
                      </span>
                      <h3 className="font-extrabold text-white text-base mt-2">{d.model_name}</h3>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      d.is_active 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-gray-800 text-gray-500 border border-gray-750'
                    }`}>
                      {d.is_active ? 'Active' : 'Maintenance'}
                    </span>
                  </div>
                  
                  {/* Spec Row */}
                  <div className="grid grid-cols-3 gap-2 mt-4 bg-gray-950/40 p-3 rounded-lg border border-gray-850/50 text-[11px]">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Monitor className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />
                      <span className="truncate">{d.screen_resolution}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Cpu className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />
                      <span className="truncate">Android {d.android_version_default}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <HardDrive className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />
                      <span className="truncate">{d.ram_gb} GB RAM</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-800/50 text-xs">
                  <span className="text-[10px] font-mono text-gray-500">ID: {d.device_code}</span>
                  {canEdit && (
                    <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleOpenEdit(d, e)}
                        className="p-1.5 hover:bg-gray-800 rounded border border-transparent hover:border-gray-750 text-gray-400 hover:text-white transition-all"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDelete(d.id, e)}
                        className="p-1.5 hover:bg-red-500/10 rounded border border-transparent hover:border-red-500/20 text-gray-500 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-panel p-12 text-center text-gray-500 text-sm">
            No devices configured in the catalog.
          </div>
        )}
      </div>

      {/* Right Column: Detail / Form panel */}
      <div className="lg:col-span-1">
        {isFormOpen ? (
          <div className="glass-panel p-6 border-brand-500/20">
            <div className="flex items-center justify-between mb-6 border-b border-gray-850 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingId ? 'Edit Hardware Profile' : 'Register Target Profile'}
              </h2>
              <button onClick={handleCloseForm} className="text-gray-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 flex items-start gap-2.5 rounded border border-red-500/10 bg-red-500/5 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Manufacturer</label>
                  <input
                    {...register('manufacturer')}
                    type="text"
                    placeholder="e.g. Google"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.manufacturer && <p className="text-[10px] text-red-400 mt-1">{errors.manufacturer.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Model Name</label>
                  <input
                    {...register('model_name')}
                    type="text"
                    placeholder="e.g. Pixel 8 Pro"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.model_name && <p className="text-[10px] text-red-400 mt-1">{errors.model_name.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Device Code / ADB Serial ID</label>
                <input
                  {...register('device_code')}
                  type="text"
                  placeholder="e.g. sm-s911b"
                  className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.device_code && <p className="text-[10px] text-red-400 mt-1">{errors.device_code.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Resolution</label>
                  <input
                    {...register('screen_resolution')}
                    type="text"
                    placeholder="WidthxHeight"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.screen_resolution && <p className="text-[10px] text-red-400 mt-1">{errors.screen_resolution.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Default Android SDK</label>
                  <input
                    {...register('android_version_default')}
                    type="text"
                    placeholder="e.g. 14"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.android_version_default && <p className="text-[10px] text-red-400 mt-1">{errors.android_version_default.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">CPU Architecture</label>
                  <input
                    {...register('cpu_architecture')}
                    type="text"
                    placeholder="e.g. ARM64"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.cpu_architecture && <p className="text-[10px] text-red-400 mt-1">{errors.cpu_architecture.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">RAM Size (GB)</label>
                  <input
                    {...register('ram_gb', { valueAsNumber: true })}
                    type="number"
                    placeholder="e.g. 8"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.ram_gb && <p className="text-[10px] text-red-400 mt-1">{errors.ram_gb.message}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2 py-2">
                <input
                  {...register('is_active')}
                  type="checkbox"
                  id="is_active"
                  className="rounded bg-gray-950 border-gray-800 text-brand-500 focus:ring-0 focus:ring-offset-0"
                />
                <label htmlFor="is_active" className="text-xs font-semibold text-gray-300 uppercase tracking-wider cursor-pointer select-none">
                  Available for scheduling
                </label>
              </div>

              <div className="flex gap-3 pt-3 border-t border-gray-850">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 py-2 text-center rounded border border-gray-800 bg-transparent text-gray-400 text-xs hover:bg-gray-900 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-grow py-2 rounded bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold tracking-wide shadow-md shadow-brand-500/10 flex items-center justify-center gap-1.5"
                >
                  {(createMutation.isPending || updateMutation.isPending) ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Save Hardware
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : selectedDevice ? (
          <div className="glass-panel p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-800/60 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-brand-400" />
                Spec Sheet
              </h2>
              <button onClick={() => setSelectedDevice(null)} className="text-gray-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Manufacturer</span>
                  <p className="text-sm font-bold text-white">{selectedDevice.manufacturer}</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Model Name</span>
                  <p className="text-sm font-bold text-white text-right">{selectedDevice.model_name}</p>
                </div>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Device ADB Code</span>
                <p className="text-xs font-mono text-brand-400 bg-gray-950/60 p-2.5 rounded border border-gray-850 mt-1">{selectedDevice.device_code}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Resolution</span>
                  <p className="text-xs text-gray-200 mt-0.5">{selectedDevice.screen_resolution}</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Default Android Version</span>
                  <p className="text-xs text-gray-200 mt-0.5">Android {selectedDevice.android_version_default}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">CPU ABI</span>
                  <p className="text-xs text-gray-200 mt-0.5">{selectedDevice.cpu_architecture}</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">RAM Capacity</span>
                  <p className="text-xs text-gray-200 mt-0.5">{selectedDevice.ram_gb} GB</p>
                </div>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Target Catalog Status</span>
                <p className="text-xs mt-1.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedDevice.is_active 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                      : 'bg-gray-800 text-gray-500 border border-gray-750'
                  }`}>
                    {selectedDevice.is_active ? 'Available for test runs' : 'Unavailable (Maintenance)'}
                  </span>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-panel p-6 text-center text-xs text-gray-500 flex flex-col items-center gap-3">
            <div className="p-3 bg-gray-950/40 rounded-full border border-gray-850">
              <Smartphone className="h-6 w-6 text-gray-600" />
            </div>
            <span>Select a hardware device from the catalog list to inspect full hardware specs and availability.</span>
          </div>
        )}
      </div>
    </div>
  );
}
