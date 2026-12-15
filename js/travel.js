// The road between the village and the city: fold this picture flat, then open the other one. A plain link underneath, so
// it still works if the picture could not be drawn.
const link = document.getElementById('travel'), fold = document.getElementById('fold'), standing = () => fold.textContent === 'Gấp tranh';
link.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); if (document.body.classList.contains('leaving')) return;
  document.body.classList.add('leaving'); if (fold.onclick && standing()) fold.click(); setTimeout(() => { location.href = link.href; }, 1500);
});
addEventListener('pageshow', (e) => { if (e.persisted) { document.body.classList.remove('leaving'); if (fold.onclick && !standing()) fold.click(); } });   // back again with the browser's button
