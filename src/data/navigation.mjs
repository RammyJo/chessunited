export const navigation = [
  { href: '/', label: 'Home', routes: ['/'] },
  { href: '/events/', label: 'Events', routes: ['/events', '/manila', '/calendar', '/visit', '/register'] },
  { href: '/school/', label: 'Learn', routes: ['/school', '/coaching'] },
  { href: '/gallery/', label: 'Media', routes: ['/gallery', '/videos', '/cube-united'] },
  { href: '/shop/', label: 'Merchandise', routes: ['/shop', '/book'] },
  { href: '/about/', label: 'About', routes: ['/about', '/team', '/membership', '/partners', '/services', '/analytics'] },
];

export function navigationGroup(pathname) {
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return navigation.find(item => item.routes.some(root => root === '/' ? path === '/' : path === root || path.startsWith(`${root}/`)))?.href;
}
