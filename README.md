# Colmado

Tienda de práctica del curso «QA Automation Engineer» de Wayver: interfaz web, API REST y PostgreSQL, hecha para probarla. Se arranca sin leer su código; necesitas Docker y Git.

## Dónde va

El curso trabaja en una carpeta `pruebas-colmado/` con Colmado clonado dentro, y `colmado/` en el `.gitignore` de tu repositorio de pruebas:

```
mkdir pruebas-colmado && cd pruebas-colmado
git clone https://github.com/JP-Aceves/colmado
docker compose -f colmado/compose.yaml up -d --wait
```

## Uso

- Arrancar: `docker compose -f colmado/compose.yaml up -d --wait`. La web y la API quedan en http://localhost:47100 y la base en el puerto 47101. Parar y borrar todo: `docker compose -f colmado/compose.yaml down -v`.
- Volver a los datos de partida: `curl -X POST http://localhost:47100/api/v1/pruebas/reiniciar`.
- Cambiar de versión: `COLMADO_VERSION=1.4 docker compose -f colmado/compose.yaml up -d --wait` (1.3 es la de serie, con defectos sembrados; 1.4 es la corregida).
- Cuentas de prueba: `ana@colmado.test` (cliente y socia), `beto@colmado.test` (cliente) y `admin@colmado.test` (administrador). Las contraseñas de prueba están en `.env.example`; no son claves reales.
- Ajustes opcionales: `COLMADO_RETARDO_MS=300` retrasa la API, `COLMADO_INESTABLE=si` hace el carrito irregular, y `COLMADO_PUERTO_WEB` y `COLMADO_PUERTO_DB` cambian los puertos de la máquina si 47100 o 47101 están ocupados. El contrato está en http://localhost:47100/api/openapi.yaml.
- `servidor/colmado.js` es el servidor ya compilado en un solo fichero: Colmado se prueba desde fuera, sin leer su código. La interfaz se ve en el navegador y la API está descrita en `servidor/publico/openapi.yaml`.
- `heredada/`: una suite antigua de Selenium y otra de Cypress, para leerlas en la clase 05 del módulo 03. No se ejecutan.

## Licencia

MIT, en `LICENSE`. El compilado incluye Express, node-postgres y sus dependencias; sus licencias están en `LICENCIAS-DE-TERCEROS.txt`.
