/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { MohoAnimateApp } from './app-animate';
import { MohoDrawApp } from './app-draw';
import { MohoRigApp } from './app-rig';
import { MohoStudioApp } from './app-studio';
import { MohoVoiceApp } from './app-voice';
import { createStarterDragonCharacter, parseMohoFile, serializeMohoFile } from './shared-core';

type StudioAppId = 'STUDIO' | 'DRAW' | 'RIG' | 'ANIMATE' | 'VOICE';

const STUDIO_SHARED_KEY = 'moho_studio_shared_v1';

function getInitialApp(): StudioAppId {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('app')?.toUpperCase();
    if (
      param === 'STUDIO' ||
      param === 'DRAW' ||
      param === 'RIG' ||
      param === 'ANIMATE' ||
      param === 'VOICE'
    ) {
      return param;
    }
  }
  return 'STUDIO';
}

export default function App() {
  const [activeApp, setActiveApp] = useState<StudioAppId>(getInitialApp);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Bridge: Send converted WAV to unified Studio timeline Audio Track
  const handleSendToAnimate = (audioDataUrl: string, fileName: string) => {
    try {
      const raw = window.localStorage.getItem(STUDIO_SHARED_KEY);
      const character = raw ? parseMohoFile(raw) : createStarterDragonCharacter();
      character.audioTrack = {
        filePath: fileName,
        startFrame: 0,
        durationFrames: Math.max(96, character.totalFrames ?? 96),
        waveformData: Array.from({ length: 120 }, () => Number((Math.random() * 0.8 + 0.1).toFixed(2))),
        volume: 1,
        muted: false,
        audioDataUrl,
      };
      const payload = serializeMohoFile(character);
      window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
      window.localStorage.setItem('moho_animate_autosave_v1', payload);
    } catch {
      // Ignore storage quota errors
    }
    setActiveApp('STUDIO');
    showToast('Sent converted voice to Studio Audio Track — tap Lip Sync!');
  };

  if (activeApp === 'STUDIO') {
    return (
      <>
        <MohoStudioApp onOpenVoiceApp={() => setActiveApp('VOICE')} />
        {toast && (
          <div
            role="status"
            className="fixed bottom-[174px] left-1/2 -translate-x-1/2 z-50 bg-[#1C1E22] border border-[#22D3EE]/50 text-[#F1F3F5] text-xs font-medium px-4 py-2 rounded-lg shadow-xl flex items-center gap-3 whitespace-nowrap"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[#22D3EE] hover:text-white font-bold"
            >
              OK
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#111214] text-[#F1F3F5] overflow-hidden">
      <nav
        aria-label="Moho Studio Navigation"
        className="h-10 shrink-0 bg-[#0D0F12] border-b border-[#2D3138] px-2.5 sm:px-4 flex items-center justify-between gap-2 overflow-x-auto"
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveApp('STUDIO')}
            className="px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide bg-[#22D3EE] text-[#0B1114] flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>STUDIO</span>
          </button>
          {(
            [
              { id: 'DRAW', label: 'DRAW' },
              { id: 'RIG', label: 'RIG' },
              { id: 'ANIMATE', label: 'ANIMATE' },
              { id: 'VOICE', label: 'VOICE' },
            ] as Array<{ id: StudioAppId; label: string }>
          ).map((item) => {
            const isActive = activeApp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveApp(item.id)}
                className={`px-3 py-1 rounded-md text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#2C4F59] text-[#22D3EE] border border-[#22D3EE]/40'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-[#1C1E22]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="hidden md:inline text-[11px] text-[#6B7280] whitespace-nowrap">
          Moho Mobile Studio · Shared .moho sync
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
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1C1E22] border border-[#22D3EE]/50 text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#22D3EE] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
