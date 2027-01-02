// Small enamel icons for the controls and the cabinet price signs.
const paths = {
  card: `<g transform="rotate(-12 24 24)" stroke="#8c3359" stroke-width="2.6">
    <rect x="3" y="9" width="42" height="30" rx="6" fill="#ff78a4"/>
    <path fill="#ff437e" d="M5 31Q29 37 43 17V33Q43 37 39 37H9Q5 37 5 33" stroke="none"/>
    <path d="M7 15Q7 13 10 13H32" stroke="#ffcde4" fill="none"/>
    <rect x="9" y="19" width="10" height="8" rx="2" fill="#ffda64" stroke-width="1.7"/>
    <path d="M10 32h8m4 0h4" stroke="#fff1dc" stroke-width="2.4"/>
    <path d="M32 32C30 30 21 24 25 20Q28 17 32 21Q36 17 39 20C43 24 34 31 32 32" fill="#fff3db" stroke-width="1.7"/></g>`,
  coin: `<circle cx="24" cy="24" r="21.5" stroke="#a95425" stroke-width="2.8" fill="#ffad20"/>
    <circle cx="24" cy="22" r="19" fill="#ffe263"/>
    <circle cx="24" cy="23" r="15" fill="#ffbc27" stroke="#ed8b23" stroke-width="1.7"/>
    <path d="M24 11L28 19L37 20L30 26L32 35L24 31L16 35L18 26L11 20L20 19Z" stroke="#de7418" stroke-width="1.6" fill="#fff39d"/>
    <path d="M9 14Q13 7 23 6" stroke-width="3" stroke="#fffad3" fill="none"/>`,
  bag: `<path d="M15 18C15 -3 33 -3 33 18" fill="none" stroke="#853759" stroke-width="5"/>
    <path d="M15 17C15 -2 33 -2 33 17" fill="none" stroke="#ffb54f" stroke-width="1.5"/>
    <path d="M7 17Q7 13 11 13H37Q41 13 41 17L44 38Q45 44 39 44H9Q3 44 4 38Z" fill="#ffa94c" stroke="#883754" stroke-width="2.7"/>
    <path d="M9 17Q9 15 12 15H35Q37 15 37 18L38 36Q38 40 34 40H10Q6 40 7 35" fill="#ffdb68"/>
    <path d="M11 18H32" stroke="#fff3ac" stroke-width="2.5"/>
    <path d="M23 37C20 34 12 29 15 24Q18 20 23 24Q27 20 31 24C35 29 26 35 23 37" fill="#ff6292" stroke="#a03553" stroke-width="2"/>`,
  door: `<path d="M9 39V9Q9 5 13 5H32Q36 5 36 9V39Z" fill="#ffc6da" stroke="#793751" stroke-width="3"/>
    <path d="M10 39V9L25 6V43Z" stroke="#793751" stroke-width="3" fill="#ff699d"/>
    <circle cx="20" cy="26" r="2.5" fill="#fff4ba"/>
    <path d="M30 22H44M38 16L44 22L38 28" stroke="#793751" stroke-width="4" fill="none"/>`,
  sound: `<path d="M6 19H14L25 9V39L14 30H6Z" stroke="currentColor" stroke-width="4" fill="currentColor"/>
    <path d="M32 17Q38 24 32 31M38 10Q50 24 38 38" fill="none" stroke="currentColor" stroke-width="4"/>`,
  mute: `<path d="M5 19H13L24 9V39L13 30H5Z" stroke="currentColor" stroke-width="4" fill="currentColor"/>
    <path d="M33 19L43 29M33 29L43 19" stroke="currentColor" stroke-width="4"/>`,
  help: `<path d="M14 16C14 3 35 3 35 16C35 24 24 23 24 29" fill="none" stroke="currentColor" stroke-width="6.8"/><circle cx="24" cy="39" r="4.2" fill="currentColor"/>`,
  menu: `<path d="M9 11H39M9 24H39M9 37H39" stroke="currentColor" stroke-width="6"/>`,
  close: `<path d="M12 12L36 36M12 36L36 12" stroke="currentColor" stroke-width="7"/>`,
  plus: `<path d="M11 24H37M24 11V37" stroke="currentColor" stroke-width="7"/>`,
  left: `<path d="M21 6L3 24L21 42V32H43V16H21Z" stroke="currentColor" fill="currentColor" stroke-width="4"/>`,
  right: `<path d="M27 6L45 24L27 42V32H5V16H27Z" stroke="currentColor" fill="currentColor" stroke-width="4"/>`,
  play: `<path d="M10 9Q10 3 16 6L42 21Q47 24 42 27L16 42Q10 45 10 39Z" fill="currentColor"/>`,
};
export function icon(id) {
  return `<svg class="ic i-${id}" aria-hidden="true" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round">${paths[id]}</svg>`;
}
