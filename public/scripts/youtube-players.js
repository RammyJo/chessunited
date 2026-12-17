window.CUPage.register('youtube-players', life => {
  const frames = [...document.querySelectorAll('[data-youtube-player]')];
  if (!frames.length) return;
  const players = [];
  const notify = () => document.dispatchEvent(new Event('cu:external-video'));
  if (!window.CUYouTubeReady) window.CUYouTubeReady = new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previous?.(); resolve(window.YT); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = reject;
    document.head.append(script);
  });
  window.CUYouTubeReady.then(YT => {
    if (life.signal.aborted) return;
    for (const frame of frames) {
      if (!frame.isConnected) continue;
      players.push(new YT.Player(frame, { events: { onStateChange(event) {
        frame.dataset.youtubeState = event.data === 1 ? 'playing' : event.data === 3 ? 'buffering' : 'paused';
        notify();
      } } }));
    }
  }).catch(() => { /* The visible YouTube links remain available if embedding is blocked. */ });
  life.cleanup(() => { for (const player of players) player.destroy(); for (const frame of frames) delete frame.dataset.youtubeState; notify(); });
});
