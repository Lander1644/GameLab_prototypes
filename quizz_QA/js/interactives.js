/* Asignación mediante arrastre con Pointer Events o ficha + destino. */
(function(Q){'use strict';const $=Q.Util.porId;
let p=null,destinos=[],slots=[],order=[],selected=null,enabled=false,revealed=false,drag=null,ignoreClick=false;
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function piece(id){return p.piezas.find(x=>x.id===id);}
function canAct(){const r=Q.Estado.ronda;return enabled&&!revealed&&Q.Estado.partidaActiva&&r&&r.fase===Q.FASES.RESPUESTA;}
function cancelarArrastre(){if(drag&&drag.ghost)drag.ghost.remove();drag=null;document.querySelectorAll('.drop-hover').forEach(n=>n.classList.remove('drop-hover'));}
function gruposDe(pregunta) {
  return [...new Set(pregunta.destinos.map(destino => destino.col))].sort((a, b) => a - b);
}

function destinosDe(pregunta) {
  if (pregunta.tipo !== 'periodic') return pregunta.destinos;
  const grupos = gruposDe(pregunta);
  return Array.from({ length: 7 }, (_, i) => grupos.map(col => ({ fila: i + 1, col }))).flat();
}

function solucionDe(pregunta, celdas) {
  if (pregunta.tipo !== 'periodic') return pregunta.solucion;
  return celdas.map(celda => {
    const indice = pregunta.destinos.findIndex(destino => destino.fila === celda.fila && destino.col === celda.col);
    return indice === -1 ? null : pregunta.solucion[indice];
  });
}

function montar(question){cancelarArrastre();p=question;destinos=destinosDe(p);slots=destinos.map(()=>null);order=Q.Util.mezclar(p.piezas);selected=null;enabled=false;revealed=false;draw();}
function place(id,i){if(!canAct()||!piece(id)||i<0||i>=slots.length)return;const old=slots.indexOf(id),occupant=slots[i];if(old!==-1)slots[old]=occupant;slots[i]=id;selected=null;draw();}
function bindDrag(n,id){n.addEventListener('pointerdown',e=>{if(!canAct()||e.button!==0)return;drag={id,x:e.clientX,y:e.clientY,moved:false,ghost:null};});}
function slot(i){const n=el('button','drop-slot'+(slots[i]?' filled':''));n.type='button';n.dataset.slot=i;n.disabled=!enabled||revealed;const f=piece(slots[i]);n.textContent=f?f.texto:(destinos[i].texto||'');n.setAttribute('aria-label',(destinos[i].texto||('Período '+destinos[i].fila+', grupo '+destinos[i].col))+(f?': '+f.texto:''));n.addEventListener('click',()=>{if(ignoreClick||!canAct())return;if(selected)place(selected,i);else if(slots[i]){selected=slots[i];slots[i]=null;draw();}});if(f){n.dataset.piece=f.id;bindDrag(n,f.id);}return n;}
document.addEventListener('pointermove',e=>{if(!drag)return;if(!canAct()){cancelarArrastre();return;}if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6&&!drag.moved){drag.moved=true;drag.ghost=el('div','piece drag-ghost',piece(drag.id).texto);document.body.append(drag.ghost);}if(drag.moved){e.preventDefault();drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';document.querySelectorAll('.drop-hover').forEach(n=>n.classList.remove('drop-hover'));const t=document.elementFromPoint(e.clientX,e.clientY),s=t&&t.closest('#reto [data-slot]');if(s)s.classList.add('drop-hover');}},{passive:false});
document.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;if(d.moved){ignoreClick=true;const t=document.elementFromPoint(e.clientX,e.clientY),s=t&&t.closest('#reto [data-slot]');cancelarArrastre();if(s)place(d.id,Number(s.dataset.slot));setTimeout(()=>{ignoreClick=false;},0);}else cancelarArrastre();});document.addEventListener('pointercancel',cancelarArrastre);
function instrument(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 80 100');svg.setAttribute('role','img');svg.setAttribute('aria-label','Dibujo del instrumento');const paths={probeta:'M28 8H52V15H48V82H32V15H28ZM20 89H60V95H20ZM35 28H44M35 40H42M35 52H44M35 64H42',matraz:'M29 7H51V15H47V43L68 83Q73 94 60 94H20Q7 94 12 83L33 43V15H29ZM24 66H56',vaso:'M18 15H67L62 24V85Q62 92 55 92H25Q18 92 18 85ZM23 55H57M24 32H33M24 43H30M24 66H33M24 78H30'};const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[name]);svg.append(path);return svg;}
function table() {
  const grid = el('div', 'periodic');
  const grupos = gruposDe(p);
  grid.style.setProperty('--grupos', grupos.length);
  grid.append(el('span', 'periodic-label', 'Período'));
  grupos.forEach(grupo => grid.append(el('span', 'periodic-label', grupo)));
  destinos.forEach((destino, i) => {
    if (i % grupos.length === 0) grid.append(el('span', 'periodic-label', destino.fila));
    grid.append(slot(i));
  });
  return grid;
}

function draw(){const box=$('reto');box.replaceChildren();box.classList.toggle('task-locked',!enabled);box.append(el('p','reto-hint',p.instruccion));let layout;
const board = el('div', 'reto-board reto-' + p.tipo);
box.append(board);
if(p.tipo==='periodic'){board.append(table());}
else if(p.tipo==='order'){
  const steps = el('div', 'order-grid');
  p.destinos.forEach((destino, i) => {
    const row = el('div', 'order-row');
    const number = el('b', '', i + 1);
    const target = slot(i);
    number.setAttribute('aria-hidden', 'true');
    if (!slots[i]) target.textContent = 'Coloca una ficha';
    row.append(number, target);
    steps.append(row);
  });
  board.append(steps);
}
else if(p.tipo==='molecule'){layout=el('div','molecule-layout');p.destinos.forEach((d,i)=>layout.append(slot(i)));board.append(layout);}
else{layout=el('div','match-grid');p.destinos.forEach((d,i)=>{const col=el('div','match-target');if(d.dibujo)col.append(instrument(d.dibujo));col.append(slot(i));layout.append(col);});board.append(layout);}
const tray=el('div','piece-tray');tray.setAttribute('aria-label','Fichas disponibles');order.filter(x=>!slots.includes(x.id)).forEach(f=>{const n=el('button','piece',f.texto);n.type='button';n.dataset.piece=f.id;n.disabled=!enabled||revealed;n.setAttribute('aria-pressed',selected===f.id?'true':'false');n.addEventListener('click',()=>{if(ignoreClick||!canAct())return;selected=selected===f.id?null:f.id;draw();const focus=box.querySelector('[data-piece="'+f.id+'"]');if(focus)focus.focus({preventScroll:true});});bindDrag(n,f.id);tray.append(n);});board.append(tray);
const colocadas = slots.filter(Boolean).length;
const completas = colocadas === p.piezas.length;
const actions=el('div','task-actions'),status=el('span','task-status',revealed?'Solución':colocadas+' / '+p.piezas.length+' colocadas');status.setAttribute('aria-live','polite');const reset=el('button','boton boton-secundario','Reiniciar');reset.type='button';reset.disabled=!enabled||revealed;reset.addEventListener('click',()=>{if(!canAct())return;slots.fill(null);selected=null;draw();});const confirm=el('button','boton','CONFIRMAR');confirm.id='btn-confirmar-reto';confirm.type='button';confirm.disabled=!enabled||revealed||!completas;confirm.addEventListener('click',()=>{if(canAct()&&completas)Q.Respuestas.seleccionarRespuesta(slots.slice());});actions.append(status,reset,confirm);box.append(actions);if(revealed)box.append(el('p','answer-explanation',p.explicacion));}
function habilitar(value){if(!p)return;cancelarArrastre();enabled=value;selected=null;draw();}
function reiniciar(){if(p)montar(p);}
function validar(question, answer) {
  if (!Array.isArray(answer)) return false;
  const solucion = solucionDe(question, destinosDe(question));
  if (answer.length !== solucion.length) return false;
  if (question.tipo === 'molecule') {
    return answer[1] === 'o' && ['h1', 'h2'].includes(answer[0]) &&
      ['h1', 'h2'].includes(answer[2]) && answer[0] !== answer[2];
  }
  return solucion.every((id, i) => answer[i] === id);
}

function revelar() {
  if (!p) return;
  enabled = false;
  revealed = true;
  slots = solucionDe(p, destinos).slice();
  selected = null;
  draw();
}
Q.Interactivos={montar,habilitar,reiniciar,validar,revelar,cancelarArrastre};})(window.Quiz);
