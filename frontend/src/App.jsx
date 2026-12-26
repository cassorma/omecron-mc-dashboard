import React, { useState, useEffect } from 'react';

const CONFIG_CATEGORIES = {
  velocity: {
    'General': ['bind-address', 'port', 'show-max-players', 'player-info-forwarding-mode'],
    'Networking': ['compression-threshold', 'compression-level', 'ping-pause'],
    'Security': ['forwarding.secret', 'haproxy']
  },
  lazymc: {
    'Hibernation': ['hibernation_timeout', 'wake_up_command', 'stop_command'],
    'RCON': ['rcon_port', 'rcon_password'],
    'Forwarding': ['forward_address', 'forward_port']
  },
  minecraft: {
    'Server': ['server-port', 'online-mode', 'motd', 'max-players', 'view-distance', 'simulation-distance'],
    'Game-Rules': ['spawn-protection', 'difficulty', 'gamemode'],
    'Network': ['server-ip', 'use-native-transport']
  },
  geyser: {
    'Bedrock-Settings': ['bedrock-port', 'clone-remote-port', 'auth-type'],
    'Networking': ['remote-address', 'remote-port', 'floodgate-id'],
    'Identity': ['send-floodgate-data', 'allow-non-floodgate']
  }
};

const Dashboard = ({ data, metrics, fetchStatus, fetchMetrics, restartAll }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-white font-bold uppercase text-xs tracking-widest">System Overview</h2>
      <div className="flex gap-2"><button onClick={() => { fetchStatus(); fetchMetrics(); }} className="px-3 py-1 bg-[#242424] text-gray-400 rounded-sm text-[10px] font-bold hover:bg-[#333] transition-all uppercase">Refresh All</button> <button onClick={restartAll} className="px-3 py-1 bg-red-900/30 text-red-400 border border-red-900/50 rounded-sm text-[10px] font-bold hover:bg-red-900/50 transition-all uppercase">Restart All</button></div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-blue-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Infrastructure</div>
        <div className="grid grid-cols-1 gap-4">
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">CPU Load</div>
            <div className="text-white text-lg font-mono">{data?.system?.cpu_usage?.toFixed(1) || '0'}%</div>
          </div>
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">Memory Usage</div>
            <div className="text-white text-lg font-mono">{data?.system?.ram_usage?.toFixed(1) || '0'}%</div>
          </div>
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">Disk Space</div>
            <div className="text-white text-lg font-mono">{data?.system?.disk_usage?.toFixed(1) || '0'}%</div>
          </div>
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">Total RAM</div>
            <div className="text-white text-lg font-mono">{data?.system?.ram_total ? (data.system.ram_total / 1024**3).toFixed(1) : '0'}GB</div>
          </div>
        </div>
      </div>
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-green-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Server Metrics</div>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">TPS</div>
            <div className="text-white text-lg font-mono">{metrics?.tps || '0.0'}</div>
          </div>
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">Players</div>
            <div className="text-white text-lg font-mono">{metrics?.players_online || 0} / {metrics?.players_max || 100}</div>
          </div>
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">JVM Heap</div>
            <div className="text-white text-lg font-mono">{metrics?.jvm_heap_usage ? metrics.jvm_heap_usage.toFixed(1) + ' MB' : 'N/A'}</div>
          </div>
          <div className="p-2 bg-black border border-[#222] rounded-sm">
            <div className="text-gray-600 uppercase text-[9px] font-bold">State</div>
            <div className="text-white text-xs font-bold uppercase">{metrics?.hibernation_state || 'Unknown'}</div>
          </div>
        </div>
      </div>
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-yellow-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Service Matrix</div>
        <div className="space-y-2">
          {data?.services?.map((svc, i) => (
            <div key={i} className="flex items-center justify-between p-2 bg-black border border-[#222] rounded-sm">
              <span className="text-gray-400 font-bold uppercase tracking-tight">{svc.name}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => restartService(svc.id)} className="px-2 py-0.5 bg-[#222] text-gray-500 hover:text-white border border-[#333] rounded-sm text-[9px] font-bold uppercase transition-all mr-1">Restart</button>
                <div className={"w-2 h-2 rounded-full " + (svc.status === 'online' ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]')}></div>
                <span className={"text-[10px] font-bold uppercase " + (svc.status === 'online' ? 'text-green-500' : 'text-red-500')}>{svc.status}</span>
              </div>
            </div>
    ))}
        </div>
      </div>
    </div>
    <div className="bg-[#161616] border border-[#242424] rounded-sm overflow-hidden shadow-lg flex flex-col">
      <div className="p-2 bg-[#1a1a1a] border-b border-[#242424] text-gray-600 text-[10px] font-bold uppercase tracking-widest">Player Registry</div>
      <div className="flex-1 p-4 overflow-auto max-h-[500px] font-mono text-[11px] space-y-1 scrollbar-hide">
        {metrics?.player_list && metrics.player_list.length > 0 ? (
          metrics.player_list.map((p, i) => (
            <div key={i} className="flex items-center gap-2 p-1 hover:bg-[#111] rounded-sm transition-colors group">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-gray-400 group-hover:text-white transition-colors">{p}</span>
            </div>
          ))
        ) : (
          <div className="text-center text-gray-600 italic py-10">No players online.</div>
        )}
      </div>
    </div>
  </div>
);

