// No clues about the draw appear on the outside of a basket.
const Surprises = (() => {
  'use strict';
  const plain = [
    ['Bubblegum', '#ff8fbb', 'sparkle', 'smile', 'soft'],
    ['Sky', '#77cfff', 'wink', 'open', 'jiggly'],
    ['Buttercup', '#ffcd53', 'happy', 'tongue', 'stretchy'],
    ['Minty', '#64e7c7', 'dot', 'tiny', 'doughy'],
    ['Lilac', '#b9a1ff', 'sleepy', 'o', 'soft'],
    ['Peaches', '#ff9a79', 'sparkle', 'open', 'stretchy'],
    ['Snowdrop', '#fff7fa', 'dot', 'cat', 'jiggly', {ears:'bunny'}],
    ['Honey', '#ffbf82', 'wink', 'smile', 'doughy', {ears:'bear'}],
    ['Melon', '#b7eb71', 'sparkle', 'cat', 'soft', {ears:'cat'}],
    ['Rosie', '#ff709a', 'love', 'open', 'jiggly', {accessory:'bow'}],
  ];
  const rare = [
    ['Galaxy', '#864fe7', 'sparkle', 'open', 'jiggly', {print:'galaxy'}],
    ['Rainbow', '#ff93c1', 'sparkle', 'smile', 'stretchy', {print:'prism', ears:'bunny'}],
    ['Party Pop', '#ffdbf8', 'wink', 'tongue', 'jiggly', {print:'sprinkles', ears:'bear'}],
    ['Starlight', '#428af2', 'sparkle', 'cat', 'doughy', {print:'stars', accessory:'crown'}],
  ];
  const toys = [...plain, ...rare].map(([name,color,eyes,mouth,feel,options], id) => ({
    id, name, color, eyes, mouth, feel, ...options, alive:true, shape:'dumpling', rare:id>=plain.length
  }));

  const pick = pool => pool[Math.floor(Math.random() * pool.length)];
  // Favorites can reappear after a set is complete. Avoid consecutive copies
  // and long unlucky runs, but keep the order a surprise.
  function draw(counts, streak, last) {
    const special = streak >= 5 || Math.random() < .2;
    const pool = toys.filter(t => t.rare === special && t.id !== last);
    const unseen = pool.filter(t => !counts[t.id]);
    const mine = pick(unseen.length ? unseen : pool);
    const guest = pick(toys.filter(t => t.id !== mine.id));
    return {mine, guest};
  }
  return {toys,draw};
})();
if (typeof module !== 'undefined') module.exports = Surprises;
