/**
 * Inline script that applies the stored theme before paint, avoiding a flash.
 *
 * This has to live in a plain module, not next to the toggle. The toggle is a
 * "use client" file, and a server component that imports a value from one
 * gets a client reference, not the value. The root layout puts this string in
 * `<head>`, so the client then had to load the toggle's chunk before it could
 * hydrate `<head>`. When that chunk arrived late, `<head>` suspended, and the
 * React that ships with Next 15.5 resumes hydration in the wrong place after a
 * suspended `<head>`: it went on to look for `<body>`'s content inside
 * `<head>`, failed with error #418, threw away the server HTML and rendered
 * the page again from scratch.
 * Keep everything the root layout puts in `<head>` server-only.
 */
export const themeScript = `
(function(){try{
  var s = localStorage.getItem('ax-theme');
  var d = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', s === 'dark' || s === 'light' ? s : (d ? 'dark' : 'light'));
}catch(e){}})();
`;
