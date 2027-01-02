// Compact illustrated game controls. All geometry stays local to this SVG.
const shapes={
  coin:'<circle cx="24" cy="24" r="20" fill="#ffb330"/><circle cx="24" cy="23" r="15.6" stroke="#ffeb85" stroke-width="4"/><path fill="#fff1a0" stroke="#d58535" d="m24 10 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>',
  star:'<path fill="#ffc448" d="M21 6q3-6 6 0l5 10 11 2q5 1 1 6l-8 8 2 10q1 6-5 3l-9-5-10 5q-6 2-5-4l2-10-8-8q-3-5 3-6l11-1Z"/><path stroke="#fffada" stroke-width="4" d="m10 22 8-1 5-9"/>',
  paw:'<g fill="#c57558"><ellipse cx="8" cy="20" rx="5" ry="7"/><ellipse cx="18" cy="11" rx="5" ry="7"/><ellipse cx="31" cy="11" rx="5" ry="7"/><ellipse cx="41" cy="20" rx="5" ry="7"/><path d="M11 32Q24 10 37 32Q44 46 30 43Q24 40 18 43Q4 46 11 32Z"/></g>',
  bag:'<rect x="17" y="3" width="14" height="14" rx="5" fill="#e49452"/><rect x="3" y="25" width="42" height="18" rx="6" fill="#f7bb70"/><rect x="8" y="9" width="32" height="36" rx="10" fill="#f58d81"/><path d="M8 24Q7 8 18 9H30Q41 9 40 24Q24 30 8 24Z" fill="#ffb1a0"/><rect x="13" y="30" width="22" height="11" rx="4" fill="#ffce77"/><path fill="#fff3a7" d="M24 26Q11 18 19 15Q22 14 24 17Q27 13 31 16Q36 20 24 26Z"/>',
  book:'<path d="M9 5h29q4 0 4 4v34H10q-5 0-5-5V10Q5 5 9 5Z" fill="#69cdb4"/><path d="M10 43Q1 40 10 35h32v8Z" fill="#fff1c8"/><path d="M12 5v29M28 35v11l5-3 5 3V35Z" fill="#ff928c"/><path fill="#ffed86" d="m26 9 3 7 8 1-6 6 1 7-7-3-7 3 2-8-6-5 8-1z"/>',
  map:'<path fill="#fff0ba" d="M3 9 16 4l15 5 14-4v34l-14 5-15-5-13 4Z"/><path fill="#a3dfbe" d="M16 4v35l15 5V9Z"/><path d="M7 31Q10 13 23 24T39 18" stroke-dasharray="3 4"/><path stroke="#e34e58" stroke-width="4" d="m35 12 7 6m0-6-7 6"/>',
  gift:'<path fill="#ff988b" d="M7 16h34v28H7Z"/><path d="M24 16Q1 10 12 4Q21 1 24 16Q29 0 37 4Q47 12 24 16Z" fill="#ffdf80"/><path fill="#ffb4a0" d="M4 15h40v10H4Z"/><path fill="#ffdf80" d="M20 15h8v29h-8Z"/>',
  moon:'<path fill="#ffdf88" d="M32 5A20 20 0 1 0 44 30A18 18 0 0 1 32 5Z"/>',
  leaf:'<path fill="#9add94" d="M8 38Q-1 9 43 5Q42 46 8 38Z"/><path d="M4 45 31 19M18 31v-9m5 5h8"/>',
  sun:'<g stroke="#9d552c" stroke-width="4"><circle cx="24" cy="24" r="13" fill="#ffcd4b"/><path d="M24 2v4m0 36v4M2 24h4m36 0h4M8 8l3 3m26 26 3 3M8 40l3-3m26-26 3-3"/></g>',
  key:'<path fill="#ffd768" fill-rule="evenodd" d="M22 23Q16 5 33 4A12 12 0 1 1 29 28L12 45H4V34l5-1 1-5h6Zm6-8a5 5 0 1 0 10 0 5 5 0 1 0-10 0"/>',
  lock:'<rect x="12" y="4" width="24" height="28" rx="12" stroke-width="6"/><rect x="6" y="18" width="36" height="26" rx="7" fill="#ffca64"/><circle cx="24" cy="29" r="4" fill="#734237"/><path d="M24 32v5" stroke-width="4"/>',
  back:'<path d="M22 9 7 24l15 15M8 24h32" stroke-width="6"/>',
  close:'<path d="m12 12 24 24m0-24L12 36" stroke-width="7"/>',
  play:'<path d="M11 9Q11 3 17 6l24 15q4 3 0 6L17 42q-6 3-6-3Z" stroke="currentColor" fill="currentColor"/>',
  cloud:'<path fill="#cff1fd" d="M11 39Q-3 35 6 23Q2 9 19 10Q33-1 39 18Q53 32 39 39Z"/><path stroke="#368c7c" stroke-width="4" d="m15 25 6 6 11-11"/>',
  fox:'<path fill="#ef8a46" d="M7 22 4 3Q15 4 20 12h9Q35 5 44 3l-3 20q12 12-17 22Q-3 37 7 22Z"/><path fill="#fff4dc" d="M5 29Q18 29 24 36Q30 29 44 29Q42 40 24 45Q7 39 5 29Z"/><path stroke-width="4" d="M16 24v2m16-2v2m-10 9h4"/>'
}
export const icon=k=>'<svg aria-hidden="true" class="ico" viewBox="0 0 48 48" stroke="#693c30" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round">'+shapes[k]+'</svg>'
