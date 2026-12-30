// A transparent shrink sleeve, with a curved band and a pull tab. The foil
// and lid are independent so a finger can peel one and then lift the other.
window.Sleeve = (id, mint = false) => {
  const [light, mid, dark] = mint ? ['#a0ffeb','#39d7d1','#1391a7'] : ['#ffafdb','#ff5a9d','#de2366'];
  const sparkles = [[102,166,1.1],[138,198,.5],[458,153,.8],[505,183,.55],[155,387,.74],[471,362,1.2],[77,334,.59],[380,103,.65]];
  return `<svg viewBox="0 0 600 510" aria-hidden="true">
    <defs>
      <linearGradient id="@film" x2=".84" y2=".38">
        <stop stop-color="#fefffc" stop-opacity=".92"/><stop offset=".13" stop-color="#ffe1ee" stop-opacity=".6"/>
        <stop offset=".23" stop-color="#fcffea" stop-opacity=".12"/><stop offset=".29" stop-color="white" stop-opacity=".34"/>
        <stop offset=".4" stop-color="#e1faff" stop-opacity=".24"/><stop offset=".6" stop-color="#fffdfa" stop-opacity=".08"/>
        <stop offset=".9" stop-color="#ffb8e4" stop-opacity=".31"/><stop offset="1" stop-color="#fbfaff" stop-opacity=".46"/>
      </linearGradient>
      <linearGradient id="@tape">
        <stop stop-color="${dark}"/><stop offset=".2" stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/>
        <stop offset=".96" stop-color="${dark}"/><stop offset="1" stop-color="${mid}"/>
      </linearGradient>
      <linearGradient id="@badge" x2=".1" y2="1">
        <stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <path id="@glint" d="M0-25Q3-3 21 0Q3 4 0 25Q-3 4-21 0Q-3-3 0-25Z" fill="#fffef0"/>
    </defs>
    <path d="M13 160Q15 91 178 56L248 15Q303-8 357 16L428 56Q578 88 588 158L580 386C572 531 25 533 20 386Z" fill="url(#@film)" stroke="white" stroke-width="5" stroke-opacity=".84"/>
    <path fill="#fff" opacity=".48" d="M34 141Q75 85 232 58L61 127 165 98Q80 135 61 167L39 264Z M390 64L522 110 468 79Z M550 159L566 317 575 165 568 127Z M61 375L93 418 65 404 105 444 33 394Z M550 379L493 446 557 407Z M386 474L506 439 459 461Z"/>
    <path fill="none" stroke="#fff" stroke-linecap="round" stroke-width="9" stroke-opacity=".85" d="M46 124Q64 108 99 94M124 85L128 84M30 154L33 200M74 210Q120 247 193 253M519 101L539 114M569 152L564 240M287 30L307 27M121 440L153 450"/>
    <path d="M18 182C58 326 550 319 586 182L582 270C530 416 50 417 17 270Z" fill="url(#@tape)" stroke="#fff7eb" stroke-width="5"/>
    <path d="M24 226C76 364 529 364 582 226" fill="none" stroke="#fffad0" stroke-width="5" stroke-linecap="round" stroke-dasharray="11 14"/>
    <path fill="white" opacity=".3" d="M70 236L87 246 110 336 91 327Z M417 284L456 275 442 359 403 367Z"/>
    <g transform="translate(300,330)">
      <circle cy="6" r="93" fill="#a1306544"/>
      <circle r="91" fill="#fff8eb"/>
      <circle r="83" fill="url(#@badge)"/>
      <circle r="73" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round" opacity=".83"/>
      <path stroke="${dark}" stroke-width="4" fill="#ffffec" d="M-59 15Q-59-12-22-34Q-15-54-5-47Q-2-54 6-48Q17-53 22-34Q59-14 59 15C59 59-59 59-59 15Z"/>
      <path fill="none" stroke="#efb589" stroke-width="4" stroke-linecap="round" d="M-21-34L-31-20M-5-46L-12-29M6-46L10-33M20-34L29-23"/>
      <path d="M-17-8C-14-30 18-28 18-9S-1 2-1 15M-1 30V31" fill="none" stroke="#793853" stroke-linecap="round" stroke-width="12"/>
    </g>
    ${sparkles.map(([x,y,s])=>`<use href="#@glint" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}
    <path d="M568 212L584 218 577 270 548 299Q575 262 568 212Z" fill="#fff" opacity=".72"/>
  </svg>`.replaceAll('@',id+'-');
};
