import React, { useState, useEffect } from 'react';

const Card = ({ children, className = '', ...props }) => (
  <div className={`bg-white/70 dark:bg-gray-800/80 backdrop-blur-md border border-purple-100 dark:border-gray-700 rounded-3xl shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 ${className}`} {...props}>{children}</div>
);
const CardContent = ({ children, className = '', ...props }) => (
  <div className={`p-5 ${className}`} {...props}>{children}</div>
);
const Button = ({ children, className = '', disabled = false, ...props }) => (
  <button
    className={`px-5 py-2.5 rounded-xl font-semibold text-white bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:from-fuchsia-500 hover:to-purple-600 transition-all duration-300 shadow-md ${disabled ? 'opacity-60 cursor-not-allowed' : ''} ${className}`}
    disabled={disabled}
    {...props}
  >{children}</button>
);

function getViteEnv(key, fallback = '') {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env[key] !== 'undefined') {
      return import.meta.env[key];
    }
  } catch {}
  return fallback;
}

export default function TwitchClipFinder() {
  const today = new Date();
  const defaultDate = today.toISOString().split('T')[0];

  const [channel, setChannel] = useState('');
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedClip, setSelectedClip] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  const clientId = getViteEnv('VITE_TWITCH_CLIENT_ID', '');
  const tokenRaw = getViteEnv('VITE_TWITCH_TOKEN', '');
  const proxyBase = getViteEnv('VITE_TWITCH_PROXY_URL', '');
  const normalizedToken = tokenRaw ? (tokenRaw.startsWith('Bearer ') ? tokenRaw : `Bearer ${tokenRaw}`) : '';

  const fetchClips = async () => {
    setError('');
    setClips([]);
    setSelectedClip(null);

    const username = channel.trim().replace(/^@/, '');
    if (!username) {
      setError('⚠️ Bitte gib einen Twitch-Kanalnamen ein (ohne @).');
      return;
    }

    const useProxy = Boolean(proxyBase);
    if (!useProxy && (!clientId || !normalizedToken)) {
      setError('⚙️ Fehlende Twitch-Credentials. Bitte .env prüfen.');
      return;
    }

    setLoading(true);
    try {
      const handleResponse = async (resp, ctx) => {
        if (!resp.ok) throw new Error(`${ctx} HTTP ${resp.status}`);
        return resp.json();
      };

      const base = proxyBase ? proxyBase.replace(/\/+$/, '') : '';
      const usersUrl = useProxy ? `${base}/users?login=${username}` : `https://api.twitch.tv/helix/users?login=${username}`;
      const respUsers = await fetch(usersUrl, useProxy ? {} : { headers: { 'Client-ID': clientId, Authorization: normalizedToken } });
      const userData = await handleResponse(respUsers, 'users');
      if (!userData?.data?.length) throw new Error('Kanal nicht gefunden');
      const userId = userData.data[0].id;

      const clipsUrl = useProxy
        ? `${base}/clips?broadcaster_id=${userId}&started_at=${new Date(startDate).toISOString()}&ended_at=${new Date(endDate).toISOString()}&first=100`
        : `https://api.twitch.tv/helix/clips?broadcaster_id=${userId}&started_at=${new Date(startDate).toISOString()}&ended_at=${new Date(endDate).toISOString()}&first=100`;

      const respClips = await fetch(clipsUrl, useProxy ? {} : { headers: { 'Client-ID': clientId, Authorization: normalizedToken } });
      const clipData = await handleResponse(respClips, 'clips');
      const sortedClips = (clipData?.data || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setClips(sortedClips);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const twitchEmbedParent = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

  return (
    <div className="min-h-screen transition-colors duration-500 bg-gradient-to-br from-purple-50 via-pink-50 to-white dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-fuchsia-600 drop-shadow-sm">🎬 Twitch Clip Finder</h1>
          <Button onClick={toggleTheme} className="text-sm px-4 py-2 bg-gray-700 dark:bg-gray-300 text-white dark:text-gray-900">
            {theme === 'dark' ? '☀️ Hellmodus' : '🌙 Dunkelmodus'}
          </Button>
        </div>

        <p className="text-center text-gray-600 dark:text-gray-300 text-base">Finde Clips nach Zeitraum und spiele sie sofort ab.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input type="text" placeholder="Twitch Kanalname (ohne @)" className="p-3 border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none dark:bg-gray-700 dark:text-white" value={channel} onChange={e => setChannel(e.target.value)} />
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="p-3 border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none dark:bg-gray-700 dark:text-white" />
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="p-3 border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none dark:bg-gray-700 dark:text-white" />
        </div>

        {error && <div className="text-red-600 text-center font-semibold bg-red-50 dark:bg-red-900 dark:text-red-200 border border-red-200 dark:border-red-800 p-3 rounded-xl">{error}</div>}

        <div className="flex justify-center">
          <Button onClick={fetchClips} disabled={loading} className="w-full md:w-auto text-lg py-3">{loading ? '🔄 Clips werden geladen...' : '🎯 Clips suchen'}</Button>
        </div>

        {selectedClip && (
          <div className="mt-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden animate-fadeIn">
            <iframe
              src={`https://clips.twitch.tv/embed?clip=${encodeURIComponent(selectedClip.id)}&parent=${encodeURIComponent(twitchEmbedParent)}`}
              height="480" width="100%" allowFullScreen title={selectedClip.title} frameBorder="0" className="rounded-t-3xl" />
            <div className="p-5 flex flex-col items-center">
              <h2 className="font-bold text-xl mb-3 text-gray-800 dark:text-gray-100 text-center">{selectedClip.title}</h2>
              <Button onClick={() => setSelectedClip(null)} className="bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-white hover:bg-gray-400 dark:hover:bg-gray-600">Schließen</Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-10">
          {clips.length === 0 && !loading && !error && <p className="text-center text-gray-500 dark:text-gray-400 col-span-full">Keine Clips gefunden.</p>}
          {clips.map(clip => (
            <Card key={clip.id} className="cursor-pointer border border-transparent hover:border-purple-400 dark:hover:border-fuchsia-500 flex flex-col" onClick={() => setSelectedClip(clip)}>
              <CardContent className="flex flex-col h-full">
                <div className="relative w-full aspect-video mb-3 overflow-hidden rounded-xl shadow-sm">
                  <img src={clip.thumbnail_url} alt={clip.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                </div>
                <h3 className="font-bold text-gray-800 dark:text-gray-100 text-lg line-clamp-2 mb-1 flex-grow">{clip.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">📅 {new Date(clip.created_at).toLocaleDateString()} • 👁 {clip.view_count}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

