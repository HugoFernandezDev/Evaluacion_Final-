import React from 'react';
import { TOTAL_PHENOLOGICAL_STAGES } from '../../constants/phenologicalStages';
import type { CropSpecies } from '../../utils/cropGrowth';

export interface GrowthPlantIllustrationProps {
  currentStage: number;
  stageName: string;
  species: CropSpecies;
}

/** Fruit shapes drawn on the mature plant; unknown species reuse the grape cluster. */
const CropFruits: React.FC<{ species: CropSpecies }> = ({ species }) => {
  if (species === 'AVOCADO') {
    return (
      <g className="fruit-cluster avocado-fruits">
        <ellipse cx="150" cy="130" rx="13" ry="19" fill="#1e3a2b" stroke="#059669" strokeWidth="1.5" />
        <ellipse cx="147" cy="125" rx="4" ry="7" fill="#34d399" opacity="0.4" />
        <ellipse cx="250" cy="120" rx="14" ry="21" fill="#1e3a2b" stroke="#059669" strokeWidth="1.5" />
        <ellipse cx="247" cy="114" rx="4" ry="8" fill="#34d399" opacity="0.4" />
        <ellipse cx="195" cy="165" rx="12" ry="18" fill="#1A110B" stroke="#059669" strokeWidth="1.5" />
        <ellipse cx="192" cy="160" rx="3" ry="6" fill="#34d399" opacity="0.4" />
      </g>
    );
  }
  if (species === 'BLUEBERRY') {
    return (
      <g className="fruit-cluster blueberry-fruits">
        <circle cx="145" cy="130" r="8" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
        <circle cx="158" cy="135" r="7.5" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
        <circle cx="150" cy="144" r="7" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
        <circle cx="245" cy="120" r="8" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
        <circle cx="256" cy="128" r="8" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
        <circle cx="248" cy="136" r="7.5" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
        <circle cx="205" cy="155" r="7.5" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
        <circle cx="195" cy="160" r="7" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
      </g>
    );
  }
  if (species === 'ASPARAGUS') {
    return (
      <g className="fruit-cluster asparagus-spears">
        <path d="M 175 220 Q 174 150 178 100 Q 183 95 186 100 Q 189 150 187 220 Z" fill="#10B981" stroke="#059669" strokeWidth="1.5" />
        <path d="M 175 110 L 180 95 L 186 110 Z" fill="#8b5cf6" opacity="0.8" />
        <path d="M 215 220 Q 218 140 222 85 Q 227 80 230 85 Q 233 140 227 220 Z" fill="#10B981" stroke="#059669" strokeWidth="1.5" />
        <path d="M 218 95 L 225 80 L 232 95 Z" fill="#8b5cf6" opacity="0.8" />
      </g>
    );
  }
  return (
    <g className="fruit-cluster grape-clusters">
      <circle cx="150" cy="125" r="7" fill="#881337" stroke="#f43f5e" strokeWidth="1" />
      <circle cx="160" cy="125" r="7" fill="#9f1239" stroke="#f43f5e" strokeWidth="1" />
      <circle cx="155" cy="136" r="7" fill="#be123c" stroke="#fb7185" strokeWidth="1" />
      <circle cx="165" cy="136" r="6.5" fill="#881337" stroke="#f43f5e" strokeWidth="1" />
      <circle cx="158" cy="146" r="6" fill="#be123c" stroke="#fb7185" strokeWidth="1" />
      <circle cx="240" cy="120" r="7" fill="#881337" stroke="#f43f5e" strokeWidth="1" />
      <circle cx="250" cy="120" r="7" fill="#9f1239" stroke="#f43f5e" strokeWidth="1" />
      <circle cx="245" cy="131" r="7" fill="#be123c" stroke="#fb7185" strokeWidth="1" />
      <circle cx="255" cy="131" r="6.5" fill="#881337" stroke="#f43f5e" strokeWidth="1" />
      <circle cx="248" cy="141" r="6" fill="#be123c" stroke="#fb7185" strokeWidth="1" />
    </g>
  );
};

