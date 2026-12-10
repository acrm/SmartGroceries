const url = new URL(window.location.href)
const isolated = url.hostname !== 'acrm.github.io' && url.pathname === '/'
if (isolated) {
  void import('../src/main.tsx')
} else {
  document.querySelector('#root').textContent =
    'SmartGroceries Test must run at the root of a separate origin.'
}
