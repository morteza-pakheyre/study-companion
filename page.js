// Runs in the page itself: only there is the player's quality control reachable.
let saved;
addEventListener('message', e => {
  if (e.source !== window || !e.data?.ycQuality) return;
  const p = document.getElementById('movie_player');
  if (!p?.setPlaybackQualityRange) return;
  if (e.data.ycQuality === 'raise') {
    saved = p.getPlaybackQuality();
    p.setPlaybackQualityRange('hd720', 'hd720');
  } else if (saved) {
    p.setPlaybackQualityRange(saved, saved);
    p.setPlaybackQualityRange('tiny', 'highres');
  }
});
