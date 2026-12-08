# Mobile — índice preliminar de referencias de diseño

Fecha: 2026-12-08. Estado: inventario estructural local, **sin inspección visual ni aprobación de diseño**. Complementa [borrador de tickets](MOBILE_TICKETS_DRAFT.md). **Sustituido por la [consolidación M01](MOBILE_M01_CONSOLIDATION.md)**, que fija node IDs, decisiones por pantalla y [referencias exportadas](../design/mobile/2026-12-08/README.md).

Fuente: [tappy-design.pen](../../tappy-design.pen). SHA-256 leído: `174cafe01c1d374d63c3be7f6aa42cfb16456398a4e23941aa089a5f35f4fe11`. Los IDs siguientes existen como frames de primer nivel en esta copia; no se inventan permalinks Pen ni se presentan como capturas verificadas. M01 debe inspeccionar visualmente, exportar referencias y fijar node IDs de pantallas/estados antes de implementar.

La referencia de marca está en [especificación](../../TAPPY_BRAND_IDENTITY_SPEC.md); el [sistema web](../../design-system/README.md) sirve como antecedente semántico, no como componentes nativos listos. La landing Mostrador no prueba selección de una ruta visual móvil.

## mapa

Frame: **Tappy · Mapa de la app**, node ID `H8ej9`. Tickets relacionados: M01–M03, M15, M18–M20, M26.

## acceso

Frame: **Flujo 00 · Primer uso**, node ID `Fpyt2`. Tickets relacionados: M05–M08, M22.

## cobro

Frame: **Flujo 01 · Cobrar con CoDi**, node ID `w2PG1`. Tickets relacionados: M08–M11, M21, M24–M25.

## historial

Frame: **Flujo 02 · Historial y comprobantes**, node ID `XARqC`. Tickets relacionados: M12–M13, M23.

## resumen

Frame: **Flujo 03 · Resumen del negocio**, node ID `kVsGO`. Tickets relacionados: M14–M15.

## criticos

Frame: **Flujo 04 · Ayuda y estados críticos**, node ID `pEctg`. Tickets relacionados: M10–M11, M16.

## ayuda

Frame: **Flujo 04 · Ayuda y estados críticos**, node ID `pEctg`. Tickets relacionados: M16.

## perfil

Frame: **Flujo 05 · Notificaciones y perfil**, node ID `I1kEiK`. Tickets relacionados: M16, M27.

## sistema

Frame: **Tappy · Design System**, node ID `t6qZh6`. Tickets relacionados: M04, M17.

## Diferencias que M01 debe resolver

- Primer uso: alta pública y conexión bancaria de autoservicio se sustituyen por acceso preautorizado y receptor preparado.
- Cobro: retirar NFC; no habilitar celular/enlace solo porque existe una pantalla. No prometer cancelación bancaria, rechazo por timeout o reintento inmediato sin consulta.
- Resultado: mostrar Pago recibido únicamente por respuesta validada del backend; distinguir incidencia, covered y transferencias.
- Resumen: recibido no significa saldo/utilidad; separar transferencias de ventas cubiertas y señalar periodos/zonas.
- Perfil/avisos: lectura mínima y logout en núcleo; notificaciones y preferencias requieren alcance propio. No prometer avisos con la app cerrada.
- Estados ausentes: diseñar carga, vacío, errores, falta de red, sesión expirada, permisos retirados, texto grande y estado desconocido; no suponer que están cubiertos por el frame principal.

## Evidencia a producir en M01

Inventario pantalla/estado → node ID → ticket/AC/TC; capturas exportadas con manifest de hashes, fuentes/licencias de assets, tokens semánticos, temas, dispositivos y diferencias aprobadas. Al implementar: referencia + resultado inicial; para cambios posteriores, antes/después/diff contra baseline revisado. No usar los viewports web de landing como matriz nativa ni copiar componentes HTML a stories móviles.
