import React from 'react';

export default function MapSVG({ onPinClick, onPinHover, onPinLeave }) {
  return (
    <div className="map-area flex-1 relative bg-[#e8f0f7] dark:bg-[#1a2c3d] overflow-hidden" id="map-area">
      <svg id="map-svg" className="w-full h-full min-h-[360px] sm:min-h-[520px]" viewBox="0 0 440 520" preserveAspectRatio="xMidYMid slice">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M2 2L8 5L2 8" fill="none" stroke="#378ADD" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </marker>
        </defs>

        <rect width="100%" height="100%" fill="transparent" className="fill-[#dce8f2] dark:fill-[#1e344a]" />

        <path d="M30 80 L60 60 L90 55 L110 48 L140 44 L180 40 L220 38 L250 42 L270 36 L300 34 L330 38 L360 44 L390 50 L420 56 L438 66 L438 520 L0 520 Z" fill="#c8dbe8" className="dark:fill-[#2a455f]" opacity="0.5"/>

        <path d="
          M55,260 L60,240 L68,228 L80,220 L88,210 L90,196 L96,184 L100,176 L108,172 L114,166 L120,160 L128,155 L136,150
          L140,144 L148,140 L156,138 L160,132 L164,126 L168,120 L172,116 L180,112 L188,108 L196,106 L204,104 L210,100
          L220,98 L232,96 L244,98 L252,100 L260,104 L270,102 L278,98 L286,96 L294,94 L302,96 L308,100 L314,106 L320,110
          L326,108 L332,106 L338,102 L344,100 L350,98 L356,100 L360,106 L364,112 L370,116 L376,120 L382,124 L388,128
          L392,134 L396,140 L400,148 L404,156 L408,162 L412,168 L416,172 L420,178 L424,182 L428,188 L432,194 L436,200
          L438,210 L438,240 L432,248 L424,252 L416,256 L408,260 L400,264 L392,268 L384,270 L376,268 L368,266 L360,268
          L352,272 L344,276 L336,280 L328,278 L320,276 L312,278 L304,282 L296,286 L288,290 L280,292 L272,290 L264,286
          L256,282 L248,280 L240,282 L232,286 L224,288 L216,286 L208,282 L200,278 L192,276 L184,278 L176,282 L168,286
          L160,288 L152,286 L144,282 L136,280 L128,278 L120,276 L112,272 L104,268 L96,266 L88,268 L80,272 L72,270 L64,266 L58,262 Z
        " fill="#b8cfd8" className="dark:fill-[#385878]" opacity="0.7"/>

        <path d="M80,140 L86,134 L92,130 L98,128 L104,126 L110,124 L116,126 L120,130 L122,136 L120,142 L114,148 L108,152 L100,154 L92,152 L86,146 Z" fill="#b0c8d4" className="dark:fill-[#426485]" opacity="0.8"/>
        <path d="M320,130 L326,124 L334,120 L342,118 L350,120 L356,126 L358,132 L354,138 L346,142 L338,144 L330,142 L324,138 Z" fill="#b0c8d4" className="dark:fill-[#426485]" opacity="0.8"/>
        <path d="M200,80 L206,76 L212,74 L218,76 L222,82 L220,88 L214,92 L206,92 L200,88 Z" fill="#b0c8d4" className="dark:fill-[#426485]" opacity="0.8"/>

        <text x="100" y="148" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">UK</text>
        <text x="190" y="165" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">FR</text>
        <text x="240" y="155" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">DE</text>
        <text x="290" y="170" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">PL</text>
        <text x="310" y="210" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">HU</text>
        <text x="210" y="210" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">AT</text>
        <text x="220" y="130" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">NL</text>
        <text x="170" y="140" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">BE</text>
        <text x="195" y="240" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">IT</text>
        <text x="160" y="260" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">ES</text>
        <text x="350" y="145" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">CZ</text>
        <text x="260" y="230" fontSize="8" fill="#6a8fa0" className="dark:fill-[#8daebf]" textAnchor="middle" fontFamily="var(--font-sans)">HR</text>

        {/* Dynamic Map Elements based on hardcoded mock for now */}
        <path id="flow-bmw" className="flow-line" d="M248,162 Q278,155 308,198" fill="none" stroke="#378ADD" strokeWidth="1.5" markerEnd="url(#arr)" />

        <g className="pin" id="pin-bmw-from" onClick={() => onPinClick(1)} onMouseEnter={(e) => onPinHover(e, 1)} onMouseLeave={onPinLeave}>
          <circle cx="248" cy="162" r="14" fill="#E6F1FB" opacity="0.5" className="outer dark:fill-[#378ADD] dark:opacity-30" />
          <circle cx="248" cy="162" r="8" fill="#185FA5"/>
          <text x="248" y="165" textAnchor="middle" fontSize="9" fill="white" fontFamily="var(--font-sans)" fontWeight="500">99</text>
        </g>
        <text x="248" y="148" textAnchor="middle" fontSize="9" fill="#0C447C" className="dark:fill-[#60a5fa]" fontFamily="var(--font-sans)" fontWeight="500">München</text>

        <g className="pin" id="pin-bmw-to" onClick={() => onPinClick(1)} onMouseEnter={(e) => onPinHover(e, 1)} onMouseLeave={onPinLeave}>
          <circle cx="308" cy="198" r="10" fill="#378ADD" opacity="0.25" className="outer" />
          <circle cx="308" cy="198" r="5" fill="#378ADD" stroke="white" strokeWidth="1.5"/>
        </g>
        <text x="308" y="186" textAnchor="middle" fontSize="9" fill="#0C447C" className="dark:fill-[#60a5fa]" fontFamily="var(--font-sans)" fontWeight="500">Debrecen</text>

        <g className="pin" id="pin-basf" onClick={() => onPinClick(2)} onMouseEnter={(e) => onPinHover(e, 2)} onMouseLeave={onPinLeave}>
          <circle cx="264" cy="148" r="13" fill="#EEEDFE" opacity="0.5" className="outer dark:fill-[#7F77DD] dark:opacity-30" />
          <circle cx="264" cy="148" r="7" fill="#534AB7"/>
          <text x="264" y="151" textAnchor="middle" fontSize="9" fill="white" fontFamily="var(--font-sans)" fontWeight="500">84</text>
        </g>
        <text x="264" y="133" textAnchor="middle" fontSize="9" fill="#3C3489" className="dark:fill-[#a78bfa]" fontFamily="var(--font-sans)" fontWeight="500">Leipzig</text>

        <g className="pin" id="pin-siemens" onClick={() => onPinClick(3)} onMouseEnter={(e) => onPinHover(e, 3)} onMouseLeave={onPinLeave}>
          <circle cx="238" cy="170" r="12" fill="#EAF3DE" opacity="0.5" className="outer dark:fill-[#639922] dark:opacity-30" />
          <circle cx="238" cy="170" r="6" fill="#3B6D11"/>
          <text x="238" y="173" textAnchor="middle" fontSize="9" fill="white" fontFamily="var(--font-sans)" fontWeight="500">71</text>
        </g>
        <text x="220" y="182" textAnchor="middle" fontSize="9" fill="#27500A" className="dark:fill-[#a3e635]" fontFamily="var(--font-sans)" fontWeight="500">Erlangen</text>

        <g className="pin" id="pin-renault" onClick={() => onPinClick(4)} onMouseEnter={(e) => onPinHover(e, 4)} onMouseLeave={onPinLeave}>
          <circle cx="178" cy="188" r="11" fill="#FAEEDA" opacity="0.5" className="outer dark:fill-[#EF9F27] dark:opacity-30" />
          <circle cx="178" cy="188" r="6" fill="#BA7517"/>
          <text x="178" y="191" textAnchor="middle" fontSize="9" fill="white" fontFamily="var(--font-sans)" fontWeight="500">55</text>
        </g>
        <text x="178" y="174" textAnchor="middle" fontSize="9" fill="#633806" className="dark:fill-[#fbbf24]" fontFamily="var(--font-sans)" fontWeight="500">Lyon</text>

        <g className="pin" id="pin-ford" onClick={() => onPinClick(5)} onMouseEnter={(e) => onPinHover(e, 5)} onMouseLeave={onPinLeave}>
          <circle cx="154" cy="230" r="10" fill="#F1EFE8" opacity="0.5" className="outer dark:fill-[#9ca3af] dark:opacity-30" />
          <circle cx="154" cy="230" r="5" fill="#888780"/>
          <text x="154" y="233" textAnchor="middle" fontSize="9" fill="white" fontFamily="var(--font-sans)" fontWeight="500">28</text>
        </g>
        <text x="154" y="216" textAnchor="middle" fontSize="9" fill="#444441" className="dark:fill-[#9ca3af]" fontFamily="var(--font-sans)" fontWeight="500">Valencia</text>
      </svg>

      <div className="map-legend dark:bg-background-primary dark:border-border-tertiary">
        <div style={{fontSize: '10px', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: '2px'}}>Pin renkleri</div>
        <div className="legend-row"><div className="legend-dot" style={{background: '#185FA5'}}></div>Taşıma (nereden)</div>
        <div className="legend-row"><div className="legend-dot" style={{background: '#378ADD', border: '1.5px solid white', outline: '1px solid #378ADD'}}></div>Taşıma (nereye)</div>
        <div className="legend-row"><div className="legend-dot" style={{background: '#534AB7'}}></div>Yeni tesis</div>
        <div className="legend-row"><div className="legend-dot" style={{background: '#3B6D11'}}></div>Genişleme</div>
        <div className="legend-row"><div className="legend-dot" style={{background: '#BA7517'}}></div>İhale</div>
        <div className="legend-row"><div className="legend-dot" style={{background: '#888780'}}></div>Kapanış</div>
        <div className="legend-row" style={{marginTop: '3px'}}>
          <svg width="20" height="8"><line x1="0" y1="4" x2="20" y2="4" stroke="#378ADD" strokeWidth="1.5" strokeDasharray="3 2"/></svg>
          Taşıma akışı
        </div>
      </div>

      <div className="map-controls">
        <div className="map-btn" title="Yakınlaştır">+</div>
        <div className="map-btn" title="Uzaklaştır">−</div>
      </div>
    </div>
  );
}
