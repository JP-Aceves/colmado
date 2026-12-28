create table if not exists usuarios (
  id integer generated always as identity primary key,
  nombre_usuario text not null unique,
  correo text not null unique,
  contrasena_hash text not null,
  rol text not null default 'cliente' check (rol in ('cliente', 'admin')),
  es_socio boolean not null default false,
  creado_en timestamptz not null default now()
);

create table if not exists productos (
  id integer generated always as identity primary key,
  nombre text not null,
  descripcion text not null default '',
  precio_centimos integer not null check (precio_centimos > 0),
  stock integer not null check (stock >= 0),
  categoria text not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table if not exists sesiones (
  token text primary key,
  usuario_id integer not null references usuarios (id) on delete cascade,
  creada_en timestamptz not null default now(),
  caduca_en timestamptz not null
);

create table if not exists lineas_carrito (
  id integer generated always as identity primary key,
  usuario_id integer not null references usuarios (id) on delete cascade,
  producto_id integer not null references productos (id),
  cantidad integer not null check (cantidad >= 0),
  unique (usuario_id, producto_id)
);

create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  usuario_id integer not null references usuarios (id),
  estado text not null default 'creado'
    check (estado in ('creado', 'pagado', 'enviado', 'entregado', 'cancelado')),
  subtotal_centimos integer not null,
  envio_centimos integer not null,
  total_centimos integer not null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table if not exists lineas_pedido (
  id integer generated always as identity primary key,
  pedido_id uuid not null references pedidos (id) on delete cascade,
  producto_id integer not null references productos (id),
  nombre_producto text not null,
  precio_unitario_centimos integer not null,
  cantidad integer not null
);

create table if not exists mensajes_contacto (
  id integer generated always as identity primary key,
  nombre text not null,
  correo text not null,
  mensaje text not null,
  adjunto_nombre text,
  adjunto_tipo text,
  adjunto_bytes integer,
  creado_en timestamptz not null default now()
);
