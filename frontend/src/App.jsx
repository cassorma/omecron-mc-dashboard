import React, { useState, useEffect } from 'react';

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(true);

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

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000); // Poll every 10 seconds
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
            <button className="px-3 py-1.5 bg-[#1e1e1e] hover:bg-[#2a2a2a] rounded text-sm font-medium transition-colors">
              Restart
            </button>
            <button className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded text-sm font-medium transition-colors text-white">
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab !== 'dashboard' && (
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
