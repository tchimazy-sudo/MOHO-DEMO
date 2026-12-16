/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { MohoAnimateApp } from './app-animate';
import { MohoDrawApp } from './app-draw';
import { MohoRigApp } from './app-rig';

type StudioAppId = 'DRAW' | 'RIG' | 'ANIMATE';

function getInitialApp(): StudioAppId {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('app')?.toUpperCase();
    if (param === 'DRAW' || param === 'RIG' || param === 'ANIMATE') {
      return param;
    }
  }
  return 'ANIMATE';
}

export default function App() {
  const [activeApp, setActiveApp] = useState<StudioAppId>(getInitialApp);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden">
      <nav
        aria-label="Moho Studio Apps"
        className="h-9 shrink-0 bg-[#111316] border-b border-[#2A2E36] px-4 flex items-center justify-between"
      >
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'DRAW', label: '1. Moho Draw' },
              { id: 'RIG', label: '2. Moho Rig' },
              { id: 'ANIMATE', label: '3. Moho Animate' },
            ] as Array<{ id: StudioAppId; label: string }>
          ).map((item) => {
            const isActive = activeApp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveApp(item.id)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#252B36] text-white'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-[#1C1F24]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="hidden sm:inline text-[11px] text-[#6B7280]">
          Shared .moho project sync
        </span>
      </nav>

      <div className="flex-1 min-h-0 overflow-hidden">
        {activeApp === 'DRAW' && <MohoDrawApp />}
        {activeApp === 'RIG' && <MohoRigApp />}
        {activeApp === 'ANIMATE' && <MohoAnimateApp />}
      </div>
    </div>
  );
}
