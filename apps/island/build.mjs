import { buildGame } from '@chenbao/toolkit'

const sequence = (prefix, length, skip = []) =>
  Array.from({ length }, (_, n) => n)
    .filter((n) => !skip.includes(n))
    .map((n) => prefix + n + '.webp')

await buildGame({
  name: '环岛小富翁',
  description: '2 到 4 人轮流掷骰，购买地产，环游海岛。',
  themeColor: '#087fa6',
  backgroundColor: '#16b0c8',
  startUrl: './?play',
  styles: ['board', 'panel', 'events', 'figures', 'expansion'],
  images: ['sea.webp', 'island.webp', ...sequence('figure', 4)],
  // Keep the original sprite IDs for the map and event code.
  sprites: [...sequence('b', 16), ...sequence('i', 16, [4, 5]), ...sequence('e', 16, [14])],
})
