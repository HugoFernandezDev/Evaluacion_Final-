## Resumen de Cambios

- Describe brevemente los cambios realizados y los estándares/requisitos cubiertos.

## Evidencia de Pruebas Previas a la Integración (Obligatorio)

Antes de aprobar o fusionar este Pull Request en `develop` o `main`, las pruebas automatizadas deben haberse ejecutado y pasado en su totalidad:

- [ ] `python -m pytest -v` ejecutado localmente sin fallos (`docs/test-runs/pytest_integration_log.md` actualizado).
- [ ] Workflow de GitHub Actions (`Run Automated Test Suite`) en estado verde con el artefacto `pytest-evidence-*` (`pytest-junit.xml` y `pytest-output.log`) adjunto al commit del PR.
- **Commit / Run verificado:** `<!-- pegar SHA o enlace al workflow run -->`