export const GrowthPlantIllustration: React.FC<GrowthPlantIllustrationProps> = ({
  currentStage,
  stageName,
  species,
}) => (
  <div className="growth-svg-stage">
    <div className="stage-overlay-indicator">
      <span className="current-phase-pill">
        Fase {currentStage} de {TOTAL_PHENOLOGICAL_STAGES} · {stageName}
      </span>
    </div>

    <svg
      className="growth-svg"
      viewBox="0 0 400 380"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Ilustración de la etapa ${currentStage}: ${stageName}`}
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A110B" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#F8F6F3" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="soilStratum" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8C5A3C" />
          <stop offset="40%" stopColor="#2A1E17" />
          <stop offset="100%" stopColor="#1A110B" />
        </linearGradient>
        <radialGradient id="moistureGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#0284c7" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#1A110B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="stemGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="70%" stopColor="#059669" />
          <stop offset="100%" stopColor="#1E3A2B" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="400" height="230" fill="url(#skyGrad)" />
      <rect x="0" y="230" width="400" height="150" fill="url(#soilStratum)" />
      <line x1="0" y1="230" x2="400" y2="230" stroke="#C28D66" strokeWidth="3" />
      <path
        d="M 0 230 Q 50 228 100 230 T 200 230 T 300 229 T 400 230"
        fill="none"
        stroke="#8C5A3C"
        strokeWidth="1.5"
      />
      <circle cx="200" cy="275" r={35 + currentStage * 12} fill="url(#moistureGlow)" />
      <text x="14" y="222" fill="#8C5A3C" fontSize="10" fontWeight="700" letterSpacing="0.05em">
        SUPERFICIE DEL CAMELLÓN
      </text>
      <text x="14" y="246" fill="#C28D66" fontSize="10" opacity="0.8" fontWeight="600">
        ESTRATO RADICULAR SUBTERRÁNEO
      </text>

      {currentStage === 1 && (
        <g className="stage-element stage-1-seed">
          <ellipse cx="200" cy="265" rx="14" ry="10" fill="#2A1E17" stroke="#C28D66" strokeWidth="2" />
          <ellipse cx="198" cy="263" rx="5" ry="3" fill="#E8D5C4" opacity="0.6" />
          <path d="M 200 275 Q 198 295 194 310 Q 192 318 190 325" fill="none" stroke="#E8D5C4" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 197 292 Q 186 300 180 305" fill="none" stroke="#E8D5C4" strokeWidth="2" strokeLinecap="round" />
          <path d="M 200 255 Q 201 245 200 238" fill="none" stroke="#10B981" strokeWidth="2.5" strokeDasharray="2 2" />
        </g>
      )}

      {currentStage === 2 && (
        <g className="stage-element stage-2-sprout">
          <path d="M 200 230 Q 198 270 200 330" fill="none" stroke="#E8D5C4" strokeWidth="3" strokeLinecap="round" />
          <path d="M 199 260 Q 180 280 170 300" fill="none" stroke="#E8D5C4" strokeWidth="2" />
          <path d="M 200 270 Q 220 290 235 310" fill="none" stroke="#E8D5C4" strokeWidth="2" />
          <path d="M 200 230 Q 199 190 200 160" fill="none" stroke="url(#stemGrad)" strokeWidth="5" strokeLinecap="round" />
          <path d="M 200 160 C 180 150 165 165 175 180 C 188 178 196 168 200 160 Z" fill="url(#leafGrad)" stroke="#059669" strokeWidth="1" />
          <path d="M 200 160 C 220 150 235 165 225 180 C 212 178 204 168 200 160 Z" fill="url(#leafGrad)" stroke="#059669" strokeWidth="1" />
        </g>
      )}

      {currentStage === 3 && (
        <g className="stage-element stage-3-vegetative">
          <path d="M 200 230 Q 198 280 200 350" fill="none" stroke="#E8D5C4" strokeWidth="4" />
          <path d="M 199 250 Q 170 270 150 310" fill="none" stroke="#E8D5C4" strokeWidth="2.5" />
          <path d="M 200 260 Q 230 280 255 320" fill="none" stroke="#E8D5C4" strokeWidth="2.5" />
          <path d="M 175 285 Q 155 310 145 340" fill="none" stroke="#E8D5C4" strokeWidth="1.5" />
          <path d="M 225 295 Q 245 320 260 350" fill="none" stroke="#E8D5C4" strokeWidth="1.5" />
          <path d="M 200 230 Q 198 160 200 95" fill="none" stroke="url(#stemGrad)" strokeWidth="7" strokeLinecap="round" />
          <path d="M 199 170 Q 160 150 140 135" fill="none" stroke="url(#stemGrad)" strokeWidth="4" strokeLinecap="round" />
          <path d="M 200 150 Q 240 135 260 120" fill="none" stroke="url(#stemGrad)" strokeWidth="4" strokeLinecap="round" />
          <path d="M 199 125 Q 175 105 160 90" fill="none" stroke="url(#stemGrad)" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="140" cy="130" rx="20" ry="12" transform="rotate(-25 140 130)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="260" cy="115" rx="20" ry="12" transform="rotate(25 260 115)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="160" cy="85" rx="18" ry="11" transform="rotate(-35 160 85)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="200" cy="90" rx="18" ry="11" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="230" cy="95" rx="17" ry="10" transform="rotate(30 230 95)" fill="url(#leafGrad)" stroke="#059669" />
          <circle cx="165" cy="110" r="5.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          <circle cx="235" cy="95" r="5.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          <circle cx="195" cy="78" r="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
        </g>
      )}

      {currentStage === 4 && (
        <g className="stage-element stage-4-mature">
          <path d="M 200 230 Q 198 280 200 360" fill="none" stroke="#E8D5C4" strokeWidth="5" />
          <path d="M 199 245 Q 160 270 135 320" fill="none" stroke="#E8D5C4" strokeWidth="3" />
          <path d="M 200 255 Q 240 275 270 330" fill="none" stroke="#E8D5C4" strokeWidth="3" />
          <path d="M 155 285 Q 130 320 110 355" fill="none" stroke="#E8D5C4" strokeWidth="2" />
          <path d="M 245 290 Q 275 325 295 360" fill="none" stroke="#E8D5C4" strokeWidth="2" />
          <path d="M 200 230 Q 198 150 200 75" fill="none" stroke="url(#stemGrad)" strokeWidth="9" strokeLinecap="round" />
          <path d="M 199 175 Q 145 155 120 130" fill="none" stroke="url(#stemGrad)" strokeWidth="5" strokeLinecap="round" />
          <path d="M 200 155 Q 255 135 280 115" fill="none" stroke="url(#stemGrad)" strokeWidth="5" strokeLinecap="round" />
          <path d="M 199 120 Q 155 95 130 75" fill="none" stroke="url(#stemGrad)" strokeWidth="4" strokeLinecap="round" />
          <path d="M 200 110 Q 245 90 270 70" fill="none" stroke="url(#stemGrad)" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="120" cy="125" rx="26" ry="16" transform="rotate(-25 120 125)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="280" cy="110" rx="26" ry="16" transform="rotate(25 280 110)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="130" cy="70" rx="24" ry="15" transform="rotate(-30 130 70)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="270" cy="65" rx="24" ry="15" transform="rotate(30 270 65)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="200" cy="60" rx="28" ry="18" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="170" cy="85" rx="22" ry="14" transform="rotate(-15 170 85)" fill="url(#leafGrad)" stroke="#059669" />
          <ellipse cx="230" cy="85" rx="22" ry="14" transform="rotate(15 230 85)" fill="url(#leafGrad)" stroke="#059669" />
          <CropFruits species={species} />
        </g>
      )}

      <circle cx="90" cy="80" r="1.5" fill="#38bdf8" opacity="0.6" />
      <circle cx="310" cy="95" r="2" fill="#4ade80" opacity="0.7" />
      <circle cx="210" cy="40" r="1.8" fill="#fbbf24" opacity="0.6" />
      <circle cx="180" cy="310" r="1.5" fill="#38bdf8" opacity="0.4" />
    </svg>
  </div>
);
