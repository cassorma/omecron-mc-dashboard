import React, { useState, useEffect } from 'react';

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  
  // Console state
  const [consoleInput, setConsoleInput] = useState('');
  const [consoleLogs, setConsoleLogs] = useState([
    { type: 'system', text: 'Welcome to Omecron Dashboard Console. Ready for commands...' }
  ]);

  const fetchStatus = async () => {
    try {
      const response = await fetch('http://10.20.209.113:8000/api/status');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      setData(result);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch server status:', err);
      setError('Unable to connect to Dashboard API');
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceAction = async (action, service) => {
    try {
      const response = await fetch(`http://10.20.209.113:8000/api/service/${action}/${service}`, {
        method: 'POST',
      });
      const result = await response.json();
      if (!result.success) {
        alert(`Error: ${result.message}`);
      } else {
        alert(result.message);
        fetchStatus();
      }
    } catch (err) {
      alert('Network error while controlling service');
    }
  };

  const sendRconCommand = async (e) => {
    e.preventDefault();
    if (!consoleInput.trim()) return;

    const cmd = consoleInput;
    setConsoleInput('');
    setConsoleLogs(prev => [...prev, { type: 'user', text: `> ${cmd}` }]);

    try {
      const response = await fetch('http://10.20.209.113:8000/api/rcon/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd }),
      });
      const result = await response.json();
      
      if (result.success) {
        setConsoleLogs(prev => [...prev, { type: 'server', text: result.message }]);
      } else {
        setConsoleLogs(prev => [...prev, { type: 'error', text: `Error: ${result.message}` }]);
      }
    } catch (err) {
      setConsoleLogs(prev => [...prev, { type: 'error', text: 'Failed to send command' }]);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#0a0a0a] text-[#09add3] font-medium">
        Initializing Omecron Dashboard...
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0a0a0a] text-[#e5e7eb]">
      {/* Sidebar */}
      <aside className="bsm-sidebar w-64 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-[#09add3] rounded-lg flex items-center justify-center font-bold text-black">Ω</div>
          <h1 className="font-bold text-lg tracking-tight">Omecron MC</h1>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full text-left px-4 py-2 rounded-md transition-colors ${activeTab === 'dashboard' ? 'bg-[#1e1e1e] text-[#09add3]' : 'hover:bg-[#1a1a1a]'}`}
          >
            📊 Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('console')}
            className={`w-full text-left px-4 py-2 rounded-md transition-colors ${activeTab === 'console' ? 'bg-[#1e1e1e] text-[#09add3]' : 'hover:bg-[#1a1a1a]'}`}
          >
            💻 Console
          </button>
          <button 
            onClick={() => setActiveTab('players')}
            className={`w-full text-left px-4 py-2 rounded-md transition-colors ${activeTab === 'players' ? 'bg-[#1e1e1e] text-[#09add3]' : 'hover:bg-[#1a1a1a]'}`}
          >
            👥 Players
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`w-full text-left px-4 py-2 rounded-md transition-colors ${activeTab === 'settings' ? 'bg-[#1e1e1e] text-[#09add3]' : 'hover:bg-[#1a1a1a]'}`}
          >
            ⚙️ Settings
          </button>
        </nav>

        <div className="p-4 border-t border-[#222] text-xs text-[#9ca3af]">
          v0.1.0-alpha • Omecron Tech
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 border-b border-[#222] flex items-center justify-between px-8 bg-[#0f0f0f]">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold capitalize">{activeTab}</h2>
            {data && (
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${data.services[0]?.status === 'online' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
              ● {data.services[0]?.status.toUpperCase()}
            </span>
            )}
          </div>
          
          <div className="flex gap-3">
            <button 
              onClick={() => handleServiceAction('restart', 'minecraft.service')}
              className="px-3 py-1.5 bg-[#1e1e1e] hover:bg-[#2a2a2a] rounded text-sm font-medium transition-colors"
            >
              Restart Server
            </button>
            <button 
              onClick={() => handleServiceAction('stop', 'minecraft.service')}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded text-sm font-medium transition-colors text-white"
            >
              Stop Server
            </button>
          </div>
        </header>

        {/* Page View */}
        <div className="flex-1 overflow-y-auto p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 text-red-500 rounded-md text-sm">
              ⚠️ {error}
            </div>
          )}

          {activeTab === 'dashboard' && data && (
            <div className="space-y-8">
              {/* System Metrics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bsm-card p-6">
                  <div className="text-sm text-[#9ca3af] mb-2">CPU Usage</div>
                  <div className="text-3xl font-bold">{data.system.cpu_usage}%</div>
                  <div className="mt-4 h-1 w-full bg-[#222] rounded-full overflow-hidden">
                    <div className="h-full bg-[#09add3]" style={{ width: `${data.system.cpu_usage}%` }}></div>
                  </div>
                </div>
                <div className="bsm-card p-6">
                  <div className="text-sm text-[#9ca3af] mb-2">RAM Usage</div>
                  <div className="text-3xl font-bold">{data.system.ram_usage}%</div>
                  <div className="mt-4 h-1 w-full bg-[#222] rounded-full overflow-hidden">
                    <div className="h-full bg-[#09add3]" style={{ width: `${data.system.ram_usage}%` }}></div>
                  </div>
                </div>
                <div className="bsm-card p-6">
                  <div className="text-sm text-[#9ca3af] mb-2">Active Players</div>
                  <div className="text-3xl font-bold">0 / 20</div>
                  <div className="mt-4 text-xs text-[#9ca3af]">Connected via Velocity Proxy</div>
                </div>
              </div>

              {/* Services Status Table */}
              <div className="bsm-card overflow-hidden">
                <div className="px-6 py-4 border-b border-[#222] bg-[#1a1a1a]">
                  <h3 className="font-semibold">Infrastructure Services</h3>
                </div>
                <table className="w-full text-left">
                  <thead className="text-xs uppercase text-[#9ca3af] bg-[#161616]">
                    <tr>
                      <th className="px-6 py-3">Service Name</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">PID</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#222]">
                    {data.services.map((service) => (
                      <tr key={service.name} className="hover:bg-[#1a1a1a] transition-colors">
                        <td className="px-6 py-4 font-medium">{service.name}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${service.status === 'online' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                            {service.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[#9ca3af] font-mono">{service.pid || 'N/A'}</td>
                        <td className="px-6 py-4 text-right space-x-2">
                          <button 
                            onClick={() => handleServiceAction('start', service.name)}
                            className={`px-2 py-1 rounded text-xs font-medium transition-colors ${service.status === 'online' ? 'opacity-50 cursor-not-allowed bg-gray-600' : 'bg-green-600 hover:bg-green-700 text-white'}`}
                            disabled={service.status === 'online'}
                          >
                            Start
                          </button>
                          <button 
                            onClick={() => handleServiceAction('restart', service.name)}
                            className="px-2 py-1 rounded text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                          >
                            Restart
                          </button>
                          <button 
                            onClick={() => handleServiceAction('stop', service.name)}
                            className={`px-2 py-1 rounded text-xs font-medium transition-colors ${service.status === 'offline' ? 'opacity-50 cursor-not-allowed bg-gray-600' : 'bg-red-600 hover:bg-red-700 text-white'}`}
                            disabled={service.status === 'offline'}
                          >
                            Stop
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'console' && (
            <div className="flex flex-col h-full bg-[#111] rounded-lg border border-[#222] overflow-hidden">
              <div className="flex-1 p-4 font-mono text-sm overflow-y-auto space-y-1">
                {consoleLogs.map((log, i) => (
                  <div key={i} className={`
                    ${log.type === 'user' ? 'text-[#09add3]' : ''}
                    ${log.type === 'server' ? 'text-[#e5e7eb]' : ''}
                    ${log.type === 'error' ? 'text-red-400' : ''}
                    ${log.type === 'system' ? 'text-gray-500 italic' : ''}
                  `}>
                    {log.text}
                  </div>
                ))}
              </div>
              <form onSubmit={sendRconCommand} className="p-4 bg-[#1a1a1a] border-t border-[#222] flex gap-3">
                <span className="text-[#09add3] font-mono self-center">&gt;</span>
                <input 
                  type="text" 
                  value={consoleInput}
                  onChange={(e) => setConsoleInput(e.target.value)}
                  className="flex-1 bg-transparent border-none outline-none text-sm font-mono text-white"
                  placeholder="Enter RCON command..."
                />
                <button 
                  type="submit"
                  className="px-4 py-1 bg-[#09add3] text-black rounded text-sm font-bold hover:bg-[#089ccb] transition-colors"
                >
                  Send
                </button>
              </form>
            </div>
          )}

          {activeTab !== 'dashboard' && activeTab !== 'console' && (
            <div className="flex items-center justify-center h-full text-[#9ca3af] italic">
              {activeTab} view is currently under development.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