const Console = ({ consoleInput, setConsoleInput, consoleLogs, sendRconCommand }) => (
  <div className="flex flex-col h-full">
    <div className="flex-1 bg-black border border-[#242424] rounded-sm overflow-hidden flex flex-col shadow-2xl">
      <div className="p-2 bg-[#161616] border-b border-[#242424] text-gray-600 text-[10px] flex justify-between items-center">
        <span className="font-bold uppercase tracking-widest">RCON CHANNEL: 25575</span>
        <button onClick={() => setConsoleLogs([{ type: 'system', text: 'Console cleared.' }])} className="hover:text-white transition-colors uppercase font-bold">Clear Log</button>
      </div>
      <div className="flex-1 p-4 overflow-auto font-mono space-y-1 scrollbar-hide">
        {consoleLogs.map((log, i) => (
          <div key={i} className={"text-xs leading-relaxed " + (log.type === 'user' ? 'text-blue-400' : log.type === 'error' ? 'text-red-400' : 'text-gray-400')}>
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
);

const Config = ({ selectedConfigSvc, setSelectedConfigSvc, configContent, setConfigContent, configMode, setConfigMode, structuredConfig, setStructuredConfig, pendingChanges, setPendingChanges, isSavingConfig, saveConfig, saveStructuredConfig, loadConfig, loadStructuredConfig, CONFIG_CATEGORIES }) => {
  return (
    <div className="flex h-full gap-6">
      <div className="w-48 shrink-0 space-y-1">
        {['velocity', 'lazymc', 'minecraft', 'geyser'].map(svc => (
          <button key={svc} onClick={() => loadConfig(svc)} className={"w-full text-left px-3 py-2 rounded-sm text-xs uppercase transition-all font-bold " + (selectedConfigSvc === svc ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-600')}>
            {svc}
          </button>
        ))}
      </div>
      <div className="flex-1 flex flex-col bg-[#161616] border border-[#242424] rounded-sm overflow-hidden shadow-lg">
        <div className="p-3 bg-[#1a1a1a] border-b border-[#242424] flex justify-between items-center">
          <div className="flex items-center gap-4">
            <span className="text-white font-bold uppercase text-xs tracking-widest">{selectedConfigSvc} config</span>
            <div className="flex bg-black p-1 rounded-sm border border-[#333]">
              <button onClick={() => setConfigMode('raw')} className={"px-2 py-0.5 text-[10px] rounded-sm transition-all " + (configMode === 'raw' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-300')}>RAW</button>
              <button onClick={() => loadStructuredConfig(selectedConfigSvc)} className={"px-2 py-0.5 text-[10px] rounded-sm transition-all " + (configMode === 'structured' ? 'bg-blue-600 text-white' : 'hover:bg-[#1f1f1f] text-gray-500')}>UI</button>
            </div>
          </div>
          {configMode === 'raw' ? (
            <button onClick={saveConfig} disabled={isSavingConfig} className={"px-4 py-1 bg-blue-600 text-white rounded-sm text-xs font-bold hover:bg-blue-500 transition-all uppercase " + (isSavingConfig ? 'opacity-50 cursor-not-allowed' : '')}>
              {isSavingConfig ? 'Saving...' : 'Save & Restart'}
            </button>
          ) : (
            <button onClick={saveStructuredConfig} disabled={isSavingConfig || Object.keys(pendingChanges).length === 0} className={"px-4 py-1 bg-blue-600 text-white rounded-sm text-xs font-bold hover:bg-blue-500 transition-all uppercase " + (isSavingConfig || Object.keys(pendingChanges).length === 0 ? 'opacity-50 cursor-not-allowed' : '')}>
              {isSavingConfig ? 'Saving...' : 'Apply Changes'}
            </button>
          )}
        </div>
        {configMode === 'raw' ? (
          <textarea value={configContent} onChange={(e) => setConfigContent(e.target.value)} className="flex-1 p-4 bg-black text-gray-400 font-mono text-xs focus:outline-none resize-none leading-relaxed" spellCheck="false"></textarea>
        ) : (
          <div className="flex-1 p-6 overflow-auto bg-black space-y-8">
            {Object.entries(CONFIG_CATEGORIES?.[selectedConfigSvc] || {}).map(([category, keys]) => (
              <div key={category} className="space-y-3">
                <div className="text-blue-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">{category}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  {keys.map(key => {
                    const val = structuredConfig[key] || '';
                    const isPending = pendingChanges.hasOwnProperty(key);
                    const displayVal = isPending ? pendingChanges[key] : val;
                    const isBool = val === 'true' || val === 'false';
                    return (
                      <div key={key} className="flex items-center justify-between p-2 bg-[#111] border border-[#222] rounded-sm group">
                        <span className="text-gray-500 font-mono text-[11px]">{key}</span>
                        <div className="flex items-center gap-3">
                          {isBool ? (
                            <button onClick={() => setPendingChanges(prev => ({ ...prev, [key]: displayVal === 'true' ? 'false' : 'true' }))} className={"w-10 h-5 rounded-full transition-all relative " + (displayVal === 'true' ? 'bg-blue-600' : 'bg-gray-700')}>
                              <div className={"absolute top-1 w-3 h-3 bg-white rounded-full transition-all " + (displayVal === 'true' ? 'right-1' : 'left-1')} />
                            </button>
                          ) : (
                            <input type="text" value={displayVal} onChange={(e) => setPendingChanges(prev => ({ ...prev, [key]: e.target.value }))} className="bg-black border border-[#333] p-1 text-xs text-white focus:outline-none focus:border-blue-500 font-mono w-24 text-right" />
                          )}
                          {isPending && <span className="text-blue-500 text-[10px] font-bold animate-pulse">MOD</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {Object.keys(structuredConfig).filter(k => !Object.values(CONFIG_CATEGORIES?.[selectedConfigSvc] || {}).flat().includes(k)).length > 0 && (
              <div className="space-y-3">
                <div className="text-gray-600 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Other Settings</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  {Object.entries(structuredConfig).filter(([k]) => !Object.values(CONFIG_CATEGORIES?.[selectedConfigSvc] || {}).flat().includes(k)).map(([key, val]) => (
                    <div key={key} className="flex items-center justify-between p-2 bg-[#111] border border-[#222] rounded-sm">
                      <span className="text-gray-500 font-mono text-[11px]">{key}</span>
                      <input type="text" value={pendingChanges[key] !== undefined ? pendingChanges[key] : val} onChange={(e) => setPendingChanges(prev => ({ ...prev, [key]: e.target.value }))} className="bg-black border border-[#333] p-1 text-xs text-white focus:outline-none focus:border-blue-500 font-mono w-24 text-right" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const Logs = ({ selectedLogSvc, setSelectedLogSvc, logContent, isFetchingLogs, fetchLogs }) => (
  <div className="flex h-full gap-6">
    <div className="w-48 shrink-0 space-y-1">
      {['minecraft', 'velocity', 'lazymc', 'geyser'].map(svc => (
        <button key={svc} onClick={() => fetchLogs(svc)} className={"w-full text-left px-3 py-2 rounded-sm text-xs uppercase transition-all font-bold " + (selectedLogSvc === svc ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-600')}>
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
);

const Audit = ({ auditLogs }) => (
  <div className="bg-[#161616] border border-[#242424] p-4">
    <h2 className="text-white font-bold mb-4">Audit Log</h2>
    <div className="space-y-2">
      {auditLogs.map((log, i) => <div key={i} className="text-gray-400 text-xs font-mono">{log}</div>)}
    </div>
  </div>
);

const Worlds = ({ worlds, backups, fetchWorlds, handleWorldAction, restoreBackup, exportWorld, uploadWorld }) => (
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
        <tbody className="divide-y divide-[#242424]">
          {worlds.length === 0 ? (
            <tr><td colSpan="2" className="p-3 text-center text-gray-600 italic text-xs">No worlds detected.</td></tr>
          ) : (
            worlds.map((world, i) => (
              <tr key={i} className="hover:bg-[#1f1f1f] transition-colors">
                <td className="p-3 text-white font-bold uppercase tracking-tight">{world.name}</td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => handleWorldAction('backup', world.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-green-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Backup</button>
                  <button onClick={() => exportWorld(world.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-blue-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Export</button>
                  <button onClick={() => handleWorldAction('delete', world.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-red-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Delete</button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
    <div className="space-y-4">
      <h2 className="text-white font-bold uppercase text-xs tracking-widest">Backups Registry</h2>
      <div className="bg-[#161616] border border-[#242424] rounded-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#1a1a1a] text-gray-600 border-b border-[#242424] text-[10px] uppercase">
            <tr>
              <th className="p-3 font-bold">Backup Name</th>
              <th className="p-3 font-bold">Size</th>
              <th className="p-3 font-bold">Date</th>
              <th className="p-3 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]">
            {backups.length === 0 ? (
              <tr><td colSpan="4" className="p-3 text-center text-gray-600 italic text-xs">No backups found.</td></tr>
            ) : (
              backups.map((backup, i) => (
                <tr key={i} className="hover:bg-[#1f1f1f] transition-colors">
                  <td className="p-3 text-white font-bold uppercase tracking-tight">{backup.name}</td>
                  <td className="p-3 text-gray-500 font-mono">{backup.size}</td>
                  <td className="p-3 text-gray-500 font-mono">{backup.date}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => restoreBackup(backup.name)} className="px-2 py-1 bg-[#242424] text-gray-400 hover:bg-blue-700 hover:text-white border border-[#333] rounded-sm text-[10px] font-bold transition-all uppercase">Restore</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

const Plugins = ({ plugins, fetchPlugins, handlePluginAction, exportPlugin, uploadPlugin }) => (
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
        <tbody className="divide-y divide-[#242424]">
          {plugins.length === 0 ? (
            <tr><td colSpan="3" className="p-3 text-center text-gray-600 italic text-xs">No plugins detected.</td></tr>
          ) : (
            plugins.map((plugin, i) => (
              <tr key={i} className="hover:bg-[#1f1f1f] transition-colors">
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
);

const Players = ({ lpUser, setLpUser, playerAction, opsList, handleOpAction, fetchOps }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-white font-bold uppercase text-xs tracking-widest">Player Management</h2>
      <button onClick={fetchOps} className="px-3 py-1 bg-[#242424] text-gray-400 rounded-sm text-[10px] font-bold hover:bg-[#333] transition-all uppercase">Refresh Ops</button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-blue-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Player Action</div>
        <div className="space-y-3">
          <div className="flex gap-2">
            <input type="text" value={lpUser} onChange={(e) => setLpUser(e.target.value)} className="flex-1 bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="Player Name..." />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => playerAction('kick', lpUser)} className="p-2 bg-[#242424] text-gray-400 hover:bg-red-900 hover:text-white rounded-sm text-[10px] font-bold uppercase transition-all">Kick Player</button>
            <button onClick={() => playerAction('ban', lpUser)} className="p-2 bg-[#242424] text-gray-400 hover:bg-red-700 hover:text-white rounded-sm text-[10px] font-bold uppercase transition-all">Ban Player</button>
          </div>
        </div>
      </div>
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-green-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Operator List</div>
        <div className="max-h-40 overflow-auto space-y-1 scrollbar-hide">
          {opsList.length === 0 ? <div className="text-center text-gray-600 italic py-4">No operators found.</div> : opsList.map((op, i) => (
            <div key={i} className="flex items-center justify-between p-2 bg-black border border-[#222] rounded-sm">
              <span className="text-gray-400 font-mono">{op}</span>
              <button onClick={() => handleOpAction('remove', op)} className="text-red-500 hover:text-red-400 text-[10px] font-bold uppercase">Remove</button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input type="text" value={lpUser} onChange={(e) => setLpUser(e.target.value)} className="flex-1 bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="User to promote..." />
          <button onClick={() => handleOpAction('add', lpUser)} className="px-3 py-2 bg-blue-600 text-white rounded-sm text-[10px] font-bold uppercase">Add OP</button>
        </div>
      </div>
    </div>
  </div>
);

const Permissions = ({ lpUser, setLpUser, lpPerm, setLpPerm, lpGroup, setLpGroup, lpAction, lpGroups, selectedGroup, setSelectedGroup, groupPermissions, fetchGroupPermissions, handleGroupPermAction, newPerm, setNewPerm, fetchLpGroups }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-white font-bold uppercase text-xs tracking-widest">Permission Management (LuckPerms)</h2>
      <button onClick={fetchLpGroups} className="px-3 py-1 bg-[#242424] text-gray-400 rounded-sm text-[10px] font-bold hover:bg-[#333] transition-all uppercase">Refresh Groups</button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-blue-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">User Permission</div>
        <div className="space-y-3">
          <input type="text" value={lpUser} onChange={(e) => setLpUser(e.target.value)} className="w-full bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="Player Name..." />
          <input type="text" value={lpPerm} onChange={(e) => setLpPerm(e.target.value)} className="w-full bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="Permission Node..." />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => lpAction('perm', lpUser, lpPerm, 'add')} className="p-2 bg-[#242424] text-gray-400 hover:bg-green-700 hover:text-white rounded-sm text-[10px] font-bold uppercase transition-all">Add Perm</button>
            <button onClick={() => lpAction('perm', lpUser, lpPerm, 'remove')} className="p-2 bg-[#242424] text-gray-400 hover:bg-red-700 hover:text-white rounded-sm text-[10px] font-bold uppercase transition-all">Remove Perm</button>
          </div>
          <div className="pt-2 border-t border-[#222]">
            <div className="text-gray-600 uppercase text-[9px] font-bold mb-2">Assign Group</div>
            <div className="flex gap-2">
              <input type="text" value={lpGroup} onChange={(e) => setLpGroup(e.target.value)} className="flex-1 bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="Group Name..." />
              <button onClick={() => lpAction('group', lpUser, lpGroup, 'add')} className="px-3 py-2 bg-blue-600 text-white rounded-sm text-[10px] font-bold uppercase">Assign</button>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-[#161616] border border-[#242424] rounded-sm p-4 space-y-4 shadow-lg">
        <div className="text-green-500 uppercase text-[10px] font-bold tracking-widest border-b border-[#222] pb-1">Group Management</div>
        <div className="flex gap-2 mb-4">
          <select value={selectedGroup || ''} onChange={(e) => fetchGroupPermissions(e.target.value)} className="flex-1 bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono">
            <option value="">Select Group...</option>
            {lpGroups.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="max-h-60 overflow-auto space-y-1 scrollbar-hide">
          {groupPermissions.length === 0 ? <div className="text-center text-gray-600 italic py-4">No permissions found.</div> : groupPermissions.map((p, i) => (
            <div key={i} className="flex items-center justify-between p-2 bg-black border border-[#222] rounded-sm">
              <span className="text-gray-400 font-mono text-[10px]">{p}</span>
              <button onClick={() => handleGroupPermAction(selectedGroup, 'remove', p)} className="text-red-500 hover:text-red-400 text-[10px] font-bold uppercase">Remove</button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-2 border-t border-[#222]">
          <input type="text" value={newPerm} onChange={(e) => setNewPerm(e.target.value)} className="flex-1 bg-black border border-[#333] p-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="New node..." />
          <button onClick={() => { handleGroupPermAction(selectedGroup, 'add', newPerm); setNewPerm(''); }} className="px-3 py-2 bg-blue-600 text-white rounded-sm text-[10px] font-bold uppercase">Add</button>
        </div>
      </div>
    </div>
  </div>
);

function App() {
  const [data, setData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  const [apiKey, setApiKey] = useState(localStorage.getItem('omecron_api_key') || '');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInput, setAuthInput] = useState('');
  
  const [consoleInput, setConsoleInput] = useState('');
  const [consoleLogs, setConsoleLogs] = useState([{ type: 'system', text: 'Omecron Command Center initialized.' }]);

  const [selectedConfigSvc, setSelectedConfigSvc] = useState('velocity');
  const [configContent, setConfigContent] = useState('');
  const [configMode, setConfigMode] = useState('raw');
  const [structuredConfig, setStructuredConfig] = useState({});
  const [pendingChanges, setPendingChanges] = useState({});
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const [selectedLogSvc, setSelectedLogSvc] = useState('minecraft');
  const [logContent, setLogContent] = useState('');
  const [isFetchingLogs, setIsFetchingLogs] = useState(false);

  const [worlds, setWorlds] = useState([]);
  const [backups, setBackups] = useState([]);
  const [plugins, setPlugins] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [lpUser, setLpUser] = useState('');
  const [lpGroup, setLpGroup] = useState('');
  const [lpPerm, setLpPerm] = useState('');
  const [lpGroups, setLpGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupPermissions, setGroupPermissions] = useState([]);
  const [opsList, setOpsList] = useState([]);
  const [newPerm, setNewPerm] = useState('');

  const apiFetch = async (url, options = {}) => {
    const headers = { ...options.headers };
    if (apiKey) headers['X-API-Key'] = apiKey;
    const response = await fetch(url, { ...options, headers });
    if (response.status === 403) {
      setError('Invalid API Key');
      setShowAuthModal(true);
      throw new Error('Unauthorized');
    }
    return response;
  };

  
  
  const restartService = async (serviceId) => {
    try {
      const response = await apiFetch('/api/services/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: serviceId, action: 'restart' }),
      });
      const result = await response.json();
      if (result.success) {
        // No alert for individual restarts to avoid spam; just refresh
        fetchStatus();
      } else {
        alert("Error: " + result.message);
      }
    } catch (err) {
      alert('Failed to restart service');
    }
  };

  const restartAllServices = async () => {
    if (!window.confirm("Are you sure you want to restart ALL services? This will temporarily disconnect all players.")) return;
    try {
      const response = await apiFetch('/api/services/restart-all', { method: 'POST' });
      const result = await response.json();
      if (result.success) alert(result.message);
      else alert("Error: " + result.message);
      fetchStatus();
      fetchMetrics();
    } catch (err) {
      alert('Failed to restart all services');
    }
  };

  const fetchStatus = async () => {
    try {
      const response = await apiFetch('/api/status');
      const result = await response.json();
      setData(result);
      setError(null);
    } catch (err) {
      if (err.message !== 'Unauthorized') setError('API Connection Lost');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const response = await apiFetch('/api/metrics');
      const result = await response.json();
      setMetrics(result);
    } catch (err) {
      console.error('Metrics fetch failed:', err);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const response = await apiFetch('/api/audit');
      const result = await response.json();
      setAuditLogs(result.logs || []);
    } catch (err) {
      alert('Failed to fetch audit logs');
    }
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    localStorage.setItem('omecron_api_key', authInput);
    setApiKey(authInput);
    setShowAuthModal(false);
    setIsLoading(true);
    fetchStatus();
    fetchMetrics();
  };

  const sendRconCommand = async (e) => {
    e.preventDefault();
    if (!consoleInput.trim()) return;
    const cmd = consoleInput;
    setConsoleInput('');
    setConsoleLogs(prev => [...prev, { type: 'user', text: "> " + cmd }]);
    try {
      const response = await apiFetch('/api/rcon/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd }),
      });
      const result = await response.json();
      if (result.success) setConsoleLogs(prev => [...prev, { type: 'server', text: result.message }]);
      else setConsoleLogs(prev => [...prev, { type: 'error', text: "Error: " + result.message }]);
    } catch (err) {
      setConsoleLogs(prev => [...prev, { type: 'error', text: 'Network Error' }]);
    }
  };

  const loadConfig = async (svc) => {
    setSelectedConfigSvc(svc);
    setConfigMode('raw');
    setPendingChanges({});
    try {
      const response = await apiFetch("/api/config/" + svc);
      const result = await response.json();
      setConfigContent(result.content || '');
    } catch (err) {
      alert('Failed to load config');
    }
  };

  const loadStructuredConfig = async (svc) => {
    setSelectedConfigSvc(svc);
    setConfigMode('structured');
    setPendingChanges({});
    try {
      const response = await apiFetch("/api/config/structured/" + svc);
      const result = await response.json();
      setStructuredConfig(result);
    } catch (err) {
      alert('Failed to load structured config');
    }
  };

  const saveConfig = async () => {
    setIsSavingConfig(true);
    try {
      const response = await apiFetch("/api/config/" + selectedConfigSvc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: configContent }),
      });
      const result = await response.json();
      if (result.success) alert('Configuration updated & restarted');
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Network error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const saveStructuredConfig = async () => {
    setIsSavingConfig(true);
    try {
      const response = await apiFetch("/api/config/structured/" + selectedConfigSvc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingChanges),
      });
      const result = await response.json();
      if (result.success) {
        alert(result.message);
        loadStructuredConfig(selectedConfigSvc);
      } else alert("Error: " + result.message);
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
      const response = await apiFetch("/api/logs/" + svc);
      const result = await response.json();
      setLogContent(result.logs || '');
    } catch (err) {
      setLogContent('Error fetching logs.');
    } finally {
      setIsFetchingLogs(false);
    }
  };

  const fetchWorlds = async () => {
    try {
      const wRes = await apiFetch('/api/worlds');
      const wData = await wRes.json();
      setWorlds(wData.worlds || []);
      const bRes = await apiFetch('/api/backups');
      const bData = await bRes.json();
      setBackups(bData.backups || []);
    } catch (err) {
      alert('Failed to fetch worlds/backups');
    }
  };

  const handleWorldAction = async (action, world) => {
    if (action === 'delete' && !window.confirm("Permanently delete " + world + "?")) return;
    try {
      const response = await apiFetch("/api/worlds/" + action + "/" + world, { method: 'POST' });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchWorlds(); }
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Action failed');
    }
  };

  const restoreBackup = async (backup) => {
    if (!window.confirm("Restore backup " + backup + "?")) return;
    try {
      const response = await apiFetch("/api/backups/restore/" + backup, { method: 'POST' });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchWorlds(); }
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Restore failed');
    }
  };

  const exportWorld = (world) => {
    window.open("/api/worlds/export/" + world, '_blank');
  };

  const uploadWorld = async (e) => {
    e.preventDefault();
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await apiFetch('/api/worlds/upload', { method: 'POST', body: formData });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchWorlds(); }
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Upload failed');
    }
  };

  const fetchPlugins = async () => {
    try {
      const response = await apiFetch('/api/plugins');
      const result = await response.json();
      setPlugins(result.plugins || []);
    } catch (err) {
      alert('Failed to fetch plugins');
    }
  };

  const handlePluginAction = async (action, plugin) => {
    if (action === 'delete' && !window.confirm("Remove plugin " + plugin + "?")) return;
    try {
      const response = await apiFetch("/api/plugins/" + action + "/" + plugin, { method: 'POST' });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchPlugins(); }
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Action failed');
    }
  };

  const exportPlugin = (plugin) => {
    window.open("/api/plugins/export/" + plugin, '_blank');
  };

  const uploadPlugin = async (e) => {
    e.preventDefault();
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await apiFetch('/api/plugins/upload', { method: 'POST', body: formData });
      const result = await response.json();
      if (result.success) { alert(result.message); fetchPlugins(); }
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Upload failed');
    }
  };

  const playerAction = async (action, player) => {
    try {
      const response = await apiFetch('/api/players/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player, action }),
      });
      const result = await response.json();
      if (result.success) alert(result.message);
      else alert("Error: " + result.message);
    } catch (err) {
      alert('Action failed');
    }
  };

  const lpAction = async (type, user, target, action) => {
    const url = type === 'group' 
      ? "/api/lp/user/" + user + "/group/" + action + "/" + target
      : "/api/lp/user/" + user + "/permission/" + action + "/" + target;
    try {
      const response = await apiFetch(url, { method: 'POST' });
      const result = await response.json();
      if (result.success) alert(result.message);
      else alert("Error: " + result.message);
    } catch (err) {
      alert('LP Action failed');
    }
  };

  const fetchLpGroups = async () => {
    try {
      const response = await apiFetch('/api/lp/groups');
      const result = await response.json();
      setLpGroups(result.groups || []);
    } catch (err) {
      alert('Failed to fetch groups');
    }
  };

  const fetchGroupPermissions = async (group) => {
    setSelectedGroup(group);
    try {
      const response = await apiFetch('/api/lp/group/' + group + '/permissions');
      const result = await response.json();
      setGroupPermissions(result.permissions || []);
    } catch (err) {
      alert('Failed to fetch permissions');
    }
  };

  const handleGroupPermAction = async (group, action, perm) => {
    try {
      const response = await apiFetch('/api/lp/group/' + group + '/permission/' + action + '/' + perm, { method: 'POST' });
      const result = await response.json();
      if (result.success) {
        alert(result.message);
        fetchGroupPermissions(group);
      } else alert("Error: " + result.message);
    } catch (err) {
      alert('Action failed');
    }
  };

  const fetchOps = async () => {
    try {
      const response = await apiFetch('/api/ops');
      const result = await response.json();
      setOpsList(result.ops || []);
    } catch (err) {
      alert('Failed to fetch operators');
    }
  };

  const handleOpAction = async (action, user) => {
    try {
      const response = await apiFetch('/api/ops/' + action + '/' + user, { method: 'POST' });
      const result = await response.json();
      if (result.success) {
        alert(result.message);
        fetchOps();
      } else alert("Error: " + result.message);
    } catch (err) {
      alert('Action failed');
    }
  };

  useEffect(() => {
    if (!apiKey) {
      setShowAuthModal(true);
    } else {
      fetchStatus();
      fetchMetrics();
      const interval = setInterval(() => {
        fetchStatus();
        fetchMetrics();
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [apiKey]);

  if (isLoading && !showAuthModal) return (
    <div className="min-h-screen bg-[#0c0c0c] text-white flex items-center justify-center font-mono">
      <div className="text-xs animate-pulse text-gray-500 uppercase tracking-widest">Loading Systems...</div>
    </div>
  );

  if (error && !showAuthModal) return (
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
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-6">
          <div className="bg-[#161616] border border-[#333] w-full max-w-sm rounded-sm shadow-2xl overflow-hidden">
            <div className="p-4 bg-[#1a1a1a] border-b border-[#242424] flex items-center gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-white font-bold uppercase text-xs tracking-widest">Authentication Required</span>
            </div>
            <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-gray-600 uppercase text-[10px] font-bold">API Access Key</label>
                <input type="password" value={authInput} onChange={(e) => setAuthInput(e.target.value)} className="w-full bg-black border border-[#333] p-3 text-xs text-white focus:outline-none focus:border-blue-500 font-mono" placeholder="Enter your secure key..." required />
              </div>
              <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-sm text-xs font-bold hover:bg-blue-500 transition-all uppercase tracking-widest">Initialize Session</button>
            </form>
          </div>
        </div>
      )}
      <aside className="w-56 bg-[#161616] border-r border-[#242424] flex flex-col">
        <div className="p-5 border-b border-[#242424] flex items-center gap-3 bg-[#1a1a1a]">
          <div className="w-6 h-6 shadow-[0_0_10px_rgba(59,130,246,0.5)] rounded-xl overflow-hidden"><img src="/favicon.svg" className="w-full h-full object-cover" alt="logo" /></div>
          <span className="font-bold tracking-tight uppercase text-white text-sm">Minecraft Admin</span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          <button onClick={() => setActiveTab('dashboard')} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'dashboard' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
            <span className="mr-2 opacity-50">☊</span> SYSTEM STATUS
          </button>
          <button onClick={() => setActiveTab('console')} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'console' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
            <span className="mr-2 opacity-50">⌨</span> RCON CONSOLE
          </button>
          <button onClick={() => setActiveTab('config')} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'config' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
            <span className="mr-2 opacity-50">⚙</span> CONFIG EDITOR
          </button>
          <button onClick={() => setActiveTab('logs')} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'logs' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
            <span className="mr-2 opacity-50">📜</span> SYSTEM LOGS
          </button>
          <button onClick={() => { setActiveTab('audit'); fetchAuditLogs(); }} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'audit' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
            <span className="mr-2 opacity-50">🛡</span> AUDIT LOG
          </button>
          <div className="my-6 border-t border-[#242424] pt-4">
            <div className="px-3 text-[10px] text-gray-600 uppercase mb-2 tracking-widest font-bold">Management</div>
            <button onClick={() => { setActiveTab('worlds'); fetchWorlds(); }} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'worlds' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
              <span className="mr-2 opacity-50">🌍</span> WORLD MGMT
            </button>
            <button onClick={() => { setActiveTab('plugins'); fetchPlugins(); }} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'plugins' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
              <span className="mr-2 opacity-50">🔌</span> PLUGIN MGMT
            </button>
            <button onClick={() => { setActiveTab('players'); fetchOps(); }} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'players' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
              <span className="mr-2 opacity-50">👤</span> PLAYER MGMT
            </button>
            <button onClick={() => { setActiveTab('permissions'); fetchLpGroups(); }} className={"w-full text-left px-3 py-2 rounded-sm transition-all " + (activeTab === 'permissions' ? 'bg-[#242424] text-white shadow-inner' : 'hover:bg-[#1f1f1f] text-gray-500')}>
              <span className="mr-2 opacity-50">🔑</span> PERMISSIONS
            </button>
          </div>
        </nav>
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        {activeTab === 'dashboard' && <Dashboard data={data} metrics={metrics} fetchStatus={fetchStatus} fetchMetrics={fetchMetrics} restartAll={restartAllServices} restartService={restartService} />}
        {activeTab === 'console' && <Console consoleInput={consoleInput} setConsoleInput={setConsoleInput} consoleLogs={consoleLogs} sendRconCommand={sendRconCommand} />}
        {activeTab === 'config' && <Config selectedConfigSvc={selectedConfigSvc} setSelectedConfigSvc={setSelectedConfigSvc} configContent={configContent} setConfigContent={setConfigContent} configMode={configMode} setConfigMode={setConfigMode} structuredConfig={structuredConfig} setStructuredConfig={setStructuredConfig} pendingChanges={pendingChanges} setPendingChanges={setPendingChanges} isSavingConfig={isSavingConfig} saveConfig={saveConfig} saveStructuredConfig={saveStructuredConfig} loadConfig={loadConfig} loadStructuredConfig={loadStructuredConfig} CONFIG_CATEGORIES={CONFIG_CATEGORIES} />}
        {activeTab === 'logs' && <Logs selectedLogSvc={selectedLogSvc} setSelectedLogSvc={setSelectedLogSvc} logContent={logContent} isFetchingLogs={isFetchingLogs} fetchLogs={fetchLogs} />}
        {activeTab === 'audit' && <Audit auditLogs={auditLogs} />}
        {activeTab === 'worlds' && <Worlds worlds={worlds} backups={backups} fetchWorlds={fetchWorlds} handleWorldAction={handleWorldAction} restoreBackup={restoreBackup} exportWorld={exportWorld} uploadWorld={uploadWorld} />}
        {activeTab === 'plugins' && <Plugins plugins={plugins} fetchPlugins={fetchPlugins} handlePluginAction={handlePluginAction} exportPlugin={exportPlugin} uploadPlugin={uploadPlugin} />}
        {activeTab === 'players' && <Players lpUser={lpUser} setLpUser={setLpUser} playerAction={playerAction} opsList={opsList} handleOpAction={handleOpAction} fetchOps={fetchOps} />}
        {activeTab === 'permissions' && <Permissions lpUser={lpUser} setLpUser={setLpUser} lpPerm={lpPerm} setLpPerm={setLpPerm} lpGroup={lpGroup} setLpGroup={setLpGroup} lpAction={lpAction} lpGroups={lpGroups} selectedGroup={selectedGroup} setSelectedGroup={setSelectedGroup} groupPermissions={groupPermissions} fetchGroupPermissions={fetchGroupPermissions} handleGroupPermAction={handleGroupPermAction} newPerm={newPerm} setNewPerm={setNewPerm} fetchLpGroups={fetchLpGroups} />}
      </main>
    </div>
  );
}

export default App;