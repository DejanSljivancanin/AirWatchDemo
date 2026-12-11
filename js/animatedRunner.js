import { escapeHtml } from './apiClient.js';

export function renderAnimatedRunnerFigure({ level, runnerMode, hexColor, intensityLabel }) {
  const isIndoors = runnerMode === 'indoors';
  const modeSuffix = runnerMode === 'sprint' ? 'sprint' : runnerMode === 'jog' ? 'jog' : 'walk';

  const palette =
    level === 'green'
      ? {
          primary: '#16A34A',
          secondary: '#15803D',
          darkLimb: '#166534',
          shorts: '#0F172A',
          halo: '#DCFCE7',
          shoe: '#0F172A',
        }
      : level === 'yellow'
      ? {
          primary: '#CA8A04',
          secondary: '#A16207',
          darkLimb: '#854D0E',
          shorts: '#1E293B',
          halo: '#FEF9C3',
          shoe: '#1E293B',
        }
      : level === 'orange'
      ? {
          primary: '#EA580C',
          secondary: '#C2410C',
          darkLimb: '#9A3412',
          shorts: '#1E293B',
          halo: '#FFEDD5',
          shoe: '#1E293B',
        }
      : {
          primary: '#DC2626',
          secondary: '#B91C1C',
          darkLimb: '#991B1B',
          shorts: '#1E293B',
          halo: '#FEE2E2',
          shoe: '#1E293B',
        };

  const statusTag =
    level === 'green'
      ? 'Slobodno trčanje'
      : level === 'yellow'
      ? 'Umjeren tempo u prirodi'
      : level === 'orange'
      ? 'Samo lagani hod'
      : 'Ostani kod kuće';

  const indoorsFrame = isIndoors
    ? `<g>
        <path d="M42 86 L120 28 L198 86" fill="none" stroke="${palette.primary}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M58 82 V162 H182 V82" fill="none" stroke="${palette.primary}" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round" opacity="0.7" />
      </g>`
    : '';

  const trackLine = !isIndoors
    ? `<line x1="22" y1="166" x2="218" y2="166" stroke="${palette.primary}" stroke-width="2.5" stroke-dasharray="12 8" stroke-linecap="round" class="gait-track-${modeSuffix}" opacity="0.7" />`
    : '';

  const airflowLines =
    !isIndoors && (level === 'green' || level === 'yellow')
      ? `<g stroke="${palette.primary}" stroke-linecap="round" opacity="${level === 'green' ? 0.5 : 0.28}">
          <path d="M26 56 H58" stroke-width="2.5" />
          <path d="M18 76 H48" stroke-width="2" />
          <path d="M32 96 H56" stroke-width="2" />
        </g>`
      : '';

  const figureSvg = !isIndoors
    ? `<g class="gait-pelvis-${modeSuffix}">
        <g transform="translate(108, 60)">
          <g class="gait-arm-b-${modeSuffix}">
            <path d="M-4,0 C-4,-4 5,-4 5,0 L4,22 C4,25 -3,25 -3,22 Z" fill="${palette.darkLimb}" />
            <g transform="translate(0, 22) rotate(-82)">
              <path d="M-3.5,0 C-3.5,-3 3.5,-3 3.5,0 L2.5,20 C2.5,23 -2.5,23 -2.5,20 Z" fill="${palette.darkLimb}" />
              <circle cx="0" cy="22" r="3.4" fill="${palette.darkLimb}" />
            </g>
          </g>
        </g>

        <g transform="translate(108, 100)">
          <g class="gait-thigh-b-${modeSuffix}">
            <path d="M-7.5,0 C-7.5,-6 7.5,-6 7.5,0 L5.5,31 C5.5,35 -5.5,35 -5.5,31 Z" fill="${palette.secondary}" />
            <g transform="translate(0, 31)">
              <g class="gait-knee-b-${modeSuffix}">
                <path d="M-5,0 C-5,-4 5,-4 5,0 L3.5,29 C3.5,32 -3.5,32 -3.5,29 Z" fill="${palette.darkLimb}" />
                <path d="M-4,28 L13,29 C16,29 17,33 14,34 L-5,34 C-7,34 -7,29 -4,28 Z" fill="${palette.shoe}" />
                <path d="M-5,33.5 H15" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" />
              </g>
            </g>
          </g>
        </g>

        <path d="M99,56 C99,51 118,51 118,57 L115,99 C115,104 100,104 100,99 Z" fill="${palette.primary}" />
        <path d="M99,94 H116 L117,107 C117,111 98,111 99,107 Z" fill="${palette.shorts}" />
        <path d="M111,55 L109,94" stroke="#FFFFFF" stroke-opacity="0.32" stroke-width="2.5" stroke-linecap="round" />

        <rect x="106" y="45" width="7" height="10" rx="3" fill="${palette.primary}" />
        <circle cx="111" cy="36" r="10.5" fill="${palette.primary}" />
        <path d="M101,34 C101,25 113,22 120,28 C122,30 122,33 120,34 C116,31 107,31 101,34 Z" fill="${palette.shorts}" />
        <circle cx="117" cy="36" r="1.4" fill="#FFFFFF" opacity="0.85" />

        <g transform="translate(108, 100)">
          <g class="gait-thigh-a-${modeSuffix}">
            <path d="M-8,0 C-8,-6 8,-6 8,0 L7.5,14 H-7.5 Z" fill="${palette.shorts}" />
            <path d="M-7,11 H7 L5.5,31 C5.5,35 -5.5,35 -5.5,31 Z" fill="${palette.primary}" />
            <g transform="translate(0, 31)">
              <g class="gait-knee-a-${modeSuffix}">
                <path d="M-5.2,0 C-5.2,-4 5.2,-4 5.2,0 L3.5,29 C3.5,32 -3.5,32 -3.5,29 Z" fill="${palette.primary}" />
                <rect x="-3.8" y="23" width="7.6" height="5" rx="1" fill="#FFFFFF" opacity="0.9" />
                <path d="M-4,28 L14,29 C17,29 18,33 15,34 L-5,34 C-7,34 -7,29 -4,28 Z" fill="${palette.shoe}" />
                <path d="M-5,33.5 H16" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" />
              </g>
            </g>
          </g>
        </g>

        <g transform="translate(108, 60)">
          <g class="gait-arm-a-${modeSuffix}">
            <path d="M-4.5,0 C-4.5,-4.5 5,-4.5 5,0 L4,22 C4,25.5 -3.5,25.5 -3.5,22 Z" fill="${palette.primary}" />
            <g transform="translate(0, 22) rotate(-86)">
              <path d="M-3.6,0 C-3.6,-3 3.6,-3 3.6,0 L2.6,21 C2.6,24 -2.6,24 -2.6,21 Z" fill="${palette.primary}" />
              <circle cx="0" cy="23" r="3.6" fill="${palette.primary}" />
            </g>
          </g>
        </g>
      </g>`
    : `<g class="gait-indoors">
        <rect x="115" y="54" width="7" height="10" rx="3" fill="${palette.primary}" />
        <circle cx="118.5" cy="45" r="10.5" fill="${palette.primary}" />
        <path d="M108.5,43 C108.5,34 120,31 127,37 C129,39 129,42 127,43 C123,40 114,40 108.5,43 Z" fill="${palette.shorts}" />
        <path d="M108,64 C108,59 129,59 129,64 L126,105 C126,109 111,109 111,105 Z" fill="${palette.primary}" />
        <path d="M108,65 L101,94 C100,97 104,99 106,96 L112,72" fill="${palette.secondary}" />
        <path d="M129,65 L136,94 C137,97 133,99 131,96 L125,72" fill="${palette.primary}" />
        <path d="M110,101 H127 L128,116 H109 Z" fill="${palette.shorts}" />
        <rect x="110" y="114" width="8" height="44" rx="4" fill="${palette.secondary}" />
        <rect x="120" y="114" width="8" height="44" rx="4" fill="${palette.primary}" />
        <path d="M108,156 H120 C122,156 122,162 119,162 H108 Z" fill="${palette.shoe}" />
        <path d="M119,156 H131 C133,156 133,162 130,162 H119 Z" fill="${palette.shoe}" />
      </g>`;

  return `
    <div class="flex flex-col items-center justify-center w-full">
      <div class="relative w-full max-w-[280px] aspect-[4/3] flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-hidden">
        <svg viewBox="0 0 240 190" class="w-full h-full overflow-visible" role="img" aria-label="Animirana atletska ljudska figura — ${escapeHtml(statusTag)}">
          <circle cx="116" cy="96" r="66" fill="${palette.halo}" />
          <circle cx="116" cy="96" r="52" fill="none" stroke="${palette.primary}" stroke-width="1" stroke-opacity="0.22" />
          ${indoorsFrame}
          <ellipse cx="116" cy="166" rx="${isIndoors ? 26 : 38}" ry="4.5" fill="${palette.primary}" opacity="0.16" />
          ${trackLine}
          ${airflowLines}
          ${figureSvg}
        </svg>
      </div>
      <div class="mt-3 text-center">
        <p class="text-sm font-semibold text-slate-900" style="color: ${escapeHtml(hexColor)}">${escapeHtml(statusTag)}</p>
        <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(intensityLabel)}</p>
      </div>
    </div>
  `;
}
