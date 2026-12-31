import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, Music } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { birthdayConfig } from '@/config/birthday.config';

export function MusicPlayer() {
  const musicPlaying = useExperienceStore((state) => state.musicPlaying);
  const musicVolume = useExperienceStore((state) => state.musicVolume);
  const musicMuted = useExperienceStore((state) => state.musicMuted);
  const toggleMusic = useExperienceStore((state) => state.toggleMusic);
  const setMusicVolume = useExperienceStore((state) => state.setMusicVolume);
  const toggleMute = useExperienceStore((state) => state.toggleMute);
  const fireworksShowPlaying = useExperienceStore((state) => state.fireworksShowPlaying);

  const [isExpanded, setIsExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (musicPlaying) {
      audioManager.startBackgroundMusic(birthdayConfig.music.source);
    } else {
      audioManager.pauseBackgroundMusic();
    }
  }, [musicPlaying]);

  useEffect(() => {
    audioManager.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    audioManager.setMuted(musicMuted);
  }, [musicMuted]);

  // Collapse volume slider on outside click or Escape key
  useEffect(() => {
    if (!isExpanded) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExpanded]);

  const isEqActive = musicPlaying && !musicMuted;

  return (
    <div
      ref={containerRef}
      className={`fixed top-[calc(env(safe-area-inset-top)+14px)] right-4 z-40 flex items-center gap-2 transition-opacity duration-500 ${
        fireworksShowPlaying ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden={fireworksShowPlaying}
    >
      <div className={`glass-dock px-1.5 py-1.5 pr-2.5 rounded-full min-h-[44px] flex items-center gap-2.5 transition-all duration-300 ${isExpanded ? 'max-w-xs' : 'max-w-[240px]'}`}>
        {/* Play / Pause Toggle Button (Apple Now Playing crisp white circle) */}
        <button
          type="button"
          onClick={toggleMusic}
          className="w-8 h-8 rounded-full bg-white text-[#070817] hover:bg-white/90 flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer shrink-0"
          title={musicPlaying ? "Tạm dừng nhạc" : "Phát nhạc nền"}
          aria-label={musicPlaying ? "Tạm dừng nhạc" : "Phát nhạc nền"}
        >
          {musicPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
        </button>

        {/* Smooth CSS Audio Equalizer Visualizer Bars */}
        <div className="flex items-end gap-[2.5px] h-3.5 w-4 shrink-0" aria-hidden="true">
          <span className={`w-[3px] h-3.5 bg-white/90 rounded-full transition-opacity ${isEqActive ? 'animate-eq-1' : 'scale-y-[0.28] origin-bottom opacity-35'}`} />
          <span className={`w-[3px] h-3.5 bg-[#9F7AEA] rounded-full transition-opacity ${isEqActive ? 'animate-eq-2' : 'scale-y-[0.28] origin-bottom opacity-35'}`} />
          <span className={`w-[3px] h-3.5 bg-white/90 rounded-full transition-opacity ${isEqActive ? 'animate-eq-3' : 'scale-y-[0.28] origin-bottom opacity-35'}`} />
          <span className={`w-[3px] h-3.5 bg-[#F5C451] rounded-full transition-opacity ${isEqActive ? 'animate-eq-4' : 'scale-y-[0.28] origin-bottom opacity-35'}`} />
        </div>

        {/* Track Title Info (>= 11px Apple legibility floor) */}
        <div className="hidden sm:flex flex-col overflow-hidden max-w-[136px] leading-tight">
          <span className="text-[12px] font-medium text-white truncate">
            {birthdayConfig.music.trackName}
          </span>
          <span className="text-[11px] text-[var(--apple-label-2)] truncate">
            {musicPlaying ? (musicMuted ? "Đã tắt tiếng" : "Đang phát") : "Tạm dừng"}
          </span>
        </div>

        {/* Mute Button */}
        <button
          type="button"
          onClick={toggleMute}
          className="w-8 h-8 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          title={musicMuted ? "Bật âm thanh" : "Tắt âm thanh"}
          aria-label={musicMuted ? "Bật âm thanh" : "Tắt âm thanh"}
        >
          {musicMuted || musicVolume === 0 ? (
            <VolumeX className="w-4 h-4 text-rose-400" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        {/* Expand / Volume Slider Button */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className={`w-8 h-8 rounded-full hidden sm:flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            isExpanded ? 'bg-white/16 text-white' : 'text-white/65 hover:text-white hover:bg-white/10'
          }`}
          title="Điều chỉnh âm lượng"
          aria-label="Điều chỉnh âm lượng"
          aria-expanded={isExpanded}
        >
          <Music className="w-3.5 h-3.5" />
        </button>

        {isExpanded && (
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={musicMuted ? 0 : musicVolume}
            onChange={(e) => {
              if (musicMuted) toggleMute();
              setMusicVolume(parseFloat(e.target.value));
            }}
            className="w-16 h-1 bg-white/25 rounded-full appearance-none cursor-pointer accent-white mr-1"
            aria-label="Âm lượng nhạc"
          />
        )}
      </div>
    </div>
  );
}

