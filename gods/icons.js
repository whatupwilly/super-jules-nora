(() => {
  const paths = {
    family:'M12 21C7 17 2 14 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 6-5 9-10 13Z',
    camera:'M4 6.5h3L9 4h6l2 2.5h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2ZM16.4 13a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 1 1 8.8 0ZM18.4 9.5h.1',
    add:'M12 4v16M4 12h16',
    meal:'M2 11h20c-2 11-18 11-20 0ZM8 21h8M7 7q-2-2 0-5m5 5q-2-2 0-5m5 5q-2-2 0-5',
    play:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m2-6 16 12M6 20 18 4M3 13Q13 16 11 2m2 20Q11 9 21 11',
    talk:'M12 3q10 0 10 8t-10 8H9l-6 3 1-6q-2-2-2-5 0-8 10-8Zm-5 8h.3m4.6 0h.3m4.6 0h.3',
    sleep:'M12 2a10 10 0 1 0 10 11A8 8 0 0 1 12 2ZM19 3v5m-2.5-2.5h5',
    back:'M21 12H3m7-7-7 7 7 7', next:'m9 5 7 7-7 7',
    player:'M6 21H3a9 7 0 0 1 18 0H6ZM7.8 7.5a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0',
    sound:'M3 10h3l5-5v14l-5-5H3z M15 9q3 3 0 6m3-10q7 7 0 14',
    mute:'M3 10h3l5-5v14l-5-5H3z M16 10l5 5m0-5-5 5',
    help:'M7 8c0-7 11-7 10 0-.6 3-5 3-5 7m0 4v1',
    close:'m5 5 14 14 M19 5 5 19', menu:'M4 6h16M4 12h16M4 18h16',
    owl:'M2 3q6 0 10 4Q16 3 22 3l-2 5q5 9-8 14Q-1 17 4 8z M4 9q5-2 8 3 3-5 8-3M6.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0m8 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M11 15l1 2 1-2',
    trident:'M12 23V2m-2 3 2-4 2 4M2 9l2-4 2 4m-2-3q0 10 8 10t8-10m-2 3 2-4 2 4M9 19h6',
    war:'m4 18 12-12 5-2-2 5L7 21M3 15l6 6m-6 0 3-3m4-5L4 8 3 3l5 2 5 5m2 3 5 5m-8-2 5 5m-2 0 6-6m-3 3 3 3',
    home:'M2 8 12 2l10 6H2zm3 3v7m5-7v7m4-7v7m5-7v7M2 21h20',
    dress:'M7 2h2l3 4 3-4h2l1 5-3 4 6 9q-9 4-18 0l6-9-3-4zM9 11h6m-7 2h8',
    hair:'M3 21q3-6 2-11C3-1 21-1 19 10q-1 5 2 11h-5l-1-5M9 16l-1 5H3M7 10q5-2 5-4 0 2 5 4 0 6-5 7-5-1-5-7',
    jewel:'M2 8l5-5h10l5 5-10 13zM2 8h20M12 3 8 8l4 13 4-13-4-5',
    color:'M12 2C9 6 4 12 4 15a8 7 0 0 0 16 0c0-3-5-9-8-13zm-4 13q0 3 3 3',
    quests:'M4 20V6a3 3 0 0 1 3-3h12q3 0 3 5h-4m0-4v14a3 3 0 0 1-3 3H5q-3 0-3-5h12q0 5 2 5M8 8h6m-6 4h4',
    fly:'M2 6q10-1 10 11Q12 5 22 6q-1 9-10 13Q3 15 2 6zM5 12l3 1m8 0 3-1M12 4v5',
    land:'M12 3v14m-6-6 6 6 6-6M3 21h18',
    map:'m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3V5zm7-3v17m6 3V5',
    compass:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0zM17 7l-3 7-7 3 3-7z',
    shield:'M4 5q5 0 8-3 3 3 8 3v5q0 8-8 12-8-4-8-12zM12 7v10M8 11h8',
    wisdom:'M1 12Q12-3 23 12 12 27 1 12Zm7 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    wave:'M1 19C7 18 5 4 15 4q6 0 7 5c-8-5-9 11 0 10M4 21q8-2 9-11',
    water:'M2 7q3-4 7-1t7 0q3-2 6 0M2 12q3-4 7-1t7 0q3-2 6 0M2 17q3-4 7-1t7 0q3-2 6 0',
    rotate:'M5 8a9 9 0 1 1-1 7M4 3v6h6',check:'m4 12 5 5L20 6',
    star:'m12 2 2.8 7 7.2 3-7.2 3-2.8 7-2.8-7L2 12l7.2-3Z'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  window.Gods = {icon};
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
})();
