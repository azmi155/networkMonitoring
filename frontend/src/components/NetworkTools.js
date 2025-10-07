import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Terminal, 
  Send, 
  RefreshCw,
  Globe,
  Wifi,
  Activity,
  AlertTriangle,
  CheckCircle,
  Copy,
  Download
} from 'lucide-react';

function NetworkTools() {
  const [activeTab, setActiveTab] = useState('ping');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState({
    ping: null,
    traceroute: null
  });

  const [formData, setFormData] = useState({
    host: '',
    count: 4
  });

  const handlePing = async (e) => {
    e.preventDefault();
    if (!formData.host) {
      toast.error('Masukkan host/IP address');
      return;
    }

    setIsLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('host', formData.host);

      const response = await axios.post('/api/tools/ping', formDataToSend);
      setResults(prev => ({ ...prev, ping: response.data }));
      
      if (response.data.success) {
        toast.success('Ping berhasil dijalankan');
      } else {
        toast.error('Ping gagal');
      }
    } catch (error) {
      toast.error('Error menjalankan ping');
      setResults(prev => ({ ...prev, ping: { success: false, error: 'Network error' } }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleTraceroute = async (e) => {
    e.preventDefault();
    if (!formData.host) {
      toast.error('Masukkan host/IP address');
      return;
    }

    setIsLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('host', formData.host);

      const response = await axios.post('/api/tools/traceroute', formDataToSend);
      setResults(prev => ({ ...prev, traceroute: response.data }));
      
      if (response.data.success) {
        toast.success('Traceroute berhasil dijalankan');
      } else {
        toast.error('Traceroute gagal');
      }
    } catch (error) {
      toast.error('Error menjalankan traceroute');
      setResults(prev => ({ ...prev, traceroute: { success: false, error: 'Network error' } }));
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Hasil disalin ke clipboard');
    }).catch(() => {
      toast.error('Gagal menyalin ke clipboard');
    });
  };

  const downloadResult = (result, filename) => {
    const element = document.createElement('a');
    const file = new Blob([result], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const clearResults = () => {
    setResults({ ping: null, traceroute: null });
  };

  const formatPingOutput = (output) => {
    if (!output) return '';
    
    const lines = output.split('\n');
    return lines.map((line, index) => (
      <div key={index} className={`text-sm font-mono ${
        line.includes('time=') ? 'text-green-600' : 
        line.includes('Request timeout') || line.includes('100% packet loss') ? 'text-red-600' : 
        'text-gray-600'
      }`}>
        {line}
      </div>
    ));
  };

  const analyzePingResults = (output) => {
    if (!output) return null;

    const packetLoss = output.match(/(\d+)% packet loss/);
    const avgTime = output.match(/avg = ([\d.]+)/);
    const minTime = output.match(/min = ([\d.]+)/);
    const maxTime = output.match(/max = ([\d.]+)/);

    return {
      packetLoss: packetLoss ? parseInt(packetLoss[1]) : null,
      avgTime: avgTime ? parseFloat(avgTime[1]) : null,
      minTime: minTime ? parseFloat(minTime[1]) : null,
      maxTime: maxTime ? parseFloat(maxTime[1]) : null
    };
  };

  return (
    <div className="space-y-6" data-testid="network-tools">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Network Tools</h1>
          <p className="text-gray-600 mt-2">Diagnostik dan troubleshooting jaringan</p>
        </div>
        {(results.ping || results.traceroute) && (
          <button
            onClick={clearResults}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Clear Results</span>
          </button>
        )}
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Tool Input Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-blue-100 rounded-full">
              <Terminal className="h-6 w-6 text-blue-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Network Diagnostics</h2>
          </div>

          {/* Tab Navigation */}
          <div className="flex space-x-4 mb-6 border-b">
            <button
              onClick={() => setActiveTab('ping')}
              className={`pb-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'ping'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
              data-testid="ping-tab"
            >
              Ping Test
            </button>
            <button
              onClick={() => setActiveTab('traceroute')}
              className={`pb-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'traceroute'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
              data-testid="traceroute-tab"
            >
              Traceroute
            </button>
          </div>

          {/* Input Form */}
          <form onSubmit={activeTab === 'ping' ? handlePing : handleTraceroute} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Host/IP Address
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={formData.host}
                  onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                  placeholder="google.com atau 8.8.8.8"
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  data-testid="host-input"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                  data-testid="run-tool-button"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Run {activeTab === 'ping' ? 'Ping' : 'Traceroute'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Host Buttons */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-gray-500">Quick tests:</span>
              {['8.8.8.8', '1.1.1.1', 'google.com', '192.168.1.1'].map((host) => (
                <button
                  key={host}
                  type="button"
                  onClick={() => setFormData({ ...formData, host })}
                  className="px-3 py-1 text-xs bg-gray-100 text-gray-600 rounded-full hover:bg-gray-200 transition-colors"
                >
                  {host}
                </button>
              ))}
            </div>
          </form>

          {/* Tool Description */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start space-x-2">
              {activeTab === 'ping' ? (
                <Activity className="h-5 w-5 text-blue-600 mt-0.5" />
              ) : (
                <Globe className="h-5 w-5 text-blue-600 mt-0.5" />
              )}
              <div>
                <h4 className="font-medium text-blue-900">
                  {activeTab === 'ping' ? 'Ping Test' : 'Traceroute'}
                </h4>
                <p className="text-sm text-blue-700">
                  {activeTab === 'ping' 
                    ? 'Menguji konektivitas jaringan ke host target dan mengukur latency.'
                    : 'Melacak jalur paket data dari komputer Anda ke host target.'
                  }
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-full">
                <Terminal className="h-6 w-6 text-green-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">Results</h2>
            </div>
            
            {((activeTab === 'ping' && results.ping) || (activeTab === 'traceroute' && results.traceroute)) && (
              <div className="flex space-x-2">
                <button
                  onClick={() => copyToClipboard(
                    activeTab === 'ping' 
                      ? results.ping?.output || results.ping?.error || ''
                      : results.traceroute?.output || results.traceroute?.error || ''
                  )}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Copy to clipboard"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  onClick={() => downloadResult(
                    activeTab === 'ping' 
                      ? results.ping?.output || results.ping?.error || ''
                      : results.traceroute?.output || results.traceroute?.error || '',
                    `${activeTab}-${formData.host}-${new Date().toISOString()}.txt`
                  )}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Download result"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Results Display */}
          <div className="space-y-4">
            {activeTab === 'ping' && results.ping && (
              <div className="space-y-4">
                {/* Ping Analysis */}
                {results.ping.success && results.ping.output && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {(() => {
                      const analysis = analyzePingResults(results.ping.output);
                      return analysis ? (
                        <>
                          <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <div className="text-sm text-gray-500">Packet Loss</div>
                            <div className={`text-lg font-bold ${
                              analysis.packetLoss === 0 ? 'text-green-600' : 
                              analysis.packetLoss < 10 ? 'text-yellow-600' : 'text-red-600'
                            }`}>
                              {analysis.packetLoss !== null ? `${analysis.packetLoss}%` : 'N/A'}
                            </div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <div className="text-sm text-gray-500">Avg Time</div>
                            <div className="text-lg font-bold text-blue-600">
                              {analysis.avgTime !== null ? `${analysis.avgTime}ms` : 'N/A'}
                            </div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <div className="text-sm text-gray-500">Min Time</div>
                            <div className="text-lg font-bold text-green-600">
                              {analysis.minTime !== null ? `${analysis.minTime}ms` : 'N/A'}
                            </div>
                          </div>
                          <div className="bg-gray-50 p-3 rounded-lg text-center">
                            <div className="text-sm text-gray-500">Max Time</div>
                            <div className="text-lg font-bold text-red-600">
                              {analysis.maxTime !== null ? `${analysis.maxTime}ms` : 'N/A'}
                            </div>
                          </div>
                        </>
                      ) : null;
                    })()}
                  </div>
                )}

                {/* Status Indicator */}
                <div className="flex items-center space-x-2">
                  {results.ping.success ? (
                    <>
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="text-green-600 font-medium">Ping successful</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      <span className="text-red-600 font-medium">Ping failed</span>
                    </>
                  )}
                </div>

                {/* Output */}
                <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-y-auto">
                  <div className="text-green-400 font-mono text-sm whitespace-pre-wrap">
                    {results.ping.success 
                      ? formatPingOutput(results.ping.output)
                      : <div className="text-red-400">{results.ping.error}</div>
                    }
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'traceroute' && results.traceroute && (
              <div className="space-y-4">
                {/* Status Indicator */}
                <div className="flex items-center space-x-2">
                  {results.traceroute.success ? (
                    <>
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="text-green-600 font-medium">Traceroute completed</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      <span className="text-red-600 font-medium">Traceroute failed</span>
                    </>
                  )}
                </div>

                {/* Output */}
                <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-y-auto">
                  <div className="text-green-400 font-mono text-sm whitespace-pre-wrap">
                    {results.traceroute.success 
                      ? results.traceroute.output
                      : <div className="text-red-400">{results.traceroute.error}</div>
                    }
                  </div>
                </div>
              </div>
            )}

            {/* No Results */}
            {!results.ping && !results.traceroute && (
              <div className="text-center py-8">
                <Terminal className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Masukkan host dan jalankan tool untuk melihat hasil</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Network Status Overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Common Network Diagnostic Commands</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Activity className="h-5 w-5 text-blue-600" />
              <h4 className="font-medium text-blue-900">Ping</h4>
            </div>
            <p className="text-sm text-blue-700">Test network connectivity and measure round-trip time</p>
            <code className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded mt-2 inline-block">
              ping google.com
            </code>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Globe className="h-5 w-5 text-green-600" />
              <h4 className="font-medium text-green-900">Traceroute</h4>
            </div>
            <p className="text-sm text-green-700">Trace network path to destination host</p>
            <code className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded mt-2 inline-block">
              traceroute google.com
            </code>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Wifi className="h-5 w-5 text-purple-600" />
              <h4 className="font-medium text-purple-900">DNS Test</h4>
            </div>
            <p className="text-sm text-purple-700">Test DNS resolution and lookup times</p>
            <code className="text-xs text-purple-600 bg-purple-100 px-2 py-1 rounded mt-2 inline-block">
              nslookup google.com
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NetworkTools;