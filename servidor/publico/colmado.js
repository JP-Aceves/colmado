const $ = (selector, raiz = document) => raiz.querySelector(selector);

async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  const opciones = { method: metodo, credentials: 'same-origin', headers: {} };
  if (cuerpo instanceof FormData) opciones.body = cuerpo;
  else if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }
  const respuesta = await fetch(`/api/v1${ruta}`, opciones);
  const texto = await respuesta.text();
  return { estado: respuesta.status, ok: respuesta.ok, datos: texto ? JSON.parse(texto) : null };
}

function elemento(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (clave === 'texto') nodo.textContent = valor;
    else nodo.setAttribute(clave, valor);
  }
  nodo.append(...hijos);
  return nodo;
}

const dinero = (centimos) => `${(centimos / 100).toFixed(2).replace('.', ',')} €`;
const avisar = (texto) => { $('#aviso').textContent = texto; };

function mostrarErrores(problema) {
  const lista = $('#errores');
  const mensajes = problema.errores?.map((e) => `${e.campo}: ${e.mensaje}`) ?? [problema.detail ?? problema.title];
  lista.replaceChildren(...mensajes.map((m) => elemento('li', { texto: m })));
}

function formulario(alEnviar) {
  const form = $('#formulario');
  form?.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    $('#errores').replaceChildren();
    await alEnviar(form);
  });
}

const valores = (form) => Object.fromEntries(new FormData(form).entries());

const paginas = {
  registro() {
    formulario(async (form) => {
      const { estado, datos } = await api('/cuentas', { metodo: 'POST', cuerpo: valores(form) });
      if (estado === 201) location.assign('/entrar?registrado=1');
      else mostrarErrores(datos);
    });
  },

  entrar() {
    formulario(async (form) => {
      const { estado, datos } = await api('/sesiones', { metodo: 'POST', cuerpo: valores(form) });
      if (estado !== 200) return mostrarErrores(datos);
      const destino = new URLSearchParams(location.search).get('siguiente');
      location.assign(destino?.startsWith('/') && !destino.startsWith('//') ? destino : '/');
    });
  },

  contacto() {
    formulario(async (form) => {
      const datos = new FormData(form);
      if (!confirm('¿Enviar el mensaje?')) return;
      const respuesta = await api('/contacto', { metodo: 'POST', cuerpo: datos });
      if (respuesta.estado !== 201) return mostrarErrores(respuesta.datos);
      form.reset();
      avisar('Mensaje enviado. Gracias por escribirnos.');
    });
  },

  admin() {
    formulario(async (form) => {
      const v = valores(form);
      const cuerpo = { nombre: v.nombre, categoria: v.categoria, precio_centimos: Number(v.precio_centimos), stock: Number(v.stock) };
      const { estado, datos } = await api('/productos', { metodo: 'POST', cuerpo });
      if (estado === 201) location.reload();
      else mostrarErrores(datos);
    });
    document.addEventListener('click', async (evento) => {
      const boton = evento.target.closest('[data-borrar]');
      if (!boton) return;
      const { ok } = await api(`/productos/${boton.dataset.borrar}`, { metodo: 'DELETE' });
      if (ok) location.reload();
      else avisar('No se ha podido borrar el producto.');
    });
  },

  carrito() {
    const zona = $('#carrito');
    const pintar = async () => {
      const { estado, datos } = await api('/carrito');
      if (estado === 401) return location.assign('/entrar?siguiente=/carrito');
      if (estado !== 200) {
        const reintentar = elemento('button', { type: 'button', texto: 'Reintentar' });
        reintentar.addEventListener('click', pintar);
        return zona.replaceChildren(elemento('p', { role: 'alert', texto: 'El carrito no está disponible ahora mismo.' }), reintentar);
      }
      if (datos.lineas.length === 0) {
        return zona.replaceChildren(elemento('p', { texto: 'Tu carrito está vacío.' }), elemento('a', { href: '/', texto: 'Ir al catálogo' }));
      }
      zona.replaceChildren(tablaDelCarrito(datos), confirmar());
    };

    const tablaDelCarrito = ({ lineas, subtotal_centimos }) => {
      const fila = (l) => {
        const cantidad = elemento('input', { type: 'number', min: '1', max: '20', value: l.cantidad, 'aria-label': `Cantidad de ${l.nombre}` });
        cantidad.addEventListener('change', async () => {
          const { ok, datos } = await api(`/carrito/lineas/${l.id}`, { metodo: 'PATCH', cuerpo: { cantidad: Number(cantidad.value) } });
          if (!ok) avisar(datos.detail ?? datos.title);
          await pintar();
        });
        const quitar = elemento('button', { type: 'button', class: 'secundario', 'aria-label': `Quitar ${l.nombre}`, texto: 'Quitar' });
        quitar.addEventListener('click', async () => {
          await api(`/carrito/lineas/${l.id}`, { metodo: 'DELETE' });
          await pintar();
        });
        return elemento('tr', {},
          elemento('th', { scope: 'row', texto: l.nombre }),
          elemento('td', { texto: dinero(l.precio_unitario_centimos) }),
          elemento('td', {}, cantidad),
          elemento('td', { texto: dinero(l.subtotal_centimos) }),
          elemento('td', {}, quitar));
      };
      const cabecera = ['Producto', 'Precio', 'Cantidad', 'Subtotal', 'Acciones'].map((t) => elemento('th', { scope: 'col', texto: t }));
      return elemento('table', {},
        elemento('caption', { texto: 'Líneas del carrito' }),
        elemento('thead', {}, elemento('tr', {}, ...cabecera)),
        elemento('tbody', {}, ...lineas.map(fila)),
        elemento('tfoot', {}, elemento('tr', {},
          elemento('th', { scope: 'row', colspan: '3', texto: 'Subtotal' }),
          elemento('td', { id: 'subtotal', texto: dinero(subtotal_centimos) }),
          elemento('td'))));
    };

    const confirmar = () => {
      const boton = elemento('button', { type: 'button', texto: 'Confirmar pedido' });
      boton.addEventListener('click', async () => {
        const { estado, datos } = await api('/pedidos', { metodo: 'POST' });
        if (estado === 201) location.assign(`/pedidos/${datos.id}`);
        else avisar(datos.detail ?? datos.title);
      });
      return boton;
    };

    pintar();
  },
};

document.addEventListener('click', async (evento) => {
  const anadir = evento.target.closest('[data-anadir]');
  if (anadir) {
    const cantidad = Number($('#cantidad')?.value ?? 1);
    const { estado, datos } = await api('/carrito/lineas', {
      metodo: 'POST',
      cuerpo: { producto_id: Number(anadir.dataset.anadir), cantidad },
    });
    if (estado === 401) return location.assign(`/entrar?${new URLSearchParams({ siguiente: location.pathname + location.search })}`);
    avisar(estado === 201 ? 'Producto añadido al carrito.' : (datos.detail ?? datos.title));
    return;
  }
  const accion = evento.target.closest('[data-accion]');
  if (accion) {
    const { ok, datos } = await api(`/pedidos/${accion.dataset.pedido}/${accion.dataset.accion}`, { metodo: 'POST' });
    if (ok) location.reload();
    else avisar(datos.detail ?? datos.title);
  }
});

$('#salir')?.addEventListener('click', async () => {
  await api('/sesiones', { metodo: 'DELETE' });
  location.assign('/');
});

paginas[document.body.dataset.pagina]?.();
