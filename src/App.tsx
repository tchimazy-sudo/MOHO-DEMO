/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { MohoAnimateApp } from './app-animate';
import { MohoDrawApp } from './app-draw';
import { MohoRigApp } from './app-rig';
import { MohoVoiceApp } from './app-voice';
import { parseMohoFile, serializeMohoFile } from './shared-core';

type StudioAppId = 'DRAW' | 'RIG' | 'ANIMATE' | 'VOICE';

const STUDIO_SHARED_KEY = 'moho_studio_shared_v1';

function getInitialApp(): StudioAppId {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('app')?.toUpperCase();
    if (param === 'DRAW' || param === 'RIG' || param === 'ANIMATE' || param === 'VOICE') {
      return param;
    }
  }
  return 'ANIMATE';
}

export default function App() {
  const [activeApp, setActiveApp] = useState<StudioAppId>(getInitialApp);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Bridge: Send converted WAV to ANIMATE app's Audio Track
  const handleSendToAnimate = (audioDataUrl: string, fileName: string) => {
    try {
      const raw = window.localStorage.getItem(STUDIO_SHARED_KEY);
      const character = raw ? parseMohoFile(raw) : null;
      if (character) {
        // Create audio track
        character.audioTrack = {
          filePath: fileName,
          startFrame: 0,
          durationFrames: 120,
          waveformData: Array.from({ length: 120 }, () => Number((Math.random() * 0.8 + 0.1).toFixed(2))),
          volume: 1,
          muted: false,
          audioDataUrl,
        };
        const payload = JSON.stringify({ format: 'moho-draw-v1', version: 2, character });
        window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
        window.localStorage.setItem('moho_animate_autosave_v1', payload);
      }
    } catch {
      // Ignore
    }
    setActiveApp('ANIMATE');
    showToast('Sent converted voice to ANIMATE Audio Track for Lip Sync!');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden">
      <nav
        aria-label="Moho Studio 4 Apps"
        className="h-10 shrink-0 bg-[#111316] border-b border-[#2A2E36] px-4 flex items-center justify-between"
      >
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'DRAW', label: '1. DRAW' },
              { id: 'RIG', label: '2. RIG' },
              { id: 'ANIMATE', label: '3. ANIMATE' },
              { id: 'VOICE', label: '4. VOICE (Shona)' },
            ] as Array<{ id: StudioAppId; label: string }>
          ).map((item) => {
            const isActive = activeApp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveApp(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#3B82F6] text-white shadow-sm'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-[#1C1F24]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="hidden md:inline text-[11px] text-[#6B7280]">
          Shared .moho project sync across all 4 apps
        </span>
      </nav>

      <div className="flex-1 min-h-0 overflow-hidden">
        {activeApp === 'DRAW' && <MohoDrawApp />}
        {activeApp === 'RIG' && <MohoRigApp />}
        {activeApp === 'ANIMATE' && <MohoAnimateApp />}
        {activeApp === 'VOICE' && <MohoVoiceApp onSendToAnimate={handleSendToAnimate} />}
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#9CA3AF] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
