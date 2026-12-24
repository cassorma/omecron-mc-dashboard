import React, { useState, useEffect } from 'react';

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  
  const [consoleInput, setConsoleInput] = useState('');
  const [consoleLogs, setConsoleLogs] = useState([
    { type: 'system', text: 'Omecron Command Center initialized. Awaiting input...' }
  ]);

  const [selectedConfigSvc, setSelectedConfigSvc] = useState('velocity');
  const [configContent, setConfigContent] = useState('');
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const [selectedLogSvc, setSelectedLogSvc] = useState('minecraft');
  const [logContent, setLogContent] = useState('');
  const [isFetchingLogs, setIsFetchingLogs] = useState(false);

  const [worlds, setWorlds] = useState([]);
  const [isFetchingWorlds, setIsFetchingWorlds] = useState(false);

  const [plugins, setPlugins] = useState([]);
  const [isFetchingPlugins, setIsFetchingPlugins] = useState(false);

  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/status');
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();
      setData(result);
      setError(null);
    } catch (err) {
      setError('API Connection Lost');
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceAction = async (action, service) => {
    try {
      const response = await fetch(`/api/service/${action}/${service}`, { method: 'POST' });
      const result = await response.json();
      if (!result.success) alert(`Error: ${result.message}`);
      else { alert(result.message); fetchStatus(); }
    } catch (err) {
      alert('Action failed');
    }
  };

  const sendRconCommand = async (e) => {
    e.preventDefault();
    if (!consoleInput.trim()) return;
    const cmd = consoleInput;
    setConsoleInput('');
    setConsoleLogs(prev => [...prev, { type: 'user', text: `> ${cmd}` }]);
    try {
      const response = await fetch('/api/rcon/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd }),
      });
      const result = await response.json();
      if (result.success) setConsoleLogs(prev => [...prev, { type: 'server', text: result.message }]);
      else setConsoleLogs(prev => [...prev, { type: 'error', text: `Error: ${result.message}` }]);
    } catch (err) {
      setConsoleLogs(prev => [...prev, { type: 'error', text: 'Network Error' }]);
    }
  };

  const loadConfig = async (svc) => {
    setSelectedConfigSvc(svc);
    try {
      const response = await fetch(`/api/config/${svc}`);
      const result = await response.json();
      setConfigContent(result.content || '');
    } catch (err) {
      alert('Failed to load config');
    }
  };

  const saveConfig = async () => {
    setIsSavingConfig(true);
    try {
      const response = await fetch(`/api/config/${selectedConfigSvc}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: configContent }),
      });
      const result = await response.json();
      if (result.success) alert('Configuration updated & restarted');
      else alert(`Error: ${result.message}`);
    } catch (err) {
      alert('Network error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const fetchLogs = async (svc) => {
    setSelectedLogSvc(svc);
    setIsFetchingLogs(true);
    try {
      const response = await fetch(`/api/logs/${svc}`);
      const result = await response.json();
      setLogContent(result.logs || '');
    } catch (err) {
      setLogContent('Error fetching logs.');
    } finally {
      setIsFetchingLogs(false);
    }
  };

  const fetchWorlds = async () => {
    setIsFetchingWorlds(true);
    try {
      const response = await fetch('/api/worlds');
      const result = await response.json();
      setWorlds(result.worlds || []);
    } catch (err) {
      alert('Failed to fetch worlds');
    } finally {
      setIsFetchingWorlds(false);
    }
  };

  const handleWorldAction = async (action, world) => {
    if (action === 'delete' && !window.confirm(`Permanently delete ${world}?`)) return;
    try {
      const response = await fetch(`/api/worlds/${action}/${world}`, { method: 'POST' });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchWorlds(); }
      else alert(`Error: ${result.message}`);
    } catch (err) {
      alert('Action failed');
    }
  };

  const exportWorld = (world) => {
    window.open(`/api/worlds/export/${world}`, '_blank');
  };

  const uploadWorld = async (e) => {
    e.preventDefault();
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch('/api/worlds/upload', { method: 'POST', body: formData });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchWorlds(); }
      else alert(`Error: ${result.message}`);
    } catch (err) {
      alert('Upload failed');
    }
  };

  const fetchPlugins = async () => {
    setIsFetchingPlugins(true);
    try {
      const response = await fetch('/api/plugins');
      const result = await response.json();
      setPlugins(result.plugins || []);
    } catch (err) {
      alert('Failed to fetch plugins');
    } finally {
      setIsFetchingPlugins(false);
    }
  };

  const handlePluginAction = async (action, plugin) => {
    if (action === 'delete' && !window.confirm(`Remove plugin ${plugin}?`)) return;
    try {
      const response = await fetch(`/api/plugins/${action}/${plugin}`, { method: 'POST' });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchPlugins(); }
      else alert(`Error: ${result.message}`);
    } catch (err) {
      alert('Action failed');
    }
  };

  const exportPlugin = (plugin) => {
    window.open(`/api/plugins/export/${plugin}`, '_blank');
  };

  const uploadPlugin = async (e) => {
    e.preventDefault();
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch('/api/plugins/upload', { method: 'POST', body: formData });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchPlugins(); }
      else alert(`Error: ${result.message}`);
    } catch (err) {
      alert('Upload failed');
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) return (
    <div className="min-h-screen bg-[#0c0c0c] text-white flex items-center justify-center font-mono">
      <div className="text-xs animate-pulse text-gray-500 uppercase tracking-widest">Loading Systems...</div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-[#0c0c0c] text-white flex items-center justify-center font-mono">
      <div className="text-center p-6 border border-red-900 bg-red-950/20 rounded">
        <div className="text-red-500 font-bold mb-2">SYSTEM ERROR</div>
        <div className="text-xs text-red-300 mb-4">{error}</div>
        <button onClick={fetchStatus} className="px-3 py-1 text-xs border border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-colors">Retry Connection</button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#0c0c0c] text-[#c5c5c5] font-mono text-xs overflow-hidden">
      <aside className="w-56 bg-[#161616] border-r border-[#242424] flex flex-col">
        <div className="p-5 border-b border-[#242424] flex items-center gap-3 bg-[#1a1a1a]">
          <div className="w-3 h-3 bg-blue-500 rounded-sm shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
          <span className="font-bold tracking-tight uppercase text-white text-sm">Omecron Admin</span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full text-left px-3 py-2 rounded-sm transition-all ${activeTab === 'dashboard' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500'}`}>
            <span className="mr-2 opacity-50">☊</span> SYSTEM STATUS
          </button>
          <button onClick={() => setActiveTab('console')} className={`w-full text-left px-3 py-2 rounded-sm transition-all ${activeTab === 'console' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500'}`}>
            <span className="mr-2 opacity-50">⌨</span> RCON CONSOLE
          </button>
          <button onClick={() => setActiveTab('config')} className={`w-full text-left px-3 py-2 rounded-sm transition-all ${activeTab === 'config' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500'}`}>
            <span className="mr-2 opacity-50">⚙</span> CONFIG EDITOR
          </button>
          <button onClick={() => setActiveTab('logs')} className={`w-full text-left px-3 py-2 rounded-sm transition-all ${activeTab === 'logs' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500'}`}>
            <span className="mr-2 opacity-50">📜</span> SYSTEM LOGS
          </button>
          <div className="my-6 border-t border-[#242424] pt-4">
            <div className="px-3 text-[10px] text-gray-600 uppercase mb-2 tracking-widest font-bold">Management</div>
            <button onClick={() => { setActiveTab('worlds'); fetchWorlds(); }} className={`w-full text-left px-3 py-2 rounded-sm transition-all ${activeTab === 'worlds' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500'}`}>
              <span className="mr-2 opacity-50">🌍</span> WORLD MANAGER
            </button>
            <button onClick={() => { setActiveTab('plugins'); fetchPlugins(); }} className={`w-full text-left px-3 py-2 rounded-sm transition-all ${activeTab === 'plugins' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500'}`}>
              <span className="mr-2 opacity-50">📦</span> PLUGIN MANAGER
            </button>
          </div>
        </nav>
        <div className="p-4 bg-[#121212] border-t border-[#242424] text-[10px] text-gray-600 flex justify-between items-center">
          <span className="opacity-70">CORE: v1.2.0</span>
          <span className="text-blue-500 font-bold">STABLE</span>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 bg-[#161616] border-b border-[#242424] flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-6">
            <span className="text-white font-bold uppercase tracking-widest text-xs">{activeTab.replace('_', ' ')}</span>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-600 uppercase text-[10px]">CPU</span>
                <span className="text-white font-mono">{data?.system.cpu_usage}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600 uppercase text-[10px]">RAM</span>
                <span className="text-white font-mono">{data?.system.ram_usage}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600 uppercase text-[10px]">DISK</span>
                <span className="text-white font-mono">{data?.system.ram_total}%</span>
              </div>
            </div>
          </div>
          <div className="text-gray-600 text-[10px] font-mono">{new Date().toUTCString()}</div>
        </header>
        <div className="flex-1 overflow-auto p-6 bg-[#0c0c0c]">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 bg-[#161616] border border-[#242424] rounded-sm">
                  <div className="text-gray-600 uppercase text-[10px] mb-2 font-bold">Network Latency</div>
                  <div className="text-2xl text-white font-mono font-bold">12ms <span className="text-xs text-green-500 font-normal ml-2">Optimal</span></div>
                </div>
                <div className="p-4 bg-[#161616] border border-[#242424] rounded-sm">
                  <div className="text-gray-600 uppercase text-[10px] mb-2 font-bold">Player Load</div>
                  <div className="text-2xl text-white font-mono font-bold">0 / 100 <span className="text-xs text-gray-500 font-normal ml-2">Idle</span></div>
                </div>
                <div className="p-4 bg-[#161616] border border-[#242424] rounded-sm">
                  <div className="text-gray-600 uppercase text-[10px] mb-2 font-bold">Uptime (Total)</div>
                  <div className="text-2xl text-white font-mono font-bold">4d 12h 18m <span className="text-xs text-blue-500 font-normal ml-2">Stable</span></div>
                </div>
              </div>
              <div className="bg-[#161616] border border-[#242424] rounded-sm overflow-hidden">
                <div className="p-3 border-b border-[#242424] bg-[#1a1a1a] flex justify-between items-center">
                  <span className="text-white font-bold uppercase text-xs tracking-widest">Service Matrix</span>
                  <button onClick={fetchStatus} className="text-[10px] text-blue-500 hover:text-blue-400 transition-colors font-bold uppercase">Force Refresh</button>
                </div>
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#1a1a1a] text-gray-600 border-b border-[#242424] text-[10px] uppercase">
                    <tr>
                      <th className="p-3 font-bold">Service</th>
                      <th className="p-3 font-bold">Status</th>
                      <th className="p-3 font-bold">Uptime</th>
                      <th className="p-3 font-bold text-right">Operations</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.services || []).map((svc, i) => (
                      <tr key={i} className="border-b border-[#242424] hover:bg-[#1f1f1f] transition-colors">
                        <td className="p-3 text-white font-bold uppercase tracking-tight">{svc.name}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase ${svc.status === 'online' ? 'bg-green-900/20 text-green-500 border border-green-800/50' : 'bg-red-900/20 text-red-500 border border-red-800/50'}`}>
                            {svc.status}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500 font-mono">{svc.status === 'online' ? (svc.uptime || 'N/A') : '---'}</td>
                        <td className="p-3 text-right space-x-2">
                          <button onClick={() => handleServiceAction('start', svc.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-green-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Start</button>
                          <button onClick={() => handleServiceAction('stop', svc.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-red-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Stop</button>
                          <button onClick={() => handleServiceAction('restart', svc.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-blue-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Restart</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === 'console' && (
            <div className="flex flex-col h-full">
              <div className="flex-1 bg-black border border-[#242424] rounded-sm overflow-hidden flex flex-col shadow-2xl">
                <div className="p-2 bg-[#161616] border-b border-[#242424] text-gray-600 text-[10px] flex justify-between items-center">
                  <span className="font-bold uppercase tracking-widest">RCON CHANNEL: 25575</span>
                  <button onClick={() => setConsoleLogs([{ type: 'system', text: 'Console cleared.' }])} className="hover:text-white transition-colors uppercase font-bold">Clear Log</button>
                </div>
                <div className="flex-1 p-4 overflow-auto font-mono space-y-1 scrollbar-hide">
                  {consoleLogs.map((log, i) => (
                    <div key={i} className={`text-xs leading-relaxed ${log.type === 'user' ? 'text-blue-400' : log.type === 'error' ? 'text-red-400' : 'text-gray-400'}`}>
                      {log.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={sendRconCommand} className="p-3 bg-[#161616] border-t border-[#242424] flex gap-3">
                  <span className="text-blue-500 font-bold text-sm py-1">⇶</span>
                  <input type="text" value={consoleInput} onChange={(e) => setConsoleInput(e.target.value)} className="flex-1 bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 transition-all font-mono" placeholder="Enter command..." />
                  <button type="submit" className="px-6 py-1 bg-blue-600 text-white rounded-sm text-xs font-bold hover:bg-blue-500 transition-all uppercase">Send</button>
                </form>
              </div>
            </div>
          )}
          {activeTab === 'config' && (
            <div className="flex h-full gap-6">
              <div className="w-48 shrink-0 space-y-1">
                {['velocity', 'lazymc', 'minecraft', 'geyser'].map(svc => (
                  <button key={svc} onClick={() => loadConfig(svc)} className={`w-full text-left px-3 py-2 rounded-sm text-xs uppercase transition-all font-bold ${selectedConfigSvc === svc ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-600'}`}>
                    {svc}
                  </button>
                ))}
              </div>
              <div className="flex-1 flex flex-col bg-[#161616] border border-[#242424] rounded-sm overflow-hidden shadow-lg">
                <div className="p-3 bg-[#1a1a1a] border-b border-[#242424] flex justify-between items-center">
                  <span className="text-white font-bold uppercase text-xs tracking-widest">{selectedConfigSvc} config</span>
                  <button onClick={saveConfig} disabled={isSavingConfig} className={`px-4 py-1 bg-blue-600 text-white rounded-sm text-xs font-bold hover:bg-blue-500 transition-all uppercase ${isSavingConfig ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    {isSavingConfig ? 'Saving...' : 'Save & Restart'}
                  </button>
                </div>
                <textarea value={configContent} onChange={(e) => setConfigContent(e.target.value)} className="flex-1 p-4 bg-black text-gray-400 font-mono text-xs focus:outline-none resize-none leading-relaxed" spellCheck="false" />
              </div>
            </div>
          )}
          {activeTab === 'logs' && (
            <div className="flex h-full gap-6">
              <div className="w-48 shrink-0 space-y-1">
                {['minecraft', 'velocity', 'lazymc', 'geyser'].map(svc => (
                  <button key={svc} onClick={() => fetchLogs(svc)} className={`w-full text-left px-3 py-2 rounded-sm text-xs uppercase transition-all font-bold ${selectedLogSvc === svc ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-600'}`}>
                    {svc}
                  </button>
                ))}
              </div>
              <div className="flex-1 bg-black border border-[#242424] rounded-sm overflow-hidden flex flex-col shadow-lg">
                <div className="p-3 bg-[#1a1a1a] border-b border-[#242424] flex justify-between items-center">
                  <span className="text-white font-bold uppercase text-xs tracking-widest">{selectedLogSvc} log</span>
                  {isFetchingLogs && <span className="text-blue-500 text-[10px] animate-pulse font-bold uppercase">Fetching...</span>}
                </div>
                <pre className="flex-1 p-4 overflow-auto text-gray-500 font-mono text-xs leading-relaxed scrollbar-hide">
                  {logContent || 'Select a service to view logs...'}
                </pre>
              </div>
            </div>
          )}
          {activeTab === 'worlds' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-white font-bold uppercase text-xs tracking-widest">World Registry</h2>
                <div className="flex gap-3">
                  <label className="px-3 py-1 bg-blue-600 text-white rounded-sm text-[10px] font-bold cursor-pointer hover:bg-blue-500 transition-all uppercase">
                    Upload World
                    <input type="file" onChange={uploadWorld} className="hidden" accept=".zip,.tar.gz" />
                  </label>
                  <button onClick={fetchWorlds} className="px-3 py-1 bg-[#242424] text-gray-400 rounded-sm text-[10px] font-bold hover:bg-[#333] transition-all uppercase">Refresh</button>
                </div>
              </div>
              <div className="bg-[#161616] border border-[#242424] rounded-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#1a1a1a] text-gray-600 border-b border-[#242424] text-[10px] uppercase">
                    <tr>
                      <th className="p-3 font-bold">World Name</th>
                      <th className="p-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {worlds.length === 0 ? (
                      <tr><td colSpan="2" className="p-3 text-center text-gray-600 italic text-xs">No worlds detected.</td></tr>
                    ) : (
                      worlds.map((world, i) => (
                        <tr key={i} className="border-b border-[#242424] hover:bg-[#1f1f1f] transition-colors">
                          <td className="p-3 text-white font-bold uppercase tracking-tight">{world.name}</td>
                          <td className="p-3 text-right space-x-2">
                            <button onClick={() => exportWorld(world.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-blue-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Export</button>
                            <button onClick={() => handleWorldAction('delete', world.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-red-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Delete</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === 'plugins' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-white font-bold uppercase text-xs tracking-widest">Plugin Manifest</h2>
                <div className="flex gap-3">
                  <label className="px-3 py-1 bg-blue-600 text-white rounded-sm text-[10px] font-bold cursor-pointer hover:bg-blue-500 transition-all uppercase">
                    Upload Plugin
                    <input type="file" onChange={uploadPlugin} className="hidden" accept=".jar" />
                  </label>
                  <button onClick={fetchPlugins} className="px-3 py-1 bg-[#242424] text-gray-400 rounded-sm text-[10px] font-bold hover:bg-[#333] transition-all uppercase">Refresh</button>
                </div>
              </div>
              <div className="bg-[#161616] border border-[#242424] rounded-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#1a1a1a] text-gray-600 border-b border-[#242424] text-[10px] uppercase">
                    <tr>
                      <th className="p-3 font-bold">Plugin Name</th>
                      <th className="p-3 font-bold">Disk Size</th>
                      <th className="p-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plugins.length === 0 ? (
                      <tr><td colSpan="3" className="p-3 text-center text-gray-600 italic text-xs">No plugins detected.</td></tr>
                    ) : (
                      plugins.map((plugin, i) => (
                        <tr key={i} className="border-b border-[#242424] hover:bg-[#1f1f1f] transition-colors">
                          <td className="p-3 text-white font-bold uppercase tracking-tight">{plugin.name || plugin}</td>
                          <td className="p-3 text-gray-500 font-mono">{plugin.size || 'N/A'}</td>
                          <td className="p-3 text-right space-x-2">
                            <button onClick={() => exportPlugin(plugin.name || plugin)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-blue-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Export</button>
                            <button onClick={() => handlePluginAction('delete', plugin.name || plugin)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-red-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Remove</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
