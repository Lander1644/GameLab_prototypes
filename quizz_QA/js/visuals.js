/* El presentador y la cuenta visual no alteran turnos, puntos ni tiempos. */
(function(Quiz){
 'use strict';
 const $=Quiz.Util.porId;
 const overlay = $('cuenta-capa');
 const palabra = $('cuenta-palabra');
 let goTimer = null;

 function ocultarCuenta() {
   clearTimeout(goTimer);
   goTimer = null;
   overlay.hidden = true;
   overlay.classList.remove('go');
 }

 function alCambiarPantalla(nombre) {
   ocultarCuenta();
   Quiz.Interactivos.cancelarArrastre();
   document.body.dataset.screen = nombre;
 }

 function actualizarCuenta(segundos) {
   const ronda = Quiz.Estado.ronda;
   if (!ronda || ronda.fase !== Quiz.FASES.LECTURA || segundos <= 0 || segundos > 2) return;
   const texto = segundos > 1 ? 'PREPARADOS…' : 'LISTOS…';
   if (palabra.textContent !== texto) palabra.textContent = texto;
   overlay.hidden = false;
 }

 function pulsen() {
   clearTimeout(goTimer);
   palabra.textContent = '¡PULSEN!';
   overlay.classList.add('go');
   overlay.hidden = false;
   goTimer = setTimeout(ocultarCuenta, 600);
 }

 const app = $('app');
 function ajustarEscena() {
   const altoDisponible = Math.max(1, document.documentElement.clientHeight - 2);
   const escala = Math.min(1, altoDisponible / app.offsetHeight);
   app.style.setProperty('--escala-juego', escala);
 }

 new ResizeObserver(() => requestAnimationFrame(ajustarEscena)).observe(app);
 window.addEventListener('resize', ajustarEscena);
 ajustarEscena();

 Quiz.Estudio={actualizarCuenta,pulsen,alCambiarPantalla};
})(window.Quiz);
