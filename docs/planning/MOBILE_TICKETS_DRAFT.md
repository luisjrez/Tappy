# Mobile Tappy — primer borrador local de historias y subtareas

Fecha: 8 de diciembre de 2026. Estado: **v1 — aprobado por el usuario para publicar las 7 historias y 27 subtareas. Publicado: 7 historias y 27 subtareas; ver [mapa y relaciones verificadas](GITHUB_BACKLOG.md#mobile-tappy--mapa-publicado).** Todos los UC/AC/TC/VC de mobile están NOT_RUN. Esta tarea solo prepara documentación; no implementa la app ni autoriza pagos, despliegues o distribución pública.

## Alcance y decisiones propuestas

React Native con Expo es la elección explícita del usuario. Propuesta: un cliente TypeScript para iOS y Android, operadores preautorizados y QR como primera entrega. Mantener la organización de landing: historias MW, subtareas M, dependencias, referencia visual, Storybook, UC/AC/TC, evidencia y revisión. Los identificadores son locales, no números GitHub.

**21 subtareas de base, núcleo, calidad y validación real; 6 adicionales para decidir por separado.** MW1–MW5 permiten entregar un candidato controlado contra backend real con proveedor simulado. MW6 acredita el recorrido bancario real y depende de accesos/evidencia externa: no se declara integración real al terminar MW1–MW5. MW7 no bloquea la aceptación del núcleo; si se aprueba una capacidad adicional, todas sus pruebas y dependencias pasan a ser obligatorias para entregarla.

Dentro: acceso, sesión segura, comercio/receptor, captura/revisión MXN, QR, recuperación, reintentos, detalle/incidencias, historial, recibido diario/semanal/mensual, Inicio, ayuda/perfil mínimo, accesibilidad, catálogo y builds controlados.

Fuera: alta pública, edición bancaria, empleados/permisos avanzados, back office móvil, checkout propio, NFC/Tap to Pay, tarjetas, custodia, devoluciones automáticas, tablet, tiendas públicas y OTA productivo. No se incorporan SwiftUI, push ni tres canales obligatorios por aparecer en documentos antiguos o en Pen.

**Contradicción registrada:** PRODUCT_BASE y el antecedente de clientes paralelos conservan una versión SwiftUI. Este borrador se limita al frente Expo solicitado; no cancela ni implementa el frente SwiftUI. Las propuestas antiguas de Supabase no aplican: consumir FastAPI/PostgreSQL existentes.

## Fuentes y estado comprobado

- [Producto](../../PRODUCT_BASE.md), [vocabulario](../../CONTEXT.md), [dominio](../agents/domain.md), [tracker](../agents/issue-tracker.md), [protocolo de calidad](TICKET_QUALITY_PROTOCOL.md).
- [Borrador landing](LANDING_TICKETS_DRAFT.md) y issues con cuerpo/comentarios consultados: [L01 #93](https://github.com/luisjrez/Tappy/issues/93), [L13 #96](https://github.com/luisjrez/Tappy/issues/96), [L14 #103](https://github.com/luisjrez/Tappy/issues/103). Se replica su organización, adaptando evidencia y pruebas a superficies nativas.
- [Contrato mobile](../../apps/backend/contracts/api/README.md), [OpenAPI](../../apps/backend/contracts/api/openapi.json), [evidencia B40](../evidence/B40-mobile-contract.md) y [#48](https://github.com/luisjrez/Tappy/issues/48), cerrado e integrado según comentarios. El contrato verificado cubre QR con proveedor falso, no pey real.
- [#112](https://github.com/luisjrez/Tappy/issues/112), abierto: prueba bancaria real QR y arrastres específicos de celular/enlace. [#113](https://github.com/luisjrez/Tappy/issues/113), abierto: entrega real de recuperación al buzón. [#119](https://github.com/luisjrez/Tappy/issues/119), abierto: decidir retiro de enlace y habilitación; cerrarlo como decisión no implementa el cambio.
- [B43 #122](https://github.com/luisjrez/Tappy/issues/122), cerrado: incidencias administrativas son solo para admin; el operador usa incidencias incluidas en detalle de venta. No dar permisos administrativos a mobile para resolver esta UI.
- [Índice preliminar de diseño](MOBILE_DESIGN_REFERENCES.md): IDs leídos del archivo local; no se realizó inspección visual ni se aprobaron capturas en esta tarea. M01 completa esa labor antes de construir.

Consulta del tracker: 2026-12-08. El mapa histórico GITHUB_BACKLOG conserva textos de publicación antiguos; no usar sus frases «todos abiertos» como estado vivo. Antes de implementar cada ticket, leer cuerpo, comentarios, padre y bloqueos vigentes. No hay ADRs locales que resuelvan estas decisiones.

## Propuesta técnica y contrato compartido

Expo + React Native + TypeScript estricto; ubicación propuesta `apps/mobile-expo/`, conservando la landing independiente. Navegación y gestión de datos se fijan en M02/M05 con versiones compatibles y comandos reproducibles. No se fija una versión de SDK ni una biblioteca nueva sin validar documentación oficial al implementar. No asumir que Expo Go demuestra un build instalable ni que se necesita contratar EAS; mecanismo y costes de distribución se acuerdan en M01.

Consumir HTTP/OpenAPI existente. Transporte, sesión y errores comunes se incorporan con las primeras funciones; no crear un SDK genérico ni duplicar reglas de acreditación. Backend es la autoridad de dinero, permisos, estados y acciones. Integraciones de cada ticket prueban API real con Postgres aislado y proveedor falso cuando corresponde; mocks de componentes no sustituyen ese nivel.

- Centavos enteros en MXN; horas UTC del contrato, periodos de negocio en Ciudad de México. No sumar historial parcial para generar totales.
- Separar Sale.status, Attempt.status, covered y next_action. Estado desconocido/timeout/retorno de banco nunca acredita recepción.
- Persistir claves y cuerpo de creación antes de enviar; distinguir creación de venta y creación de intento. No reintentar un POST ambiguo con una clave nueva.
- Tokens en almacenamiento seguro nativo, cachés por identidad/comercio/entorno; limpieza al salir y protección frente a respuestas tardías. No incluir API keys de pey ni secretos de infraestructura en bundles.
- Consultar con límites, respetar Retry-After y ciclo de vida. No se promete push ni ejecución continua en background. Sin red, solo datos previos identificados y ayuda: no nuevos cobros ni confirmaciones inventadas.
- API ya dispone de login/refresh/logout/me, comercios/receptor, ventas/intentos/detalle, historial y resúmenes. No crear nuevos endpoints por comodidad; una brecha real se documenta y se convierte en dependencia explícita antes de ampliar alcance.

## Historias padre

| ID | Historia de usuario | Subtareas | Aceptación |
| --- | --- | --- | --- |
| MW1 | Como contribuidor, quiero una base móvil y referencias reproducibles para entregar cambios verificables. | M01–M04 | Referencia acordada, app en ambas plataformas, CI y catálogo nativo funcionales. |
| MW2 | Como operador, quiero acceder a mi comercio y encontrar ayuda para operar con seguridad. | M05–M07, M16 | Sesión, aislamiento, receptor y ayuda/perfil mínimo probados. |
| MW3 | Como operador, quiero solicitar y recuperar un cobro QR sin duplicar mi venta. | M08–M11 | Captura, intento, seguimiento, recuperación y reintento seguros. |
| MW4 | Como operador, quiero consultar mis cobros y lo recibido para entender la jornada. | M12–M15 | Detalle, historial, resúmenes e Inicio coherentes con el backend. |
| MW5 | Como responsable de entrega, quiero evaluar una app accesible y comprobada en iOS/Android. | M17–M20 | Catálogo/evidencia, accesibilidad, E2E y builds controlados aprobados. |
| MW6 | Como comercio, quiero comprobar recepción bancaria auténtica desde mobile. | M21 | Prueba real autorizada en ambos recorridos, con evidencia validada. |
| MW7 | Como responsable de producto, quiero elegir ampliaciones sin retrasar implícitamente el núcleo. | M22–M27, propuestas | Agrupa las seis ampliaciones aprobadas para backlog, sin convertirlas en requisito del núcleo; M27 entrega especificación, no push. |

Cada historia exige todas sus subtareas comprometidas; no se cierra por promedio. MW7 agrupa M22–M27 con alcance definido por sus criterios. El usuario autorizó publicar las 7 historias y 27 subtareas; las ampliaciones mantienen prioridad separada del núcleo y sus requisitos externos.

## Contrato común por ticket

Cada fila define UC, AC obligatorio y TC del mismo sufijo; preparación, acción y resultado conforman un caso reproducible por la frontera indicada. Actor por defecto: operador autorizado; M01/M02/M03/M04/M17–M20/M27: contribuidor o revisor; M21: equipo y participantes autorizados. Cada ticket hereda exclusiones globales, referencia de diseño, bloqueos y este contrato.

**TDD:** test de comportamiento Red → mínimo Green → refactor con checks verdes por caso. Fallar instalación no cuenta como Red. En entregas puramente documentales y pruebas externas, TDD de software No aplica justificado; checklist/revisión y ejecución observada siguen siendo obligatorios. No escribir tests que comparen fixtures consigo mismos.

**Checks:** formato/lint TS, tipado estricto, pruebas de comportamiento, contrato y build/smoke nativo aplicables, fijados en M03. Ruff, mypy, pytest y Postgres real aislado se exigen al cambiar backend y para su integración aplicable; no se ejecutan sobre Markdown como sustituto de revisión. Código simple sin comentarios explicativos ni supresiones generales. Accesibilidad y recuperación se prueban desde cada ticket, no se posponen a la auditoría final.

**Diseño y Storybook:** cada función añade stories de sus componentes reales y estados pertinentes, con ID de diseño y ticket. M17 audita cobertura/detección de regresión. Pruebas nativas en iOS/Android; una story web o captura no demuestra accesibilidad ni comportamiento nativo. Temas, dispositivos y escalas concretas se fijan en M01; se comprueban texto normal/grande, lector, áreas seguras, teclado y red variable.

**VC01:** resultado inicial para capacidad nueva; antes/después/diff contra última base aprobada al cambiar una existente; No aplica únicamente justificado. Conservar SHA, versiones, dispositivo/SO, escala de texto, tema, datos sintéticos y pasos. UI requiere capturas y comprobación de interacción; API/comandos requieren respuesta/salida sanitizada, no screenshots artificiales. No sobrescribir baselines ni aceptar diferencias automáticamente. Usar [plantilla de evidencia](EVIDENCE_COMPARISON_TEMPLATE.md), con artefactos accesibles al revisor.

**Salida:** 3/3 AC obligatorios por ticket, completitud ≥97% sin redondeo, todos los tests/checks pertinentes verdes, VC aprobada, cero fallos financieros/de permisos y cero hallazgos pendientes. NOT_RUN/BLOCKED no suman. Commit candidato → review Standards/Spec → corrección, checks, evidencia y nueva review → PR para revisión humana. Una simulación nunca satisface un TC externo. La revisión estructural de este draft no equivale a PASS funcional.

## Índice y dependencias internas

Las dependencias listadas son puertas reales de implementación, no una obligación de ejecutar el índice linealmente. Contrato B40 y backend integrado son prerrequisitos ya existentes; revalidar disponibilidad al iniciar. M01 puede comenzar tras aprobar el draft. M14 puede avanzar sin esperar el historial; M16 no espera los reportes; M18 y M19 convergen en M20.

| Ticket | Padre | Bloqueado por | Entrega |
| --- | --- | --- | --- |
| M01 | MW1 | Sin bloqueos internos | Consolidar flujos, referencia visual y alcance |
| M02 | MW1 | M01 | Arrancar Expo en iOS y Android |
| M03 | MW1 | M02 | Verificar mobile en CI y conservar evidencia |
| M04 | MW1 | M02, M03 | Habilitar Storybook con componentes nativos reales |
| M05 | MW2 | M04 | Iniciar sesión como operador autorizado |
| M06 | MW2 | M05 | Restaurar, renovar y cerrar sesión sin filtrar datos |
| M07 | MW2 | M06 | Consultar comercio y receptor habilitado |
| M08 | MW3 | M07 | Capturar y crear un cobro con revisión previa |
| M09 | MW3 | M08 | Presentar un intento QR y seguir su estado |
| M10 | MW3 | M09 | Recuperar cobro tras pérdida de red o cierre |
| M11 | MW3 | M10 | Vencer y reintentar sin duplicar la venta |
| M12 | MW4 | M09 | Consultar detalle de cobro y sus incidencias |
| M13 | MW4 | M12 | Recorrer historial paginado y filtrar estados |
| M14 | MW4 | M07 | Consultar recibido por día, semana y mes |
| M15 | MW4 | M08, M13, M14 | Integrar Inicio y navegación cotidiana |
| M16 | MW2 | M07 | Ofrecer ayuda, perfil mínimo y contacto útil |
| M17 | MW5 | M04, M11, M13, M14, M15, M16 | Completar catálogo y detectar regresiones visuales |
| M18 | MW5 | M17 | Validar accesibilidad y adaptación en ambas plataformas |
| M19 | MW5 | M03, M11, M15, M16 | Verificar recorrido integrado y fallos críticos |
| M20 | MW5 | M18, M19 | Preparar builds instalables para evaluación controlada |
| M21 | MW6 | M20 | Validar QR bancario real desde la app |
| M22 | MW7 | M06 | Recuperar contraseña desde mobile (adicional) |
| M23 | MW7 | M12 | Compartir comprobante de recepción verificada (adicional) |
| M24 | MW7 | M11, M12 | Solicitar cobro al celular y recuperar resultado (adicional) |
| M25 | MW7 | M11, M12 | Compartir enlace oficial con retorno seguro (adicional) |
| M26 | MW7 | M19 | Ofrecer demostración separada de la operación bancaria (adicional) |
| M27 | MW7 | M01 | Definir avisos y preferencias antes de implementarlos (adicional) |

Dependencias externas adicionales: M21 → #112 y participantes/importe autorizados; M22 → #113 para aceptación externa; M24 → compromiso de canal, ampliación/verificación de contrato B36/B37 y evidencia de celular de #112; M25 → #119, su implementación posterior y evidencia de enlace de #112. Firma/dispositivos/distribución de M20 y contenido/contacto de M16 deben estar disponibles. Estas condiciones se conservan como BLOCKED si faltan; no bloquean construir los escenarios simulados anteriores.

## Subtareas propuestas

### M01 — Consolidar flujos, referencia visual y alcance

**Historia padre:** MW1. **Alcance:** núcleo. **Bloqueado por:** sin bloqueos internos, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Resolver referencia móvil, copy, temas, dispositivos y capacidades de la primera entrega; registrar diferencias del diseño. No implementar pantallas.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M01-UC01 → M01-AC01 → M01-TC01 | Producto y Pen disponibles | Inventariar pantallas y estados | Cada pantalla tiene node ID, referencia exportada, fuente/licencia de assets y decisión conservar/corregir/diseño nuevo; NFC y alta pública quedan excluidos | Manual |
| M01-UC02 → M01-AC02 → M01-TC02 | Dos plataformas y antecedente SwiftUI | Acordar matriz de entrega | Expo iOS/Android, versiones mínimas, teléfonos, tema(s), escala de texto y distribución tienen decisión documentada; SwiftUI se registra fuera de este plan sin cancelarlo tácitamente | Manual |
| M01-UC03 → M01-AC03 → M01-TC03 | Contrato backend y copy de Pen | Revisar cada acción financiera | Mapa de estados/acciones respeta next_action, incertidumbre y permisos; canales adicionales y decisiones sin resolver tienen responsable por asignar y condición de desbloqueo | Manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M01-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M02 — Arrancar Expo en iOS y Android

**Historia padre:** MW1. **Alcance:** núcleo. **Bloqueado por:** M01, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Crear base reproducible TypeScript y primera pantalla de bienvenida con navegación a ayuda local. Fijar versiones compatibles, lockfile y configuración por entorno; no añadir un framework de monorepo sin necesidad.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M02-UC01 → M02-AC01 → M02-TC01 | Checkout limpio y requisitos documentados | Instalar y arrancar ambas plataformas | Bienvenida y ayuda funcionan en iOS/Android con comandos y versiones reproducibles | Automatizada + manual iOS/Android |
| M02-UC02 → M02-AC02 → M02-TC02 | Build de prueba y API no disponible | Abrir app | La app abre sin bloquearse; distingue entorno y no necesita credenciales pey ni acceso bancario | Automatizada + manual iOS/Android |
| M02-UC03 → M02-AC03 → M02-TC03 | Configuración incompleta o destino inválido | Preparar build | Validación falla con mensaje útil sin incrustar secretos; entorno de prueba no se confunde con entrega operativa | Automatizada |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M02-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M03 — Verificar mobile en CI y conservar evidencia

**Historia padre:** MW1. **Alcance:** núcleo. **Bloqueado por:** M02, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Configurar comando de calidad, pruebas de componentes/comportamiento, validación de contrato y smoke nativo; documentar runners y artefactos por plataforma.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M03-UC01 → M03-AC01 → M03-TC01 | App base válida | Ejecutar gate local y CI | Formato/lint, TypeScript estricto, pruebas, contrato y builds/smokes de ambas plataformas tienen comandos reproducibles y resultados asociados al SHA | Automatizada |
| M03-UC02 → M03-AC02 → M03-TC02 | Defecto temporal de tipos y navegación | Ejecutar controles | Cada defecto falla en su control; al retirarlo vuelve a verde sin desactivar pruebas | Automatizada |
| M03-UC03 → M03-AC03 → M03-TC03 | Smoke fallido | Consultar reporte | TC, plataforma, revisión, salida y captura sanitizada son accesibles al revisor; un runner ausente es BLOCKED, nunca PASS | Automatizada |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M03-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M04 — Habilitar Storybook con componentes nativos reales

**Historia padre:** MW1. **Alcance:** núcleo. **Bloqueado por:** M02, M03, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — sistema](MOBILE_DESIGN_REFERENCES.md#sistema); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Probar integración compatible con Expo y catálogo nativo de botón, importe y estado. Reusar componentes reales; el catálogo no se incluye en la app operativa.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M04-UC01 → M04-AC01 → M04-TC01 | Versiones fijadas | Abrir catálogo en ambas plataformas | Stories se renderizan con los mismos componentes, tokens y fuentes que la app | Automatizada + manual iOS/Android |
| M04-UC02 → M04-AC02 → M04-TC02 | Componente compartido y variante con texto largo | Modificar temporalmente su presentación | Cambio observable aparece en story y app sin editar una segunda implementación | Automatizada + manual iOS/Android |
| M04-UC03 → M04-AC03 → M04-TC03 | Build operativo y catálogo de desarrollo | Inspeccionar accesos y contenido | App operativa no expone rutas de catálogo ni controles sintéticos; stories identifican ticket, estado y referencia de diseño | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M04-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M05 — Iniciar sesión como operador autorizado

**Historia padre:** MW2. **Alcance:** núcleo. **Bloqueado por:** M04, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — acceso](MOBILE_DESIGN_REFERENCES.md#acceso); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Conectar login y consulta de identidad al backend. Incorporar cliente HTTP tipado mínimo y errores compartidos conforme se necesitan; sin registro público ni back office.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M05-UC01 → M05-AC01 → M05-TC01 | Identidad sintética activa | Ingresar y consultar identidad | Accede como operador con identidad del servidor; contraseña no queda persistida ni registrada | Automatizada + manual iOS/Android |
| M05-UC02 → M05-AC02 → M05-TC02 | Credenciales inválidas, identidad inactiva o rol admin | Intentar entrar al recorrido de cobro | Mensaje seguro y acceso operativo denegado; no se interpreta admin como operador | Automatizada + manual iOS/Android |
| M05-UC03 → M05-AC03 → M05-TC03 | Sin red, 422 o 500 | Enviar formulario y corregir | Formulario recuperable, errores de campo o generales legibles y referencia de soporte cuando existe; no muestra errores crudos ni secretos | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M05-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M06 — Restaurar, renovar y cerrar sesión sin filtrar datos

**Historia padre:** MW2. **Alcance:** núcleo. **Bloqueado por:** M05, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — acceso](MOBILE_DESIGN_REFERENCES.md#acceso); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Persistir credenciales en almacenamiento seguro nativo, renovar con rotación y limpiar datos por identidad/entorno. La salida offline es local; no afirma revocación remota sin respuesta.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M06-UC01 → M06-AC01 → M06-TC01 | Sesión válida persistida | Cerrar y reabrir app | Restaura sesión y verifica autorización antes de mostrar información sensible; tokens no están en almacenamiento plano | Automatizada + manual iOS/Android |
| M06-UC02 → M06-AC02 → M06-TC02 | Access token expirado y varias consultas simultáneas | Reanudar app | Una renovación coordinada usa el refresh una vez; rota credenciales y evita bucles; refresh rechazado exige ingreso | Automatizada + manual iOS/Android |
| M06-UC03 → M06-AC03 → M06-TC03 | Datos del operador A; logout online/offline y posterior login B | Salir y cambiar identidad | Limpia cachés, navegación y borradores sensibles; B nunca ve datos de A; online revoca sesión y offline distingue salida local de revocación | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M06-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M07 — Consultar comercio y receptor habilitado

**Historia padre:** MW2. **Alcance:** núcleo. **Bloqueado por:** M06, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — acceso](MOBILE_DESIGN_REFERENCES.md#acceso); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Seleccionar únicamente comercios autorizados y mostrar beneficiario, cuenta enmascarada y capacidad de emisión. Sin alta ni edición bancaria desde mobile.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M07-UC01 → M07-AC01 → M07-TC01 | Operador con uno, varios o ningún comercio | Abrir preparación | Un comercio se identifica; varios requieren selección explícita; ninguno muestra ayuda sin permitir cobrar | Automatizada + manual iOS/Android |
| M07-UC02 → M07-AC02 → M07-TC02 | Receptor habilitado, ausente o bloqueado | Consultar receptor e intentar avanzar | Beneficiario y cuenta enmascarada visibles; solo capacidad vigente habilita emisión; motivo conocido explicado | Automatizada + manual iOS/Android |
| M07-UC03 → M07-AC03 → M07-TC03 | Cambio de comercio o acceso retirado durante uso | Actualizar o manipular referencia de comercio | No mezcla datos entre comercios ni permite acceso ajeno; 403/404 retiran contenido y bloquean nuevas acciones | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M07-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M08 — Capturar y crear un cobro con revisión previa

**Historia padre:** MW3. **Alcance:** núcleo. **Bloqueado por:** M07, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — cobro](MOBILE_DESIGN_REFERENCES.md#cobro); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Capturar MXN y concepto, revisar beneficiario y persistir cobro. Persistir intención, cuerpo y clave antes del POST para recuperar su respuesta incierta. No crea todavía un intento bancario.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M08-UC01 → M08-AC01 → M08-TC01 | Receptor habilitado y monto 300.10 MXN | Capturar, revisar y confirmar | Servidor recibe 30010 centavos y concepto válido; revisión muestra importe/receptor; detalle creado conserva referencia | Automatizada + manual iOS/Android |
| M08-UC02 → M08-AC02 → M08-TC02 | Cero, negativos, más de dos decimales o límite excedido | Validar y enviar valores manipulados | UI explica el error y conserva captura; backend rechaza inválidos; no redondea silenciosamente ni calcula dinero con floats | Automatizada + manual iOS/Android |
| M08-UC03 → M08-AC03 → M08-TC03 | Doble toque o respuesta de creación perdida, incluso tras reiniciar | Confirmar y recuperar | Mismo cuerpo/Idempotency-Key recupera una única venta; conflicto 409 no se resuelve cambiando clave automáticamente | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M08-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M09 — Presentar un intento QR y seguir su estado

**Historia padre:** MW3. **Alcance:** núcleo. **Bloqueado por:** M08, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — cobro](MOBILE_DESIGN_REFERENCES.md#cobro); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Crear intento QR para el cobro existente y presentar payload del servidor. Consultar detalle mientras la pantalla está activa; incorporar la transición mínima a recibido/revisión.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M09-UC01 → M09-AC01 → M09-TC01 | Cobro abierto y servidor de prueba con proveedor falso | Solicitar QR | Un intento idempotente; QR legible corresponde al payload exacto y acompaña importe, beneficiario y referencia; simulación identificada | Automatizada + manual iOS/Android |
| M09-UC02 → M09-AC02 → M09-TC02 | Estados creating, pending, reconciling y paid | Consultar evolución | Respeta next_action; espera/verificación no muestran éxito; solo recepción validada produce Pago recibido | Automatizada + manual iOS/Android |
| M09-UC03 → M09-AC03 → M09-TC03 | Fallo confirmado, 429, estado desconocido o app en background | Consultar y volver | Espera indicada por servidor, detiene consultas innecesarias y revalida al volver; estado desconocido falla de forma segura y no habilita repetir pago | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M09-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M10 — Recuperar cobro tras pérdida de red o cierre

**Historia padre:** MW3. **Alcance:** núcleo. **Bloqueado por:** M09, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — criticos](MOBILE_DESIGN_REFERENCES.md#criticos); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Recuperar operación y creación de intento inciertas con intención persistida y consulta autorizada. Sin emisión offline ni cola automática de nuevos cobros.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M10-UC01 → M10-AC01 → M10-TC01 | Respuesta del intento perdida después de procesarlo | Cerrar proceso y reabrir | Recupera misma venta/intento mediante clave y cuerpo conservados; no duplica solicitud | Automatizada + manual iOS/Android |
| M10-UC02 → M10-AC02 → M10-TC02 | Seguimiento abierto y pérdida de conexión | Desconectar y reconectar | Conserva referencia, indica Sin comprobar y última actualización; reconexión consulta estado sin inferir rechazo ni recepción | Automatizada + manual iOS/Android |
| M10-UC03 → M10-AC03 → M10-TC03 | Backend confirma mientras app está cerrada; sesión expira | Reingresar y recuperar | Solo identidad/comercio autorizado recupera; muestra resultado vigente y descarta respuestas tardías de una sesión anterior | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M10-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M11 — Vencer y reintentar sin duplicar la venta

**Historia padre:** MW3. **Alcance:** núcleo. **Bloqueado por:** M10, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — criticos](MOBILE_DESIGN_REFERENCES.md#criticos); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Ofrecer nuevo intento solo cuando el servidor lo permite, conservando venta e historial. Explicar pagos tardíos y diferencia entre salir de pantalla y cancelar.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M11-UC01 → M11-AC01 → M11-TC01 | Intento llega a vigencia informada | Observar vencimiento | Reloj local no acredita cancelación bancaria; UI consulta y respeta estado/next_action del servidor | Automatizada + manual iOS/Android |
| M11-UC02 → M11-AC02 → M11-TC02 | Servidor permite new_attempt o existe intento activo | Pedir reintento con doble toque | Nuevo intento controlado en misma venta solo si permitido; conflicto conserva operación y recupera estado | Automatizada + manual iOS/Android |
| M11-UC03 → M11-AC03 → M11-TC03 | Pago tardío o dos transferencias diferentes | Actualizar después del reintento | Dinero recibido no se oculta; revisión visible cuando corresponda; UI no devuelve fondos ni marca recibido manualmente | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M11-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M12 — Consultar detalle de cobro y sus incidencias

**Historia padre:** MW4. **Alcance:** núcleo. **Bloqueado por:** M09, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — historial](MOBILE_DESIGN_REFERENCES.md#historial); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Mostrar importe esperado/recibido, intentos, transferencias e incidencias autorizadas del detalle de venta. No añadir conciliación ni listado administrativo de incidencias.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M12-UC01 → M12-AC01 → M12-TC01 | Venta abierta, recibida o en revisión | Abrir detalle | Estados, referencias e importes coinciden con API; distingue cobertura de venta y número de transferencias | Automatizada + manual iOS/Android |
| M12-UC02 → M12-AC02 → M12-TC02 | Transferencia discrepante o doble recepción | Consultar detalle | Muestra recibido e incidencia sin convertir discrepancia en éxito exacto; ayuda con referencia y ninguna acción de marcar recibido | Automatizada + manual iOS/Android |
| M12-UC03 → M12-AC03 → M12-TC03 | Referencia ajena, inexistente o error de red | Abrir o actualizar detalle | Sin fuga de datos; respuesta de error comprensible; caché identificada como previa sin sustituir autorización | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M12-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M13 — Recorrer historial paginado y filtrar estados

**Historia padre:** MW4. **Alcance:** núcleo. **Bloqueado por:** M12, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — historial](MOBILE_DESIGN_REFERENCES.md#historial); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Historial con paginación de cursor y filtro básico de estado del contrato. No búsqueda libre ni filtros inexistentes en API.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M13-UC01 → M13-AC01 → M13-TC01 | Más de una página con cobros del comercio | Abrir y cargar siguiente página | Orden contractual conservado, sin duplicados y con navegación al detalle correcto | Automatizada + manual iOS/Android |
| M13-UC02 → M13-AC02 → M13-TC02 | Filtro open/paid/review y resultado vacío | Cambiar filtro | Reinicia cursor y lista; vacío difiere de error; no mezcla resultados de filtros o comercios previos | Automatizada + manual iOS/Android |
| M13-UC03 → M13-AC03 → M13-TC03 | Error al cargar segunda página y refresco tras nuevo pago | Reintentar y actualizar | Mantiene filas válidas y recupera página sin duplicar; nuevos estados reflejan servidor | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M13-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M14 — Consultar recibido por día, semana y mes

**Historia padre:** MW4. **Alcance:** núcleo. **Bloqueado por:** M07, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — resumen](MOBILE_DESIGN_REFERENCES.md#resumen); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Consumir resúmenes del backend, periodos explícitos y alternativa textual accesible. No calcular saldo bancario ni sumar páginas de historial para inferir totales.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M14-UC01 → M14-AC01 → M14-TC01 | Datos canónicos para día, semana y mes | Cambiar periodo | Importe recibido, transferencias, ventas cubiertas e incidencias corresponden a API; pendientes no aumentan recibido | Automatizada + manual iOS/Android |
| M14-UC02 → M14-AC02 → M14-TC02 | Dispositivo en otra zona, cambio de día/mes y semana | Consultar fechas límite | Usa Ciudad de México, semana lunes-domingo y mes calendario; etiqueta inicio/fin y procedencia temporal cuando aplique | Automatizada + manual iOS/Android |
| M14-UC03 → M14-AC03 → M14-TC03 | Periodo vacío, error y evidencia tardía | Actualizar resumen | Cero no se confunde con fallo; corrección del periodo previo se refleja; valores accesibles sin depender de gráfica | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M14-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M15 — Integrar Inicio y navegación cotidiana

**Historia padre:** MW4. **Alcance:** núcleo. **Bloqueado por:** M08, M13, M14, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Inicio con recibido hoy, operaciones recientes y Nuevo cobro; integrar Inicio/Historial/Resumen/Ayuda. No inventar un total de pendientes desde una página parcial.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M15-UC01 → M15-AC01 → M15-TC01 | Comercio listo con cobros y transferencias | Abrir Inicio | Recibido hoy coincide con resumen diario; recientes llevan al detalle y Nuevo cobro a captura | Automatizada + manual iOS/Android |
| M15-UC02 → M15-AC02 → M15-TC02 | Vacío, carga o fallos parciales de API | Abrir y refrescar | Cada sección distingue vacío/error/última actualización; lista reciente abierta se rotula parcial y no promete total global | Automatizada + manual iOS/Android |
| M15-UC03 → M15-AC03 → M15-TC03 | Cambiar tab, regresar atrás o cambiar comercio | Navegar con cobro en seguimiento | Navegación coherente y contexto recuperable; salir no cancela ni crea cobros; datos aislados por comercio | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M15-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M16 — Ofrecer ayuda, perfil mínimo y contacto útil

**Historia padre:** MW2. **Alcance:** núcleo. **Bloqueado por:** M07, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — ayuda](MOBILE_DESIGN_REFERENCES.md#ayuda); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Ayuda local, identidad/comercio de solo lectura, salida de sesión y acceso a información legal/contacto aprobados. No preferencias avanzadas, edición bancaria ni aviso push.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M16-UC01 → M16-AC01 → M16-TC01 | Operador con dudas o sin conexión | Consultar ayuda | Explica CoDi, banco compatible, dinero en cuenta receptora, pendientes y recuperación; texto básico disponible offline | Automatizada + manual iOS/Android |
| M16-UC02 → M16-AC02 → M16-TC02 | Identidad y comercio seleccionados | Abrir perfil y salir | Datos permitidos legibles y cierre funcional de M06; sin alta pública ni cambio de cuenta receptora | Automatizada + manual iOS/Android |
| M16-UC03 → M16-AC03 → M16-TC03 | Contacto y privacidad/términos aprobados o pendientes | Abrir destinos y preparar entrega | Destinos reales y atendidos; falta de contenido bloquea entrega operativa, no se sustituye por datos inventados | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M16-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M17 — Completar catálogo y detectar regresiones visuales

**Historia padre:** MW5. **Alcance:** núcleo. **Bloqueado por:** M04, M11, M13, M14, M15, M16, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — sistema](MOBILE_DESIGN_REFERENCES.md#sistema); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Auditar stories añadidas en cada ticket funcional y establecer detector visual nativo con datos deterministas.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M17-UC01 → M17-AC01 → M17-TC01 | Componentes y pantallas del núcleo | Recorrer catálogo | Estados normal, carga, vacío, error, incertidumbre, revisión y texto grande aplicables tienen story y referencia trazable | Automatizada + manual iOS/Android |
| M17-UC02 → M17-AC02 → M17-TC02 | Baseline revisado y defecto temporal que recorta monto/CTA | Ejecutar comparación | Detector falla, guarda antes/después/diff; revertir restaura verde sin regenerar baseline | Automatizada |
| M17-UC03 → M17-AC03 → M17-TC03 | Diseño aprobado y capturas del candidato | Revisar app integrada en ambas plataformas | Desviaciones explícitas por TC, sin regresiones abiertas; story no sustituye prueba de pantalla ni se aprueba automáticamente | Manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M17-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M18 — Validar accesibilidad y adaptación en ambas plataformas

**Historia padre:** MW5. **Alcance:** núcleo. **Bloqueado por:** M17, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Auditar recorrido completo con VoiceOver/TalkBack, texto grande, teclado, áreas seguras y movimiento reducido; corregir dentro del alcance.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M18-UC01 → M18-AC01 → M18-TC01 | Matriz de teléfonos de M01 y escalas de texto acordadas | Recorrer login, cobro y consultas | Sin importes/acciones recortados, controles alcanzables con teclado y áreas seguras; rotación según política aprobada | Automatizada + manual iOS/Android |
| M18-UC02 → M18-AC02 → M18-TC02 | VoiceOver y TalkBack | Crear y consultar cobro | Orden de foco, etiquetas y anuncios útiles; importe, receptor y estado entendibles sin visión; no depende solo de color | Manual iOS/Android |
| M18-UC03 → M18-AC03 → M18-TC03 | Movimiento reducido y contraste auditado | Revisar todos los temas comprometidos | Contraste AA y tamaños táctiles según matriz aprobada; animación no esencial reducida y estados siempre legibles | Manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M18-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M19 — Verificar recorrido integrado y fallos críticos

**Historia padre:** MW5. **Alcance:** núcleo. **Bloqueado por:** M03, M11, M15, M16, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Ejecutar clientes contra FastAPI real y Postgres aislado con proveedor falso, contratos y escenarios sintéticos compartidos. No invocar pey real en CI.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M19-UC01 → M19-AC01 → M19-TC01 | Operador y receptor sintéticos | Acceso → crear QR → evidencia simulada validada → detalle → historial → resumen | Misma referencia e importe en todas las vistas, una recepción por evento repetido; segunda transferencia distinta conservada con incidencia | Automatizada + manual iOS/Android |
| M19-UC02 → M19-AC02 → M19-TC02 | Red interrumpida, reinicio, expiración y eventos tardíos | Ejecutar matriz de recuperación | Sin cobros/intentos duplicados, sin confirmaciones inventadas y sin ocultar revisión; pruebas negativas detectan defectos controlados | Automatizada + manual iOS/Android |
| M19-UC03 → M19-AC03 → M19-TC03 | Dos comercios, roles distintos y cachés previas | Manipular IDs, cambiar sesión y navegar | Aislamiento probado por API y UI; no existen acciones operativas de admin ni exposición de secretos | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M19-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M20 — Preparar builds instalables para evaluación controlada

**Historia padre:** MW5. **Alcance:** núcleo. **Bloqueado por:** M18, M19, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Preparar artefactos iOS/Android del SHA verificado, instrucciones y smoke de instalación. Elegir firma/distribución y costes en M01; no incluye publicación en tiendas ni OTA productivo.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M20-UC01 → M20-AC01 → M20-TC01 | Firma/accesos disponibles y candidato aprobado | Construir e instalar artefactos en dispositivos objetivo | Ambos artefactos abren y completan smoke contra entorno acordado; SHA, versión, plataforma y modo identificables | Automatizada + manual iOS/Android |
| M20-UC02 → M20-AC02 → M20-TC02 | Build anterior con operación pendiente | Actualizar al candidato y reabrir | Sesión/recuperación siguen contrato o exigen reingreso seguro; no pierden trazabilidad ni crean nueva venta | Automatizada + manual iOS/Android |
| M20-UC03 → M20-AC03 → M20-TC03 | Falta firma/acceso o se detecta defecto de entrega | Revisar procedimiento | Entrega queda BLOCKED o se retira distribución del candidato; procedimiento de volver a versión compatible documentado sin afirmar downgrade automático | Manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M20-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M21 — Validar QR bancario real desde la app

**Historia padre:** MW6. **Alcance:** núcleo. **Bloqueado por:** M20, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — cobro](MOBILE_DESIGN_REFERENCES.md#cobro); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Prueba controlada con participantes, receptor, banco, importe y entorno autorizados; registrar evidencia sanitizada. Requiere #112 resuelto con evidencia pertinente; pago real necesita autorización específica, este draft no la concede.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M21-UC01 → M21-AC01 → M21-TC01 | Prueba backend #112 vigente y autorización específica | Crear QR desde build iOS y desde build Android y completar recorridos acordados | Recepción bancaria auténtica correlacionada en ambos recorridos; registrar banco/dispositivo observados sin prometer compatibilidad universal | Externa + manual |
| M21-UC02 → M21-AC02 → M21-TC02 | Recepción auténtica y app reabierta | Consultar detalle, historial y resumen | Referencia y recibido coinciden con evidencia validada del servidor; sin duplicar transferencia al refrescar | Externa + manual |
| M21-UC03 → M21-AC03 → M21-TC03 | Accesos incompletos o canal no comprobado | Preparar o revisar evidencia | BLOCKED explícito; evidencia de simulación no cuenta como prueba bancaria ni permite anunciar capacidad real | Manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M21-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M22 — Recuperar contraseña desde mobile

**Historia padre:** MW7. **Alcance:** adicional. **Bloqueado por:** M06, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — acceso](MOBILE_DESIGN_REFERENCES.md#acceso); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Solicitar recuperación y consumir enlace autorizado para nueva contraseña; probar ruta móvil y fallback acordado. Entrega real requiere #113.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M22-UC01 → M22-AC01 → M22-TC01 | Correos sintéticos existente y desconocido | Solicitar recuperación | Respuesta no enumera identidades, límites respetados y no registra correo/token en evidencia | Automatizada + manual iOS/Android |
| M22-UC02 → M22-AC02 → M22-TC02 | Enlace válido, vencido, reutilizado o manipulado | Abrir y confirmar cambio | Solo token válido cambia contraseña; sesiones anteriores quedan revocadas; destino externo no confiable se rechaza | Automatizada + manual iOS/Android |
| M22-UC03 → M22-AC03 → M22-TC03 | Buzón controlado y #113 verificado | Completar desde correo real | Enlace llega, abre recorrido esperado y permite nuevo acceso; simulador de correo no acredita entrega real | Externa + manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M22-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M23 — Compartir comprobante de recepción verificada

**Historia padre:** MW7. **Alcance:** adicional. **Bloqueado por:** M12, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — historial](MOBILE_DESIGN_REFERENCES.md#historial); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Consultar contrato de comprobante y usar hoja de compartir del sistema con datos mínimos; no es comprobante fiscal.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M23-UC01 → M23-AC01 → M23-TC01 | Venta con recepción verificable | Solicitar y compartir comprobante | Contenido proviene del backend y corresponde a referencia, monto y fecha; no contiene datos bancarios completos ni tokens | Automatizada + manual iOS/Android |
| M23-UC02 → M23-AC02 → M23-TC02 | Venta pendiente o discrepancia sin comprobante elegible | Intentar compartir | No fabrica comprobante de recepción; explica condición del servidor sin ocultar incidencias | Automatizada + manual iOS/Android |
| M23-UC03 → M23-AC03 → M23-TC03 | Hoja cerrada, error o app destino no disponible | Volver a detalle | Sin cambios de estado financiero; cancelar compartir no cancela venta ni se anuncia entrega al destinatario | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M23-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M24 — Solicitar cobro al celular y recuperar resultado

**Historia padre:** MW7. **Alcance:** adicional. **Bloqueado por:** M11, M12, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — cobro](MOBILE_DESIGN_REFERENCES.md#cobro); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Añadir canal celular solo tras compromiso de producto y validación específica del contrato B36/B37; incluye permiso de uso de datos y prueba real del canal en #112.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M24-UC01 → M24-AC01 → M24-TC01 | Canal habilitado, teléfono sintético e importe revisado | Confirmar solicitud | Misma venta, intento idempotente y datos validados; no pide acceso a agenda ni registra teléfono en evidencia | Automatizada + manual iOS/Android |
| M24-UC02 → M24-AC02 → M24-TC02 | Respuesta incierta, 429, retorno del banco o app cerrada | Recuperar y consultar | Aplica reglas de recuperación sin reenviar ni inferir recepción por envío/retorno | Automatizada + manual iOS/Android |
| M24-UC03 → M24-AC03 → M24-TC03 | Banco y dispositivo autorizados; evidencia externa disponible | Recorrer solicitud real y pago | Resultado validado en detalle/historial/resumen; documenta compatibilidad observada; sin prueba queda BLOCKED | Externa + manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M24-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M25 — Compartir enlace oficial con retorno seguro

**Historia padre:** MW7. **Alcance:** adicional. **Bloqueado por:** M11, M12, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — cobro](MOBILE_DESIGN_REFERENCES.md#cobro); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Requiere decisión #119 y su implementación backend que levante restricción test, contrato ampliado y prueba específica de #112. No construir checkout propio.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M25-UC01 → M25-AC01 → M25-TC01 | Canal habilitado por contrato actualizado | Crear y compartir enlace | URL oficial validada, misma venta e idempotencia; no inventa vencimiento bancario ni admite esquemas arbitrarios | Automatizada + manual iOS/Android |
| M25-UC02 → M25-AC02 → M25-TC02 | Retorno success, enlace pendiente y solicitud de reintento | Volver y comprobar | Retorno solo dispara consulta; respeta política aprobada de #119 y posibilidad de pago tardío | Automatizada + manual iOS/Android |
| M25-UC03 → M25-AC03 → M25-TC03 | Recorrido autorizado en mismo teléfono | Completar checkout real | CoDi, receptor y recepción comprobados con datos sanitizados; otro medio o falta de evidencia bloquea habilitación | Externa + manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M25-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M26 — Ofrecer demostración separada de la operación bancaria

**Historia padre:** MW7. **Alcance:** adicional. **Bloqueado por:** M19, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — mapa](MOBILE_DESIGN_REFERENCES.md#mapa); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Recorrido reproducible con datos sintéticos y entorno aislado; decidir distribución pública por separado. No habilitar controles de simulación en build operativo.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M26-UC01 → M26-AC01 → M26-TC01 | Build demo con datos sintéticos | Recorrer acceso guiado, QR, resultado e informes | Modo demostración visible durante todo el recorrido; no solicita datos bancarios ni credenciales reales | Automatizada + manual iOS/Android |
| M26-UC02 → M26-AC02 → M26-TC02 | Instalaciones demo y operativa | Cambiar entorno o intentar reutilizar sesión | Credenciales, caché y operaciones no se mezclan; demo no puede emitir solicitudes bancarias | Automatizada + manual iOS/Android |
| M26-UC03 → M26-AC03 → M26-TC03 | Escenario completado o interrumpido | Reiniciar demostración | Vuelve a datos sintéticos conocidos sin tocar datos operativos; recibido siempre identificado como simulado | Automatizada + manual iOS/Android |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M26-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

### M27 — Definir avisos y preferencias antes de implementarlos

**Historia padre:** MW7. **Alcance:** adicional. **Bloqueado por:** M01, más condiciones externas del índice cuando apliquen.

**Referencia de diseño:** [inventario preliminar — perfil](MOBILE_DESIGN_REFERENCES.md#perfil); M01 fija captura y estados aprobados.

**Objetivo, alcance y frontera verificable:** Investigación acotada de push: alcance, permiso, privacidad, token por dispositivo, backend, entrega/deduplicación y coste. Produce propuesta y futuros tickets, no promete avisos con app cerrada.

**UC → AC → TC — todos obligatorios, NOT_RUN**

| IDs | Preparación | Acción / caso de uso | Resultado esperado / aceptación | Ejecución |
| --- | --- | --- | --- | --- |
| M27-UC01 → M27-AC01 → M27-TC01 | Diseño de avisos y backend actual | Inventariar brechas | Contrato faltante, eventos autorizados, revocación de dispositivo y tratamiento de datos documentados; no supone endpoints existentes | Manual |
| M27-UC02 → M27-AC02 → M27-TC02 | App activa/cerrada, permiso denegado y dispositivos múltiples | Definir escenarios | Aceptación exige consultar backend al abrir aviso, no confirmar por push; define pérdida/duplicado sin prometer entrega garantizada | Manual |
| M27-UC03 → M27-AC03 → M27-TC03 | Propuesta técnica y costes verificados al investigar | Entregar desglose posterior | Tickets verticales con dependencias y AC/TC para aprobación; ninguna implementación o contratación implícita | Manual |

**Red/Green/Refactor y salida:** aplicar contrato común a cada comportamiento automatizado; casos manuales/externos conservan pasos y resultados observados. No declarar PASS hasta ejecutar.

**M27-VC01 — NOT_RUN:** resultado inicial de las fronteras de los tres TC; capturas de UI por plataforma cuando corresponda, respuestas/salidas sanitizadas y trazabilidad a la revisión. Si modifica una superficie existente, adjuntar antes/después y diferencias; No aplica requiere justificación. Exigir 3/3 AC y review Standards/Spec conforme al contrato común.

## Secuencia de entrega y decisiones para revisión

1. Aprobar alcance y resolver M01; preparar Expo, CI y catálogo M02–M04.
2. M05–M10 entregan acceso y el primer recorrido QR recuperable. M11 completa reintento seguro.
3. M12–M16 completan operación diaria; reportes y ayuda pueden avanzar con sus bloqueos mínimos.
4. M17–M20 verifican calidad y entregan builds controlados. M21 queda explícitamente condicionado a prueba bancaria autorizada.
5. Seleccionar M22–M27 por separado. Si se exige recuperación de contraseña para primera entrega, M22 y #113 pasan a bloquear su distribución operativa. Lo mismo aplica a cualquier canal adicional seleccionado.

Propuestas que esta versión deja visibles para decidir:

- **Plataformas:** Expo iOS y Android en teléfonos; tablets y SwiftUI fuera de este draft.
- **Canales:** QR obligatorio; celular y enlace adicionales.
- **Diseño:** validar referencia móvil, temas y copy en M01, sin asumir que la ruta Mostrador de la landing gobierna toda la app.
- **Catálogo:** Storybook nativo y regresión visual, siguiendo la organización de landing; versiones y runners por validar.
- **Distribución:** evaluación interna primero; confirmar firma, dispositivos, mecanismo y presupuesto, sin compromiso de tiendas ni servicios pagados.
- **Extras:** recuperación de contraseña, comprobante, canales, demo y definición de push propuestos, no incorporados silenciosamente al núcleo.
- **Granularidad y bloqueos:** revisar si algún ticket requiere división adicional al fijar diseño/dispositivos. No asignar fechas ni responsables inventados ni heredar el objetivo antiguo del 5 de diciembre.

## Publicación autorizada

El usuario aprobó explícitamente crear las 7 historias y 27 subtareas el 2026-12-08. Publicar en orden de dependencias, con referencias fijadas a revisión, contrato común completo, sub-issues y bloqueos nativos verificados. El [mapa GITHUB_BACKLOG](GITHUB_BACKLOG.md#mobile-tappy--mapa-publicado) registra los números reales y relaciones verificados por lectura de la API de GitHub.

M01/M21/M27 requieren intervención humana; M24/M25 conservan needs-info por contrato/canal pendiente. M22/M23/M26 quedan especificados para agente, con bloqueos y alcance adicional. La publicación no aprueba implementación, contratación, distribución ni pruebas bancarias. Todos los AC/TC/VC siguen NOT_RUN.
