# Evidencia — M03 Verificar mobile en CI y conservar evidencia

Ticket: [#149](https://github.com/luisjrez/Tappy/issues/149) · Historia: [MW1 #140](https://github.com/luisjrez/Tappy/issues/140) · Protocolo: [TICKET_QUALITY_PROTOCOL](../planning/TICKET_QUALITY_PROTOCOL.md)

## Escenario

- Modalidad: **resultado inicial** (no existía CI móvil). El antes/después No aplica.
- Base: M02 fusionado en `main` (PR #176). Revisión de código evaluada: `fd55625`. Fecha: 2026-12-08.
- Local: macOS, Node 24.22.1, Maestro 2.x, Xcode con iOS 26.5, emuladores de API 36 y API 24.
- CI: `.github/workflows/mobile.yml` en `ubuntu-24.04` (gate y smoke Android, emulador API 35 x86_64 con KVM) y `macos-15` (smoke iOS en simulador).

## Comandos

| Control             | Comando                                                                                                                                                | Dónde      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| Formato             | `npm run format:check` (Prettier 3.10.2)                                                                                                               | local y CI |
| Lint                | `npm run lint` (`expo lint`, ESLint 9)                                                                                                                 | local y CI |
| TypeScript estricto | `npm run typecheck`                                                                                                                                    | local y CI |
| Comportamiento      | `npm run test:ci` (jest-expo, informe JUnit `junit.xml`)                                                                                               | local y CI |
| Contrato            | `src/contract/api-contract.test.ts` dentro de `test:ci`. Falla si `openapi.json` publica un `next_action` o un estado de venta que la app no clasifica | local y CI |
| Smoke nativo        | `npm run e2e:smoke` (Maestro, `e2e/smoke.yaml`, selectores por `testID`)                                                                               | local y CI |
| Gate único          | `npm run verify`                                                                                                                                       | local y CI |

El workflow se dispara con cambios en `apps/mobile/**`, en `openapi.json` o en el propio workflow. Los smokes dependen del gate (`needs: checks`).

## Trazabilidad

| UC → AC → TC           | Prueba                                                                                                                      | Resultado        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| M03-UC01 → AC01 → TC01 | `npm run verify` local; job `checks` en CI; smokes locales en iOS 26.5, API 36 y API 24; jobs `android-smoke` e `ios-smoke` | Ver tablas abajo |
| M03-UC02 → AC02 → TC02 | Defectos temporales de tipos y de navegación                                                                                | **PASS**         |
| M03-UC03 → AC03 → TC03 | Artefactos por SHA y plataforma; un runner ausente o fallido deja el job en rojo                                            | Ver abajo        |

## M03-TC02 — defectos temporales

```text
== defecto de tipos: formatMXN devuelve number
src/domain/money.ts(29,53): error TS2322: Type 'string' is not assignable to type 'number'.
src/domain/summary-view.ts(33,3): error TS2322: Type 'number' is not assignable to type 'string'.
tsc exit=2
tsc tras retirar exit=0
== defecto de navegación: el botón ya no abre /help
    Unable to find an element with role: header, name: ¿Qué es CoDi?
Tests:       1 failed, 2 passed, 3 total
(tras retirar) Tests:       42 passed, 42 total
```

Los archivos se restauraron desde una copia y se comprobaron byte a byte (`cmp`). No se desactivó ninguna prueba.

## M03-TC03 — reporte

- `checks` sube `mobile-checks-<sha>` con `junit.xml`.
- `android-smoke` e `ios-smoke` suben `mobile-<plataforma>-smoke-<sha>` con el JUnit de Maestro y las capturas `welcome` y `help`. La subida corre con `if: always()`, así que también queda cuando el smoke falla.
- Un runner ausente, un emulador que no arranca o un build que falla dejan el job en **failure**, nunca en success. No hay `continue-on-error`.

## Resultados

| Ejecución                              | Revisión                   | Resultado                                                                                                                                                                                                                                               |
| -------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local `npm run verify`                 | `fd55625`                  | 48/48 pruebas; formato, lint y tsc limpios                                                                                                                                                                                                              |
| Local smoke iOS 26.5 / API 36 / API 24 | `fd55625`                  | 3/3 dispositivos, todos los pasos COMPLETED                                                                                                                                                                                                             |
| CI `checks`                            | `a29146c` y `fd55625`      | success                                                                                                                                                                                                                                                 |
| CI `android-smoke`                     | `ab7ade4` (cabeza de #177) | success en 3 ejecuciones: [push](https://github.com/luisjrez/Tappy/actions/runs/48124456451) y 2 `workflow_dispatch` ([1](https://github.com/luisjrez/Tappy/actions/runs/48175652547), [2](https://github.com/luisjrez/Tappy/actions/runs/48189728892)) |
| CI `ios-smoke`                         | `ab7ade4` (cabeza de #177) | success en las mismas 3 ejecuciones                                                                                                                                                                                                                     |
