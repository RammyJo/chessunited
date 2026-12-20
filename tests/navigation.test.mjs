import test from 'node:test';
import assert from 'node:assert/strict';
import {navigation,navigationGroup} from '../src/data/navigation.mjs';

test('six public navigation groups cover preserved child routes without prefix collisions',()=>{
 assert.equal(navigation.length,6);
 assert.equal(new Set(navigation.map(item=>item.href)).size,6);
 for(const [group,paths] of [
  ['/', ['/']],
  ['/events/', ['/events/', '/events/tournament-3-0/', '/manila/', '/calendar/2027-01/', '/visit/#weekly', '/register/']],
  ['/school/', ['/school/', '/coaching/']],
  ['/gallery/', ['/gallery/','/gallery/december-2026/','/videos/', '/cube-united/']],
  ['/shop/', ['/shop/','/shop/order/?token=example','/book/']],
  ['/about/', ['/about/', '/team/', '/membership/', '/membership/card/', '/partners/', '/services/', '/analytics/']],
 ])for(const path of paths)assert.equal(navigationGroup(path),group,path);
 for(const path of ['/404.html','/schoolhouse/','/shopper/','/events-old/'])assert.equal(navigationGroup(path),undefined,path);
});
