export async function getLocalStream({ audio = true, video = false, audioDeviceId, videoDeviceId } = {}) {
  const constraints = {
    audio: audio
      ? {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          ...(audioDeviceId ? { deviceId: { exact: audioDeviceId } } : {}),
        }
      : false,
    video: video
      ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
          ...(videoDeviceId ? { deviceId: { exact: videoDeviceId } } : {}),
        }
      : false,
  };

  return navigator.mediaDevices.getUserMedia(constraints);
}

export async function getDisplayStream() {
  // No Electron, o main define o handler de display media.
  // No browser, isso abre o seletor padrão.
  return navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: 30, max: 30 },
    },
    audio: false,
  });
}

export async function enumerateMediaDevicesSafe() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.map((d) => ({
      deviceId: d.deviceId,
      kind: d.kind,
      label: d.label || (d.kind === 'audioinput' ? 'Microfone' : d.kind === 'audiooutput' ? 'Saída de áudio' : 'Câmera'),
    }));
  } catch {
    return [];
  }
}

export function stopStream(stream) {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // ignore
    }
  }
}

export function replaceTrackInPeers(peersMap, kind, newTrack) {
  for (const peer of peersMap.values()) {
    const pc = peer.pc;
    if (!pc) continue;
    const sender = pc.getSenders().find((s) => s.track && s.track.kind === kind);
    if (sender) {
      sender.replaceTrack(newTrack || null).catch(() => {});
    } else if (newTrack) {
      try {
        pc.addTrack(newTrack, peer.localStreamForSend || new MediaStream([newTrack]));
      } catch {
        // ignore
      }
    }
  }
}
