/* Small illustrated controls with a common 48-unit design grid. */
window.icon = (name) => {
  const paths = {
    games: '<path fill="#75e0ce" d="M15 10Q7 10 5 21L2.8 33C2 43 10 44 17 34H31C38 44 46 43 45.2 33L43 21Q41 10 33 10Z"/><path d="M10 22h11m-5.5-5.5v11"/><circle fill="#ff769a" cx="35" cy="19" r="2.6"/><circle fill="#ffdb5a" cx="29" cy="25" r="2.6"/>',
    sound: '<path fill="#ff99ab" d="M6 17h7L23 8Q26 6 26 11V37Q26 42 23 40L13 31H6Q4 31 4 29V19Q4 17 6 17Z"/><path d="M33 17q6 7 0 14M39 11q11 13 0 26"/>',
    mute: '<path fill="#ff99ab" d="M6 17h7L23 8Q26 6 26 11V37Q26 42 23 40L13 31H6Q4 31 4 29V19Q4 17 6 17Z"/><path d="m33 19 10 10m-10 0 10-10"/>',
    book: '<path fill="#ff86a8" d="M13 4H36Q40 4 40 9V39Q40 43 36 43H13A6 6 0 0 1 7 37V10A6 6 0 0 1 13 4Z"/><path fill="white" d="M40 34H13A4.5 4.5 0 0 0 13 43H37Q40 43 40 40Z"/><path d="M14 5V33" stroke-width="2.5"/><path fill="#ffea6a" stroke-width="2.4" d="M27 11 30 16 36 17 32 22 33 28 27 25 21 28 22 22 18 17 24 16Z"/>',
    close: '<path d="M13 13l22 22M13 35l22-22" stroke-width="6"/>',
    arrow: '<path d="M6 24H42L28 10M42 24 28 38" stroke-width="6"/>',
    up: '<path d="M24 40V8L10 22M24 8 38 22" stroke-width="6"/>',
    heart: '<path fill="#ff769a" d="M24 41C-12 17 11-2 24 13 37-2 60 17 24 41Z"/><path d="M12 18Q13 14 16 14" stroke="#fff" stroke-width="3"/>',
    star: '<path fill="#ffda4b" d="M22 6Q24 2 26 6L31 16 42 18Q46 19 43 22L35 30 37 40Q38 45 33 43L24 38 14 43Q10 45 11 40L13 30 5 22Q2 19 6 18L17 16Z"/><path d="M21 20 24 14" stroke="#fff" stroke-width="3"/>',
    change: '<path d="M5 17H42L32 7M43 31H6L16 41" stroke-width="5"/>'
  };
  return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
};
