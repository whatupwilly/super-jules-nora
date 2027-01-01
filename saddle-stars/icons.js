// Rounded line icons and illustrated gear for Coach Maya's tack box.
window.drawIcon = (() => {
  const symbols = {
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    home:'<path d="m2 11 10-8 10 8M5 10v11h5v-7h4v7h5V10"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 5q7 7 0 14"/>',
    muted:'<path d="M3 9h4l5-5v16l-5-5H3zM17 10l5 5m-5 0 5-5"/>',
    check:'<path d="m4 13 5 5L21 6"/>',
    play:'<path fill="currentColor" d="M6 4v16l14-8Z"/>',
    star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1Z" fill="#ffcf50" stroke="#a65716" stroke-width="1.5"/>',
    heart:'<path fill="currentColor" d="M12 21C-8 8 7-2 12 7c5-9 20 1 0 14Z"/>',
    book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 5v15M6 8h2m8 0h2M6 12h2m8 0h2"/>',
    hint:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4"/>',
    player:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-10 16-10 16 0Z"/>',
    horse:'<path fill="currentColor" stroke-width="1" d="M17 5c-2-1-4-1-6 0L8 2l-.4 5-5 8q-1 2 2 3l5-2 3-3q0 4-5 8h13q-3-2-2-7 .5-5-2-7 3 1 5 4 0-5-5-6Z"/><circle cx="10.4" cy="9.2" r="1.25" fill="#fff" stroke="none"/>',
    magic:'<path d="m4 21-2-2L14 7l3 3ZM12 10l2 2M18 2v4m-2-2h4m0 10v4m-2-2h4M6 4v4M4 6h4"/>',
    ribbon:'<path d="m8 13-3 9 5-2 2-4 2 4 5 2-3-9" fill="#ef7b97"/><circle cx="12" cy="9" r="7" fill="#ffbe43"/><circle cx="12" cy="9" r="3" fill="#fff6cf"/>',
    tree:'<path d="m12 2-7 9h3l-5 7h18l-5-7h3ZM12 18v4"/>',
    help:'<circle cx="12" cy="12" r="10"/><path d="M9 9c0-5 8-4 6 0-1 2-3 2-3 4m0 4v.1"/>'
  };
  const drawings = {
    halter:'<path d="M15 40 30 8Q43 1 53 18L35 48Z" fill="#ffe7ac"/><path d="M14 39 30 8Q43 1 53 18L35 48ZM23 21l20 10m-8 17 4-31" stroke="#08968b" stroke-width="6"/><circle cx="34" cy="48" r="6" stroke="#b67322"/>',
    lead:'<path d="M21 14C-1 48 21 61 39 54S53 19 35 22 9 51 33 49 45 22 31 32q-7 8 1 11" stroke="#119e95" stroke-width="6"/><path d="M17 17 26 4l6 4-9 13Z" fill="#ffc461"/>',
    brush:'<path d="M6 29h52l-3 19H9Z" fill="#f4bb65"/><path d="M15 35v11m8-8v9m8-11v11m8-9v9m8-12v12"/><rect x="4" y="18" width="56" height="17" rx="7" fill="#ed719a"/><rect x="19" y="11" width="26" height="16" rx="5" fill="#843f78"/>',
    comb:'<path d="M8 12h47v35H8z" fill="#57d5c0"/><path stroke="#fff8e7" stroke-width="4" d="M14 26v24m7-24v24m7-24v24m7-24v24m7-24v24m7-24v24"/>',
    water:'<path d="M10 22q20-39 44 0"/><path d="M8 21h48l-6 34H14Z" fill="#29b6ac"/><ellipse cx="32" cy="22" rx="24" ry="6" fill="#9de9ff"/><path d="M32 31c-22 23 22 23 0 0Z" fill="#e1ffff" stroke="none"/>',
    hooves:'<path d="M10 19q20 0 26 16L28 51" stroke="#876343" stroke-width="8"/><path d="m14 15 22 15-7 13L6 27Z" fill="#f07d70"/><path d="M27 50q24 10 28-14l-12 9Z" fill="#c2d1d6"/>',
    pad:'<path d="M7 10q25 7 49 0l4 33q-7 15-25 4-10 10-30 2Z" fill="#17b8af"/><path d="M12 19h37l3 20q-3 5-20 1-7 6-20 3ZM23 20l22 20m-33-9 15 12m8-22L14 41m35-13L36 40" stroke="#a7ffef" stroke-width="2"/>',
    saddle:'<path d="M6 20q10-7 20 1 13 9 30-7l3 10-22 13Q37 57 20 53 7 52 15 31Z" fill="#ae5b34"/><path d="M6 20q11-9 18-5 15 10 28-5l5 4q-13 19-32 10-7-6-19-4Z" fill="#6d3729"/><path d="m22 28 5 19" stroke="#592b24"/><circle cx="21" cy="26" r="3" fill="#ffcd5a"/>',
    girth:'<path d="M14 7 8 39q-1 9 12 13l20 6 5-17-18-5 5-25Z" fill="#925236"/><path d="m14 8 18 4-2 10-18-4Zm29 34 12 3-4 15-11-3Z" fill="#f7c755"/><path d="m23 11-2 9m30 31-9-2"/>',
    stirrups:'<path d="M24 5h16l-1 16H25Z" fill="#985737"/><path d="M8 53q8-52 24-31 16-21 24 31Z" stroke-width="5" stroke="#7a6d7b"/><rect x="7" y="49" width="50" height="9" rx="4" fill="#e5d1a6"/>',
    bridle:'<path d="M10 46 22 9q14-9 29 7L39 55M20 17l28 10m-35 7 27 9M25 12l5 39m18-25Q60 58 32 51" stroke="#813e2a" stroke-width="4"/><circle cx="12" cy="48" r="6" stroke="#ca8135"/><circle cx="35" cy="52" r="6" stroke="#ca8135"/><path d="m18 49 11 2"/>',
    reins:'<path d="M9 16Q6 57 44 48 68 40 47 18 30 4 21 27L11 45" stroke="#8b4828" stroke-width="5"/><circle cx="10" cy="12" r="6" stroke="#c48626"/><circle cx="10" cy="48" r="6" stroke="#c48626"/>',
    hay:'<path d="M6 22 21 9l37 5v27L43 55 6 50Z" fill="#ffcc53"/><path d="M6 22l37 6 15-14M43 28v26M17 51V24L31 11m2 42V26l13-14" stroke="#ad7137"/><path d="m4 29 9 2m14 7 11 1m-19 5 9 1" stroke="#fff3b0"/>',
    clean:'<path d="M9 33q5-12 20-4 20-5 26 7l-1 17q-27 6-46-1Z" fill="#ffcb45"/><g fill="#9bebe9"><circle cx="15" cy="28" r="9"/><circle cx="29" cy="17" r="11"/><circle cx="48" cy="21" r="6"/></g><path d="m18 43 2 1m10 3h1m11-8 2 1"/>',
    rake:'<path d="M50 8 25 36" stroke="#ba7c48" stroke-width="7"/><path d="m16 21 25 21m-21-17L6 39m22-7L14 46m22-7L22 53" stroke-width="5" stroke="#437a78"/>'
  };
  return name => {
    const art=drawings[name];
    const size=art?64:24;
    return '<svg aria-hidden="true" class="ico'+(art?' drawing':'')+'" viewBox="0 0 '+size+' '+size+'" fill="none" stroke="'+(art?'#643843':'currentColor')+'" stroke-width="'+(art?3:2.4)+'" stroke-linecap="round" stroke-linejoin="round">'+(art||symbols[name]||symbols.star)+'</svg>';
  };
})();
