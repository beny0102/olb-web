import type { MessageCatalog } from "../types";

/** League administration console copy. */
export const adminEs: MessageCatalog = {
  // Shared
  "admin.common.actions": "Acciones",
  "admin.common.name": "Nombre",
  "admin.common.status": "Estado",
  "admin.common.year": "Año",
  "admin.common.edit": "Editar",
  "admin.common.delete": "Borrar",
  "admin.common.saveChanges": "Guardar cambios",
  "admin.common.saving": "Guardando…",
  "admin.common.deleting": "Borrando…",
  "admin.common.discard": "Descartar",
  "admin.common.cancel": "Cancelar",
  "admin.common.close": "Cerrar",
  "admin.common.yes": "Sí",
  "admin.common.no": "No",
  "admin.common.select": "— Selecciona —",
  "admin.common.noParent": "— Sin padre —",

  // API and delete errors
  "admin.error.unexpected": "Error inesperado. Inténtalo de nuevo.",
  "admin.error.connect": "No se pudo conectar con la API. Comprueba que esté en marcha.",
  "admin.error.badRequest": "La API rechazó los datos. Revisa los campos del formulario.",
  "admin.error.unauthorized": "La sesión no es válida o ha caducado. Vuelve a iniciar sesión.",
  "admin.error.forbidden": "No tienes permiso para esta operación.",
  "admin.error.notFound": "La referencia seleccionada ya no existe. Actualiza las listas.",
  "admin.error.conflict": "Ya existe un registro con esos datos.",
  "admin.error.conflictEmail": "Ya existe una cuenta con ese correo.",
  "admin.error.conflictSelfDisable": "No puedes deshabilitar tu propia cuenta.",
  "admin.error.conflictConsent":
    "El jugador ya tiene un consentimiento de nombre público activo.",
  "admin.error.conflictInUse":
    "El registro todavía tiene datos relacionados. Elimínalos o desactívalos primero.",
  "admin.error.conflictState":
    "El registro cambió de estado. Recarga y vuelve a intentarlo.",
  "admin.error.payloadTooLarge": "El archivo o los datos superan el límite de 1 MB.",
  "admin.error.tooMany": "Demasiadas solicitudes. Espera un momento y vuelve a intentarlo.",
  "admin.error.server": "La API falló al guardar. Inténtalo de nuevo.",
  "admin.error.unavailable":
    "El servicio no está disponible ahora mismo. No es un problema de tu conexión.",
  "admin.error.unknownStatus": "La API respondió con un error inesperado ({status}).",
  "admin.error.loginInvalid": "Correo o contraseña incorrectos.",
  "admin.delete.game.events": "El juego ya tiene eventos registrados y no se puede cancelar.",
  "admin.delete.game.notScheduled": "Solo se puede cancelar un juego programado.",
  "admin.delete.game.activity":
    "El juego no se puede cancelar porque ya tiene actividad registrada.",
  "admin.delete.catalog.season":
    "No se puede borrar: la temporada todavía tiene competencias, inscripciones o juegos.",
  "admin.delete.catalog.competition":
    "No se puede borrar: la competencia todavía tiene equipos inscritos o juegos.",
  "admin.delete.catalog.team": "No se puede borrar: el equipo todavía está inscrito en una temporada.",
  "admin.delete.catalog.teamSeason":
    "No se puede borrar: la inscripción todavía tiene juegos programados.",
  "admin.delete.catalog.player": "El jugador todavía tiene entradas de roster.",
  "admin.delete.catalog.generic": "No se puede borrar: el registro todavía tiene datos asociados.",

  // Enumerations
  "admin.game.status.scheduled": "Programado",
  "admin.game.status.live": "En vivo",
  "admin.game.status.final": "Final",
  "admin.game.status.suspended": "Suspendido",
  "admin.game.status.forfeit": "Cedido",
  "admin.season.status.active": "Activa",
  "admin.season.status.archived": "Archivada",
  "admin.roster.status.active": "Activo",
  "admin.roster.status.inactive": "Inactivo",
  "admin.role.orgAdmin": "Admin. de organización",
  "admin.role.competitionAdmin": "Admin. de competencia",
  "admin.role.teamAdmin": "Admin. de equipo",
  "admin.role.scorer": "Anotador",
  "admin.role.verifier": "Verificador",
  "admin.role.viewer": "Lector",
  "admin.scope.organization": "Organización",
  "admin.scope.competition": "Competencia",
  "admin.scope.teamSeason": "Equipo en temporada",
  "admin.userStatus.active": "Activo",
  "admin.userStatus.disabled": "Deshabilitado",

  // Page metadata
  "admin.meta.title": "Administración",
  "admin.meta.description":
    "Consola de administración de la Liga Metropolitana: temporadas, competencias, equipos, jugadores, roster y juegos.",
  "admin.users.meta.title": "Usuarios",
  "admin.users.meta.description":
    "Administración de usuarios y membresías de la liga: cuentas, estado, roles y ámbitos de acceso.",

  // Login and access
  "admin.login.kicker": "Acceso restringido",
  "admin.login.title": "Consola de administración",
  "admin.login.introBefore": "Inicia sesión con una cuenta con rol",
  "admin.login.introAfter":
    "para crear temporadas, competencias, equipos, jugadores y juegos.",
  "admin.login.email": "Correo",
  "admin.login.password": "Contraseña",
  "admin.login.submit": "Entrar",
  "admin.login.demoTitle": "Credenciales de demostración",
  "admin.login.demoNote": "Solo para una instancia local con el seed de demostración.",
  "admin.login.apiLabel": "API:",
  "admin.noAccess.kicker": "Acceso denegado",
  "admin.noAccess.title": "Sin permiso",
  "admin.noAccess.introBefore": "La cuenta",
  "admin.noAccess.introRoleBefore": "no tiene una membresía",
  "admin.noAccess.introAfter":
    ". Pide acceso a la organización o usa la cuenta de demostración.",
  "admin.noAccess.logout": "Cerrar sesión",
  "admin.session.checking": "Comprobando sesión…",
  "admin.session.expired": "Tu sesión venció. Inicia sesión de nuevo.",

  // Console header
  "admin.console.badge": "Consola de liga",
  "admin.console.title": "Administración",
  "admin.console.description":
    "Alta guiada del catálogo: temporada, competencia, equipo, inscripción, jugador, roster y juego programado. Las lecturas son públicas; cada escritura usa tu sesión Bearer.",
  "admin.console.organization": "Organización",
  "admin.console.seasons": "Temporadas",
  "admin.console.competitions": "Competencias",
  "admin.console.enrollments": "Inscripciones",
  "admin.console.usersLink": "Usuarios y permisos",
  "admin.console.logout": "Cerrar sesión",

  // Form scaffolding
  "admin.form.step": "Paso {step}",

  // Season form
  "admin.season.form.title": "Temporada",
  "admin.season.form.description": "Una temporada activa archiva las demás de la organización.",
  "admin.season.form.name": "Nombre de la temporada",
  "admin.season.form.namePlaceholder": "Temporada 2027",
  "admin.season.form.year": "Año",
  "admin.season.form.status": "Estado",
  "admin.season.form.submit": "Crear temporada",
  "admin.season.form.created": "Temporada {year} creada.",

  // Competition form
  "admin.competition.form.title": "Competencia",
  "admin.competition.form.description": "Liga o división dentro de una temporada.",
  "admin.competition.form.empty": "Crea una temporada antes de añadir competencias.",
  "admin.competition.form.season": "Temporada de la competencia",
  "admin.competition.form.name": "Nombre de la competencia",
  "admin.competition.form.namePlaceholder": "Liga Mayor",
  "admin.competition.form.kind": "Tipo de competencia",
  "admin.competition.form.submit": "Crear competencia",
  "admin.competition.form.created": "Competencia “{name}” creada.",
  "admin.competition.kind.league": "Liga",
  "admin.competition.kind.division": "División",

  // Team form
  "admin.team.form.title": "Equipo",
  "admin.team.form.description":
    "El club se crea una vez; después se inscribe en cada temporada.",
  "admin.team.form.name": "Nombre del equipo",
  "admin.team.form.namePlaceholder": "Halcones",
  "admin.team.form.slug": "Slug del equipo",
  "admin.team.form.slugHint":
    "Identificador estable en minúsculas, por ejemplo halcones.",
  "admin.team.form.abbreviation": "Abreviatura",
  "admin.team.form.abbreviationHint": "Opcional, máximo 16 caracteres.",
  "admin.team.form.submit": "Crear equipo",
  "admin.team.form.created": "Equipo “{name}” creado.",

  // Team season form
  "admin.teamSeason.form.title": "Equipo en temporada",
  "admin.teamSeason.form.description": "Inscribe un equipo en una competencia concreta.",
  "admin.teamSeason.form.empty":
    "Necesitas una temporada, una competencia y al menos un equipo. Crea los pasos 1–3.",
  "admin.teamSeason.form.team": "Equipo de la inscripción",
  "admin.teamSeason.form.season": "Temporada de la inscripción",
  "admin.teamSeason.form.competition": "Competencia de la inscripción",
  "admin.teamSeason.form.name": "Nombre en la temporada",
  "admin.teamSeason.form.nameHint": "Opcional; por defecto usa el del equipo.",
  "admin.teamSeason.form.abbreviation": "Abreviatura en la temporada",
  "admin.teamSeason.form.submit": "Inscribir equipo",
  "admin.teamSeason.form.created": "Inscripción “{name}” creada.",

  // Player form
  "admin.player.form.title": "Jugador",
  "admin.player.form.description":
    "El jugador pertenece a la organización y luego entra en un roster.",
  "admin.player.form.firstName": "Nombre del jugador",
  "admin.player.form.lastName": "Apellido del jugador",
  "admin.player.form.firstNamePlaceholder": "Ana",
  "admin.player.form.lastNamePlaceholder": "Pérez",
  "admin.player.form.submit": "Crear jugador",
  "admin.player.form.created": "Jugador {firstName} {lastName} creado.",

  // Roster form
  "admin.roster.form.title": "Entrada de roster",
  "admin.roster.form.description":
    "Asigna un jugador creado en esta sesión al equipo de la competencia seleccionada.",
  "admin.roster.form.empty":
    "Necesitas una inscripción de equipo en la competencia seleccionada y un jugador creado en esta sesión.",
  "admin.roster.form.teamSeason": "Equipo en temporada",
  "admin.roster.form.player": "Jugador creado",
  "admin.roster.form.jersey": "Dorsal",
  "admin.roster.form.position": "Posición",
  "admin.roster.form.submit": "Añadir al roster",
  "admin.roster.form.created": "Roster: {name} añadido.",

  // Game form and rows
  "admin.game.form.title": "Juego programado",
  "admin.game.form.description":
    "Crea el juego en el catálogo; el acta se abre desde el scorer.",
  "admin.game.form.empty":
    "Necesitas una competencia con al menos dos equipos inscritos. Completa los pasos 1–4.",
  "admin.game.form.season": "Temporada del juego",
  "admin.game.form.competition": "Competencia del juego",
  "admin.game.form.home": "Equipo local",
  "admin.game.form.away": "Equipo visitante",
  "admin.game.form.start": "Inicio programado",
  "admin.game.form.venue": "Sede",
  "admin.game.form.venuePlaceholder": "Parque Central",
  "admin.game.form.submit": "Programar juego",
  "admin.game.form.created": "Juego {home} vs {away} programado.",
  "admin.game.row.score": "Anotar",
  "admin.game.row.reschedule": "Reprogramar",
  "admin.game.row.cancel": "Cancelar",
  "admin.game.row.newStart": "Nuevo inicio",
  "admin.game.row.newVenue": "Nueva sede",
  "admin.game.row.venuePlaceholder": "Parque Central",
  "admin.game.row.rescheduled": "Juego reprogramado.",
  "admin.game.row.cancelConfirm":
    "¿Cancelar este juego? Se elimina del calendario y no se puede deshacer.",
  "admin.game.row.cancelling": "Cancelando…",
  "admin.game.row.cancelYes": "Sí, cancelar juego",
  "admin.games.title": "Juegos de la temporada",
  "admin.games.empty": "Todavía no hay juegos en esta temporada.",

  // Season catalog
  "admin.catalog.seasons.title": "Temporadas",
  "admin.catalog.seasons.description":
    "Edita o borra temporadas. Solo se borra una temporada vacía.",
  "admin.catalog.seasons.empty": "Aún no hay temporadas. Crea la primera arriba.",
  "admin.catalog.seasons.status": "Estado",
  "admin.catalog.seasons.dates": "Fechas",
  "admin.catalog.seasons.updated": "Temporada {year} actualizada.",
  "admin.catalog.seasons.deleted": "Temporada {year} eliminada.",
  "admin.catalog.seasons.activeNote": "Marcar una temporada como activa archiva las demás.",
  "admin.catalog.seasons.start": "Inicio",
  "admin.catalog.seasons.end": "Fin",
  "admin.catalog.seasons.confirm":
    "¿Borrar la temporada “{name}”? Solo es posible si no tiene competencias, inscripciones ni juegos.",
  "admin.catalog.seasons.confirmLabel": "Sí, borrar temporada",

  // Competition catalog
  "admin.catalog.competitions.title": "Competencias de la temporada",
  "admin.catalog.competitions.description":
    "Edita el nombre, el tipo, la competencia padre y el orden. Solo se borra una competencia vacía.",
  "admin.catalog.competitions.empty":
    "Aún no hay competencias en esta temporada. Crea la primera arriba.",
  "admin.catalog.competitions.kind": "Tipo",
  "admin.catalog.competitions.parent": "Padre",
  "admin.catalog.competitions.levelOrder": "Nivel / orden",
  "admin.catalog.competitions.updated": "Competencia “{name}” actualizada.",
  "admin.catalog.competitions.deleted": "Competencia “{name}” eliminada.",
  "admin.catalog.competitions.levelNote":
    "Nivel {level}: la API actual solo permite cambiarlo al crear la competencia.",
  "admin.catalog.competitions.parentField": "Competencia padre",
  "admin.catalog.competitions.order": "Orden",
  "admin.catalog.competitions.confirm":
    "¿Borrar la competencia “{name}”? Solo es posible si no tiene equipos inscritos ni juegos.",
  "admin.catalog.competitions.confirmLabel": "Sí, borrar competencia",

  // Team catalog
  "admin.catalog.teams.title": "Equipos de la organización",
  "admin.catalog.teams.description":
    "Edita el nombre, el slug y la abreviatura. Solo se borra un equipo sin inscripciones.",
  "admin.catalog.teams.empty": "Aún no hay equipos. Crea el primero arriba.",
  "admin.catalog.teams.slug": "Slug",
  "admin.catalog.teams.abbreviation": "Abreviatura",
  "admin.catalog.teams.updated": "Equipo “{name}” actualizado.",
  "admin.catalog.teams.deleted": "Equipo “{name}” eliminado.",
  "admin.catalog.teams.confirm":
    "¿Borrar el equipo “{name}”? Solo es posible si no tiene inscripciones en ninguna temporada.",
  "admin.catalog.teams.confirmLabel": "Sí, borrar equipo",

  // Team season catalog
  "admin.catalog.enrollments.title": "Inscripciones de la competencia",
  "admin.catalog.enrollments.description":
    "Edita el nombre y la abreviatura, mueve la inscripción de competencia o bórrala si no tiene juegos.",
  "admin.catalog.enrollments.empty":
    "Aún no hay equipos inscritos en esta competencia. Inscribe uno arriba.",
  "admin.catalog.enrollments.team": "Equipo",
  "admin.catalog.enrollments.competition": "Competencia",
  "admin.catalog.enrollments.abbreviation": "Abreviatura",
  "admin.catalog.enrollments.updated": "Inscripción “{name}” actualizada.",
  "admin.catalog.enrollments.deleted": "Inscripción “{name}” eliminada.",
  "admin.catalog.enrollments.moveNote":
    "Mover una inscripción requiere permiso de administración sobre la competencia de destino.",
  "admin.catalog.enrollments.confirm":
    "¿Borrar la inscripción “{name}”? Solo es posible si no tiene juegos asociados.",
  "admin.catalog.enrollments.confirmLabel": "Sí, borrar inscripción",

  // Player catalog
  "admin.catalog.players.title": "Jugadores de la organización",
  "admin.catalog.players.description":
    "Edita el nombre, autoriza su publicación o borra el jugador. El nombre permanece oculto hasta que la liga registre el consentimiento correspondiente.",
  "admin.catalog.players.consentDisclaimer":
    "La liga es responsable de contar con la aprobación de cada participante —y de su tutor o responsable si es menor— antes de publicar su nombre. Sin ese consentimiento, la plataforma mantiene el nombre oculto y solo muestra dorsal y posición.",
  "admin.catalog.players.empty": "Aún no hay jugadores. Crea el primero arriba.",
  "admin.catalog.players.firstName": "Nombre",
  "admin.catalog.players.lastName": "Apellido",
  "admin.catalog.players.publicName": "Nombre público",
  "admin.catalog.players.hideName": "Ocultar nombre",
  "admin.catalog.players.authorizeName": "Autorizar nombre",
  "admin.catalog.players.consentIntro":
    "Registra quién autoriza publicar el nombre completo de {name}. Sin este registro, el público solo verá dorsal y posición.",
  "admin.catalog.players.guardian": "Nombre del tutor o responsable",
  "admin.catalog.players.relationship": "Relación (opcional)",
  "admin.catalog.players.consentGranted": "Nombre público autorizado para {name}.",
  "admin.catalog.players.consentRevoked": "Nombre público oculto para {name}.",
  "admin.catalog.players.updated": "Jugador {name} actualizado.",
  "admin.catalog.players.deleted": "Jugador {name} eliminado.",
  "admin.catalog.players.deletedWithRoster.one":
    "Jugador {name} eliminado con {count} entrada de roster.",
  "admin.catalog.players.deletedWithRoster.other":
    "Jugador {name} eliminado con {count} entradas de roster.",
  "admin.catalog.players.forceWarning":
    "El jugador tiene entradas de roster. Confirma otra vez para borrarlo junto con ellas.",
  "admin.catalog.players.confirm": "¿Borrar a {name}?",
  "admin.catalog.players.confirmForce":
    "¿Borrar a {name} y todas sus entradas de roster? Esta acción no se puede deshacer.",
  "admin.catalog.players.confirmLabel": "Sí, borrar jugador",
  "admin.catalog.players.confirmForceLabel": "Sí, borrar jugador y roster",

  // Roster catalog
  "admin.catalog.roster.title": "Rosters de la competencia",
  "admin.catalog.roster.description":
    "Edita dorsal, posición, elegibilidad y estado, o quita a un jugador del roster.",
  "admin.catalog.roster.empty": "Aún no hay inscripciones en esta competencia.",
  "admin.catalog.roster.playerCount.one": "{count} jugador",
  "admin.catalog.roster.playerCount.other": "{count} jugadores",
  "admin.catalog.roster.emptyTeam": "Aún no hay jugadores en este roster.",
  "admin.catalog.roster.identifiedHidden": "Nombres ocultos para tu rol",
  "admin.catalog.roster.player": "Jugador",
  "admin.catalog.roster.jersey": "Dorsal",
  "admin.catalog.roster.position": "Posición",
  "admin.catalog.roster.eligibility": "Elegibilidad",
  "admin.catalog.roster.status": "Estado",
  "admin.catalog.roster.remove": "Quitar",
  "admin.catalog.roster.updated": "Roster de {name} actualizado.",
  "admin.catalog.roster.deleted": "{name} eliminado del roster.",
  "admin.catalog.roster.updatedLabel": "Estado",
  "admin.catalog.roster.eligibleFrom": "Elegible desde",
  "admin.catalog.roster.eligibleUntil": "Elegible hasta",
  "admin.catalog.roster.confirm":
    "¿Quitar a {name} del roster de {team}?",
  "admin.catalog.roster.confirmLabel": "Sí, quitar del roster",

  // Roster CSV paste
  "admin.csv.summary": "Pegar CSV",
  "admin.csv.inputLabel": "Filas del CSV",
  "admin.csv.instructionsBefore": "Una línea por jugador:",
  "admin.csv.instructionsColumns": "nombre, apellido, dorsal, posición",
  "admin.csv.instructionsAfter":
    "Dorsal y posición pueden quedar vacíos. Las comillas permiten nombres con comas.",
  "admin.csv.preview": "Previsualizar",
  "admin.csv.previewing": "Previsualizando…",
  "admin.csv.apply": "Aplicar",
  "admin.csv.applying": "Aplicando…",
  "admin.csv.empty": "El CSV no contiene filas válidas. Usa una línea por jugador.",
  "admin.csv.fixRows.one": "Corrige {count} fila antes de previsualizar.",
  "admin.csv.fixRows.other": "Corrige {count} filas antes de previsualizar.",
  "admin.csv.previewResult":
    "Previsualización: {players}, {entries} y {updates}.",
  "admin.csv.imported": "Roster importado: {players}, {entries} y {updates}.",
  "admin.csv.players.one": "{count} jugador nuevo",
  "admin.csv.players.other": "{count} jugadores nuevos",
  "admin.csv.entries.one": "{count} alta",
  "admin.csv.entries.other": "{count} altas",
  "admin.csv.updates.one": "{count} actualización",
  "admin.csv.updates.other": "{count} actualizaciones",
  "admin.csv.line": "Línea {line}: {message}",
  "admin.csv.table.row": "Fila",
  "admin.csv.table.name": "Nombre",
  "admin.csv.table.jersey": "Dorsal",
  "admin.csv.table.position": "Posición",
  "admin.csv.table.action": "Acción",
  "admin.csv.pending": "Pendiente",
  "admin.csv.action.createPlayer": "Alta de jugador",
  "admin.csv.action.createRosterEntry": "Alta en roster",
  "admin.csv.action.updateRosterEntry": "Actualización",
  "admin.csv.action.unchanged": "Sin cambios",
  "admin.csv.error.unclosed": "Hay comillas sin cerrar.",
  "admin.csv.error.tooManyColumns": "Hay más de cuatro columnas.",
  "admin.csv.error.missingName": "Faltan el nombre o el apellido.",
  "admin.csv.error.duplicate": "Jugador repetido en el CSV: {name}.",
  "admin.csv.error.duplicateApi":
    "Hay jugadores repetidos en el CSV. Cada nombre y apellido debe aparecer una sola vez.",
  "admin.csv.error.invalid": "El CSV no es válido: revisa nombres, dorsales y posiciones.",
  "admin.csv.error.forbidden":
    "No tienes permiso para editar el roster de esta inscripción.",
  "admin.csv.error.notFound": "La inscripción del equipo ya no existe. Actualiza las listas.",
  "admin.csv.error.conflict":
    "El roster cambió mientras editabas. Actualiza y vuelve a intentarlo.",
  "admin.csv.error.unknown": "No se pudo importar el roster (error {status}).",

  // Onboarding checklist
  "admin.onboarding.kicker": "Puesta en marcha",
  "admin.onboarding.ready.title": "Liga lista para operar",
  "admin.onboarding.ready.recommended": "Recomendado: {items}.",
  "admin.onboarding.ready.complete": "Todos los pasos están completos.",
  "admin.onboarding.hide": "Ocultar",
  "admin.onboarding.title": "Prepara la liga",
  "admin.onboarding.description":
    "Pasos mínimos para poder programar y anotar juegos.",
  "admin.onboarding.recommended": "Recomendado",
  "admin.onboarding.done": "Hecho",
  "admin.onboarding.pending": "Pendiente",
  "admin.onboarding.review": "Revisar",
  "admin.onboarding.goToStep": "Ir al paso",
  "admin.onboarding.season.label": "Temporada creada",
  "admin.onboarding.season.detail": "Crea la temporada y marca su estado.",
  "admin.onboarding.competition.label": "Competencia creada",
  "admin.onboarding.competition.detail": "Añade al menos una competencia a la temporada.",
  "admin.onboarding.teamSeasons.label": "Al menos dos equipos inscritos",
  "admin.onboarding.teamSeasons.detail": "Inscribe dos equipos en la competencia.",
  "admin.onboarding.rosters.label": "Cada equipo inscrito tiene roster",
  "admin.onboarding.rosters.detail": "Añade jugadores a cada inscripción.",
  "admin.onboarding.games.label": "Al menos un juego programado",
  "admin.onboarding.games.detail": "Programa el primer juego de la temporada.",
  "admin.onboarding.users.label": "Al menos un usuario además del admin",
  "admin.onboarding.users.detail": "Recomendado: invita a otra persona para operar la liga.",

  // League transfer
  "admin.transfer.kicker": "Transferencia de liga",
  "admin.transfer.title": "Exportar e importar",
  "admin.transfer.description":
    "Descarga la liga como JSON o carga un paquete exportado para previsualizar los cambios antes de aplicarlos. La importación exige que la organización del paquete coincida con esta consola.",
  "admin.transfer.export.title": "Exportar",
  "admin.transfer.export.season": "Temporada a exportar",
  "admin.transfer.export.allSeasons": "Todas las temporadas",
  "admin.transfer.export.submit": "Exportar liga",
  "admin.transfer.export.pending": "Exportando…",
  "admin.transfer.export.success": "Liga exportada: {fileName}.",
  "admin.transfer.export.failed": "No se pudo exportar la liga. Inténtalo de nuevo.",
  "admin.transfer.export.identified": "Exportar con nombres y consentimientos",
  "admin.transfer.export.identifiedHint":
    "Por defecto el paquete es pseudonimizado: los jugadores no públicos conservan solo su etiqueta pública y no incluye consentimientos.",
  "admin.transfer.export.identifiedWarning":
    "Aviso: este archivo contiene datos personales de menores, incluidos nombres de tutores. Guárdalo solo donde corresponda y elimínalo al terminar.",
  "admin.transfer.import.identified": "Datos personales",
  "admin.transfer.import.identifiedYes":
    "Identificado: incluye nombres y {count} consentimientos.",
  "admin.transfer.import.identifiedNo": "Pseudonimizado: sin nombres privados ni consentimientos.",
  "admin.transfer.import.title": "Importar",
  "admin.transfer.import.organization": "Organización de esta consola:",
  "admin.transfer.import.file": "Paquete JSON",
  "admin.transfer.import.format": "Formato",
  "admin.transfer.import.organizationLabel": "Organización",
  "admin.transfer.import.exported": "Exportado",
  "admin.transfer.import.mismatch":
    "El paquete pertenece a «{bundle}» y esta consola opera «{organization}». La API rechazará la importación.",
  "admin.transfer.import.preview": "Previsualizar",
  "admin.transfer.import.previewing": "Previsualizando…",
  "admin.transfer.import.apply": "Aplicar",
  "admin.transfer.import.applying": "Aplicando…",
  "admin.transfer.import.previewConflicts.one":
    "Previsualización con {count} conflicto. Corrige el paquete antes de aplicar.",
  "admin.transfer.import.previewConflicts.other":
    "Previsualización con {count} conflictos. Corrige el paquete antes de aplicar.",
  "admin.transfer.import.previewReady": "Previsualización lista: sin conflictos.",
  "admin.transfer.import.applied": "Liga importada correctamente.",
  "admin.transfer.import.failed": "No se pudo importar la liga. Inténtalo de nuevo.",
  "admin.transfer.import.unreadable": "No se pudo leer el archivo seleccionado.",
  "admin.transfer.import.orgFallback": "esta organización",
  "admin.transfer.conflicts.title": "Conflictos ({count})",
  "admin.transfer.diff.entity": "Entidad",
  "admin.transfer.diff.created": "Creados",
  "admin.transfer.diff.updated": "Actualizados",
  "admin.transfer.diff.unchanged": "Sin cambios",
  "admin.transfer.diff.previewTitle": "Diferencias previsualizadas",
  "admin.transfer.diff.appliedTitle": "Resultado aplicado",
  "admin.transfer.count.seasons": "Temporadas",
  "admin.transfer.count.competitions": "Competencias",
  "admin.transfer.count.teams": "Equipos",
  "admin.transfer.count.teamSeasons": "Inscripciones",
  "admin.transfer.count.players": "Jugadores",
  "admin.transfer.count.rosterEntries": "Entradas de roster",
  "admin.transfer.count.games": "Juegos",
  "admin.transfer.error.connect": "No se pudo conectar con la API. Comprueba que esté en marcha.",
  "admin.transfer.error.unauthorized":
    "La sesión no es válida o ha caducado. Vuelve a iniciar sesión.",
  "admin.transfer.error.exportBadRequest":
    "No se pudo exportar: selecciona una temporada o revisa la organización.",
  "admin.transfer.error.exportForbidden": "No tienes permiso para exportar esta liga.",
  "admin.transfer.error.exportNotFound":
    "La temporada seleccionada ya no existe. Actualiza la lista.",
  "admin.transfer.error.exportUnknown": "No se pudo exportar la liga (error {status}).",
  "admin.transfer.error.organizationMismatch":
    "El paquete pertenece a «{bundle}» y esta consola opera «{organization}». Exporta la liga desde la organización correcta.",
  "admin.transfer.error.conflicts":
    "La API detectó conflictos al importar. Revisa la lista y vuelve a previsualizar.",
  "admin.transfer.error.importBadRequest":
    "El paquete no es válido: revisa el formato, las referencias y los identificadores duplicados.",
  "admin.transfer.error.importForbidden":
    "No tienes permiso para importar en esta organización.",
  "admin.transfer.error.importNotFound":
    "Alguna referencia del paquete ya no existe. Exporta la liga de nuevo.",
  "admin.transfer.error.importConflict":
    "La importación entra en conflicto con los datos actuales.",
  "admin.transfer.error.importUnknown": "No se pudo importar la liga (error {status}).",
  "admin.transfer.error.bundleEmpty": "El archivo está vacío.",
  "admin.transfer.error.bundleJson": "El archivo no es un JSON válido.",
  "admin.transfer.error.bundleNotLeague": "El archivo no contiene un paquete de liga.",
  "admin.transfer.error.bundleFormat":
    "El archivo no es un paquete de liga OLB (se esperaba {format}).",
  "admin.transfer.error.bundleOrganization":
    "El paquete no indica la organización de origen.",

  // Users page
  "admin.users.page.badge": "Usuarios y permisos",
  "admin.users.page.title": "Usuarios",
  "admin.users.page.description":
    "Cuentas, estado y membresías por ámbito. Cada membresía concede un rol sobre una organización, una competencia o un equipo en temporada.",
  "admin.users.page.back": "Volver a la consola",
  "admin.users.page.statUsers": "Usuarios",
  "admin.users.page.statMemberships": "Membresías",
  "admin.users.page.statOrganization": "Organización",
  "admin.users.page.catalogError":
    "No se pudieron cargar todos los ámbitos: {error} Las listas de selección pueden estar incompletas.",
  "admin.users.page.note":
    "Los usuarios sin membresía existen, pero no pueden iniciar sesión en ningún ámbito.",
  "admin.users.page.refresh": "Actualizar listas",
  "admin.users.page.empty": "No hay usuarios para mostrar. Crea el primero.",
  "admin.users.session.loginKicker": "Acceso restringido",
  "admin.users.session.forbiddenKicker": "Acceso denegado",
  "admin.users.session.title": "Usuarios",
  "admin.users.session.loginMessage":
    "Necesitas una sesión de administración para gestionar usuarios y membresías.",
  "admin.users.session.forbiddenMessage":
    "La cuenta no tiene una membresía org_admin en esta organización.",
  "admin.users.session.loginHint": "Inicia sesión en la consola y vuelve a esta página.",
  "admin.users.session.forbiddenHint":
    "Pide acceso a la organización o usa la cuenta de administración.",
  "admin.users.session.goToConsole": "Ir a la consola",

  // Create user
  "admin.users.create.step": "Paso 1",
  "admin.users.create.title": "Crear usuario",
  "admin.users.create.description":
    "La cuenta recibe una contraseña inicial y al menos una membresía. Sin membresía no aparecería en esta lista ni podría iniciar sesión.",
  "admin.users.create.name": "Nombre",
  "admin.users.create.namePlaceholder": "Ana Pérez",
  "admin.users.create.email": "Correo",
  "admin.users.create.emailPlaceholder": "ana@liga.olb",
  "admin.users.create.password": "Contraseña inicial",
  "admin.users.create.passwordHint": "Mínimo {min} caracteres.",
  "admin.users.create.memberships": "Membresías iniciales",
  "admin.users.create.membershipsDescription":
    "Añade al menos una membresía. Una cuenta sin membresía no aparece en la lista al recargar y no puede iniciar sesión.",
  "admin.users.create.add": "Añadir a la lista",
  "admin.users.create.duplicate": "Esa membresía ya está en la lista.",
  "admin.users.create.remove": "Quitar",
  "admin.users.create.required": "Añade al menos una membresía para crear el usuario.",
  "admin.users.create.submit": "Crear usuario",
  "admin.users.create.pending": "Creando…",
  "admin.users.create.success.one": "Usuario creado con {count} membresía.",
  "admin.users.create.success.other": "Usuario creado con {count} membresías.",

  // Membership form
  "admin.users.membership.step": "Paso 2",
  "admin.users.membership.title": "Añadir membresía",
  "admin.users.membership.description":
    "El rol se aplica al ámbito elegido. Un usuario puede acumular varios roles.",
  "admin.users.membership.empty": "Crea un usuario antes de asignar membresías.",
  "admin.users.membership.user": "Usuario",
  "admin.users.membership.submit": "Añadir membresía",
  "admin.users.membership.pending": "Añadiendo…",
  "admin.users.membership.success": "Membresía añadida.",
  "admin.users.scope.type": "Tipo de ámbito",
  "admin.users.scope.scope": "Ámbito",
  "admin.users.scope.role": "Rol",
  "admin.users.scope.noScopes": "No hay ámbitos cargados de este tipo.",

  // Users table
  "admin.users.table.kicker": "Cuentas",
  "admin.users.table.title": "Usuarios y membresías",
  "admin.users.table.description":
    "El estado deshabilita el acceso sin borrar la cuenta ni sus membresías.",
  "admin.users.table.email": "Correo",
  "admin.users.table.name": "Nombre",
  "admin.users.table.status": "Estado",
  "admin.users.table.memberships": "Membresías",
  "admin.users.table.actions": "Acciones",
  "admin.users.table.noMembership": "Sin membresía · no puede iniciar sesión",
  "admin.users.table.removeAria": "Quitar {role} en {scope}",
  "admin.users.table.remove": "Quitar",
  "admin.users.table.disable": "Deshabilitar",
  "admin.users.table.enable": "Habilitar",
  "admin.users.table.password": "Contraseña",
  "admin.users.remove.confirmBefore": "¿Quitar el rol",
  "admin.users.remove.confirmMiddle": "en",
  "admin.users.remove.confirmFor": "de {email}?",
  "admin.users.remove.confirmButton": "Confirmar baja",
  "admin.users.remove.pending": "Quitando…",
  "admin.users.remove.cancel": "Cancelar",
  "admin.users.remove.success": "Membresía eliminada.",
  "admin.users.status.disabled": "Usuario {email} deshabilitado.",
  "admin.users.status.enabled": "Usuario {email} habilitado.",
  "admin.users.password.new": "Nueva contraseña",
  "admin.users.password.hint":
    "Mínimo {min} caracteres. La API revoca sus sesiones.",
  "admin.users.password.change": "Cambiar contraseña",
  "admin.users.password.close": "Cerrar",
  "admin.users.password.success":
    "Contraseña actualizada. Sesiones revocadas: {count}.",
  "admin.users.validation.name": "El nombre es obligatorio.",
  "admin.users.validation.emailRequired": "El correo es obligatorio.",
  "admin.users.validation.emailInvalid": "Escribe un correo válido.",
  "admin.users.validation.passwordMin":
    "La contraseña debe tener al menos {min} caracteres.",
  "admin.users.validation.user": "Selecciona un usuario.",
  "admin.users.validation.scopeType": "Selecciona un tipo de ámbito.",
  "admin.users.validation.scope": "Selecciona el ámbito de la membresía.",
  "admin.users.validation.role": "Selecciona un rol.",
  "admin.users.error.connect": "No se pudo conectar con la API. Comprueba que esté en marcha.",
  "admin.users.error.badRequest": "La API rechazó los datos. Revisa el formulario.",
  "admin.users.error.unauthorized":
    "La sesión no es válida o ha caducado. Vuelve a iniciar sesión en la consola.",
  "admin.users.error.forbidden": "No tienes permiso para administrar usuarios.",
  "admin.users.error.notFound":
    "El usuario o la referencia ya no existe. Actualiza las listas.",
  "admin.users.error.conflict": "La operación entra en conflicto con el estado actual.",
  "admin.users.error.createUser": "Ya existe un usuario con ese correo.",
  "admin.users.error.updateUser":
    "No se pudo cambiar el estado. Un administrador no puede deshabilitar su propia cuenta.",
  "admin.users.error.createMembership": "Ese rol ya existe en el ámbito seleccionado.",
  "admin.users.error.deleteMembership":
    "No puedes quitar la última membresía de administración de la organización.",
  "admin.privacy.eyebrow": "Privacidad",
  "admin.privacy.title": "Privacidad y redacción",
  "admin.privacy.description":
    "Busca texto libre en la liga y redáctalo de forma permanente para todas las audiencias.",
  "admin.privacy.search.label": "Buscar texto libre",
  "admin.privacy.search.placeholder": "Nombre, nota o descripción",
  "admin.privacy.search.action": "Buscar",
  "admin.privacy.search.pending": "Buscando…",
  "admin.privacy.search.hint": "Escribe al menos 2 caracteres.",
  "admin.privacy.search.required": "Escribe al menos 2 caracteres para buscar.",
  "admin.privacy.search.empty": "No hay coincidencias en texto libre.",
  "admin.privacy.search.results": "Coincidencias: {count}",
  "admin.privacy.result.meta": "Juego {gameId} · evento {seq} · {type}",
  "admin.privacy.result.redactions": "Ver redacciones del juego",
  "admin.privacy.result.snippet": "Fragmento",
  "admin.privacy.fieldLabel": "Campo",
  "admin.privacy.reason.label": "Motivo de la redacción",
  "admin.privacy.reason.placeholder": "Explica por qué este texto debe ocultarse",
  "admin.privacy.reason.required": "Escribe un motivo para la redacción.",
  "admin.privacy.action.redact": "Redactar campo",
  "admin.privacy.confirm.title": "Redactar texto de forma permanente",
  "admin.privacy.confirm.body":
    "Se ocultará «{field}» del evento {seq} para todas las audiencias. La redacción no se puede deshacer.",
  "admin.privacy.confirm.action": "Redactar permanentemente",
  "admin.privacy.cancel": "Cancelar",
  "admin.privacy.pending": "Redactando…",
  "admin.privacy.success": "Campo redactado de forma permanente.",
  "admin.privacy.error.connect": "No se pudo conectar con la API. Comprueba que esté en marcha.",
  "admin.privacy.error.invalid": "La API rechazó la solicitud. Revisa el campo y el motivo.",
  "admin.privacy.error.unauthorized":
    "La sesión no es válida o ha caducado. Vuelve a iniciar sesión.",
  "admin.privacy.error.forbidden": "No tienes permiso para redactar texto en esta liga.",
  "admin.privacy.error.notFound": "El juego o el evento ya no existe.",
  "admin.privacy.error.already": "El campo ya estaba redactado.",
  "admin.privacy.error.generic": "No se pudo completar la redacción.",
  "admin.privacy.redactions.title": "Redacciones del juego {gameId}",
  "admin.privacy.redactions.empty": "Este juego no tiene redacciones.",
  "admin.privacy.redactions.field": "Campo",
  "admin.privacy.redactions.reason": "Motivo",
  "admin.privacy.redactions.date": "Fecha",
  "admin.privacy.field.note.text": "Nota",
  "admin.privacy.field.note.tags": "Etiquetas de la nota",
  "admin.privacy.field.ball_in_play.description": "Descripción de la jugada",
  "admin.privacy.field.ball_in_play.raw": "Texto original de la jugada",
  "admin.privacy.field.amendment.note": "Nota de la corrección",
  "admin.privacy.field.discrepancy.resolution": "Resolución de la discrepancia",
  "admin.privacy.field.interference.description": "Descripción de la interferencia",
  "admin.privacy.field.ejection.reason": "Motivo de la expulsión",
  "admin.privacy.field.game.suspend.reason": "Motivo de la suspensión",
  "admin.privacy.field.game.start.umpires[].name": "Nombre de árbitro",
  "admin.catalog.players.guardianErase.action": "Borrar datos del tutor",
  "admin.catalog.players.guardianErase.confirmBody":
    "Se borrarán de forma permanente el nombre y el parentesco del tutor de {name}. No se puede deshacer.",
  "admin.catalog.players.guardianErase.confirm": "Borrar definitivamente",
  "admin.catalog.players.guardianErase.success": "Datos del tutor borrados.",
  "admin.catalog.players.guardianErase.activeConsent":
    "Revoca el consentimiento antes de borrar los datos del tutor.",
  "admin.catalog.players.guardianErase.errorConnect":
    "No se pudo conectar con la API. Comprueba que esté en marcha.",
  "admin.catalog.players.guardianErase.errorForbidden":
    "No tienes permiso para borrar datos de tutores.",
  "admin.catalog.players.guardianErase.errorNotFound": "El jugador ya no existe.",
  "admin.catalog.players.guardianErase.errorGeneric":
    "No se pudieron borrar los datos del tutor.",
};

export const adminEn: MessageCatalog = {
  // Shared
  "admin.common.actions": "Actions",
  "admin.common.name": "Name",
  "admin.common.status": "Status",
  "admin.common.year": "Year",
  "admin.common.edit": "Edit",
  "admin.common.delete": "Delete",
  "admin.common.saveChanges": "Save changes",
  "admin.common.saving": "Saving…",
  "admin.common.deleting": "Deleting…",
  "admin.common.discard": "Discard",
  "admin.common.cancel": "Cancel",
  "admin.common.close": "Close",
  "admin.common.yes": "Yes",
  "admin.common.no": "No",
  "admin.common.select": "— Select —",
  "admin.common.noParent": "— No parent —",

  // API and delete errors
  "admin.error.unexpected": "Unexpected error. Try again.",
  "admin.error.connect": "Could not reach the API. Check that it is running.",
  "admin.error.badRequest": "The API rejected the data. Check the form fields.",
  "admin.error.unauthorized": "Your session is invalid or expired. Sign in again.",
  "admin.error.forbidden": "You do not have permission for this operation.",
  "admin.error.notFound": "The selected reference no longer exists. Refresh the lists.",
  "admin.error.conflict": "A record with that data already exists.",
  "admin.error.conflictEmail": "An account with that email already exists.",
  "admin.error.conflictSelfDisable": "You cannot disable your own account.",
  "admin.error.conflictConsent":
    "The player already has an active public-name consent.",
  "admin.error.conflictInUse":
    "The record still has related data. Remove or deactivate it first.",
  "admin.error.conflictState":
    "The record changed state. Reload and try again.",
  "admin.error.payloadTooLarge": "The file or data exceeds the 1 MB limit.",
  "admin.error.tooMany": "Too many requests. Wait a moment and try again.",
  "admin.error.server": "The API failed to save. Try again.",
  "admin.error.unavailable":
    "The service is temporarily unavailable. This is not your connection.",
  "admin.error.unknownStatus": "The API returned an unexpected error ({status}).",
  "admin.error.loginInvalid": "Incorrect email or password.",
  "admin.delete.game.events": "This game already has recorded events and cannot be cancelled.",
  "admin.delete.game.notScheduled": "Only a scheduled game can be cancelled.",
  "admin.delete.game.activity":
    "This game cannot be cancelled because it already has recorded activity.",
  "admin.delete.catalog.season":
    "Cannot delete: the season still has competitions, enrollments or games.",
  "admin.delete.catalog.competition":
    "Cannot delete: the competition still has enrolled teams or games.",
  "admin.delete.catalog.team":
    "Cannot delete: the team is still enrolled in a season.",
  "admin.delete.catalog.teamSeason":
    "Cannot delete: the enrollment still has scheduled games.",
  "admin.delete.catalog.player": "The player still has roster entries.",
  "admin.delete.catalog.generic":
    "Cannot delete: the record still has associated data.",

  // Enumerations
  "admin.game.status.scheduled": "Scheduled",
  "admin.game.status.live": "Live",
  "admin.game.status.final": "Final",
  "admin.game.status.suspended": "Suspended",
  "admin.game.status.forfeit": "Forfeit",
  "admin.season.status.active": "Active",
  "admin.season.status.archived": "Archived",
  "admin.roster.status.active": "Active",
  "admin.roster.status.inactive": "Inactive",
  "admin.role.orgAdmin": "Organization admin",
  "admin.role.competitionAdmin": "Competition admin",
  "admin.role.teamAdmin": "Team admin",
  "admin.role.scorer": "Scorer",
  "admin.role.verifier": "Verifier",
  "admin.role.viewer": "Viewer",
  "admin.scope.organization": "Organization",
  "admin.scope.competition": "Competition",
  "admin.scope.teamSeason": "Team season",
  "admin.userStatus.active": "Active",
  "admin.userStatus.disabled": "Disabled",

  // Page metadata
  "admin.meta.title": "Administration",
  "admin.meta.description":
    "Metropolitan League administration console: seasons, competitions, teams, players, rosters and games.",
  "admin.users.meta.title": "Users",
  "admin.users.meta.description":
    "League user and membership administration: accounts, status, roles and access scopes.",

  // Login and access
  "admin.login.kicker": "Restricted access",
  "admin.login.title": "Administration console",
  "admin.login.introBefore": "Sign in with an account that has the",
  "admin.login.introAfter": "role to create seasons, competitions, teams, players and games.",
  "admin.login.email": "Email",
  "admin.login.password": "Password",
  "admin.login.submit": "Sign in",
  "admin.login.demoTitle": "Demo credentials",
  "admin.login.demoNote": "Only for a local instance with the demo seed.",
  "admin.login.apiLabel": "API:",
  "admin.noAccess.kicker": "Access denied",
  "admin.noAccess.title": "No permission",
  "admin.noAccess.introBefore": "The account",
  "admin.noAccess.introRoleBefore": "does not have the",
  "admin.noAccess.introAfter":
    "membership. Ask for organization access or use the demo account.",
  "admin.noAccess.logout": "Sign out",
  "admin.session.checking": "Checking session…",
  "admin.session.expired": "Your session expired. Sign in again.",

  // Console header
  "admin.console.badge": "League console",
  "admin.console.title": "Administration",
  "admin.console.description":
    "Guided catalog setup: season, competition, team, enrollment, player, roster and scheduled game. Reads are public; every write uses your Bearer session.",
  "admin.console.organization": "Organization",
  "admin.console.seasons": "Seasons",
  "admin.console.competitions": "Competitions",
  "admin.console.enrollments": "Enrollments",
  "admin.console.usersLink": "Users and permissions",
  "admin.console.logout": "Sign out",

  // Form scaffolding
  "admin.form.step": "Step {step}",

  // Season form
  "admin.season.form.title": "Season",
  "admin.season.form.description":
    "An active season archives the organization's other seasons.",
  "admin.season.form.name": "Season name",
  "admin.season.form.namePlaceholder": "2027 Season",
  "admin.season.form.year": "Year",
  "admin.season.form.status": "Status",
  "admin.season.form.submit": "Create season",
  "admin.season.form.created": "Season {year} created.",

  // Competition form
  "admin.competition.form.title": "Competition",
  "admin.competition.form.description": "A league or division within a season.",
  "admin.competition.form.empty": "Create a season before adding competitions.",
  "admin.competition.form.season": "Competition season",
  "admin.competition.form.name": "Competition name",
  "admin.competition.form.namePlaceholder": "Major League",
  "admin.competition.form.kind": "Competition type",
  "admin.competition.form.submit": "Create competition",
  "admin.competition.form.created": "Competition “{name}” created.",
  "admin.competition.kind.league": "League",
  "admin.competition.kind.division": "Division",

  // Team form
  "admin.team.form.title": "Team",
  "admin.team.form.description":
    "The club is created once; then it is enrolled in each season.",
  "admin.team.form.name": "Team name",
  "admin.team.form.namePlaceholder": "Hawks",
  "admin.team.form.slug": "Team slug",
  "admin.team.form.slugHint": "Stable lowercase identifier, for example hawks.",
  "admin.team.form.abbreviation": "Abbreviation",
  "admin.team.form.abbreviationHint": "Optional, at most 16 characters.",
  "admin.team.form.submit": "Create team",
  "admin.team.form.created": "Team “{name}” created.",

  // Team season form
  "admin.teamSeason.form.title": "Team season",
  "admin.teamSeason.form.description": "Enroll a team in a specific competition.",
  "admin.teamSeason.form.empty":
    "You need a season, a competition and at least one team. Complete steps 1–3.",
  "admin.teamSeason.form.team": "Enrollment team",
  "admin.teamSeason.form.season": "Enrollment season",
  "admin.teamSeason.form.competition": "Enrollment competition",
  "admin.teamSeason.form.name": "Season name",
  "admin.teamSeason.form.nameHint": "Optional; defaults to the team's name.",
  "admin.teamSeason.form.abbreviation": "Season abbreviation",
  "admin.teamSeason.form.submit": "Enroll team",
  "admin.teamSeason.form.created": "Enrollment “{name}” created.",

  // Player form
  "admin.player.form.title": "Player",
  "admin.player.form.description":
    "The player belongs to the organization and then joins a roster.",
  "admin.player.form.firstName": "Player first name",
  "admin.player.form.lastName": "Player last name",
  "admin.player.form.firstNamePlaceholder": "Ana",
  "admin.player.form.lastNamePlaceholder": "Pérez",
  "admin.player.form.submit": "Create player",
  "admin.player.form.created": "Player {firstName} {lastName} created.",

  // Roster form
  "admin.roster.form.title": "Roster entry",
  "admin.roster.form.description":
    "Assign a player created in this session to the selected competition's team.",
  "admin.roster.form.empty":
    "You need a team enrollment in the selected competition and a player created in this session.",
  "admin.roster.form.teamSeason": "Team season",
  "admin.roster.form.player": "Created player",
  "admin.roster.form.jersey": "Jersey",
  "admin.roster.form.position": "Position",
  "admin.roster.form.submit": "Add to roster",
  "admin.roster.form.created": "Roster: {name} added.",

  // Game form and rows
  "admin.game.form.title": "Scheduled game",
  "admin.game.form.description":
    "Create the game in the catalog; the scoresheet opens from the scorer.",
  "admin.game.form.empty":
    "You need a competition with at least two enrolled teams. Complete steps 1–4.",
  "admin.game.form.season": "Game season",
  "admin.game.form.competition": "Game competition",
  "admin.game.form.home": "Home team",
  "admin.game.form.away": "Away team",
  "admin.game.form.start": "Scheduled start",
  "admin.game.form.venue": "Venue",
  "admin.game.form.venuePlaceholder": "Central Park",
  "admin.game.form.submit": "Schedule game",
  "admin.game.form.created": "Game {home} vs {away} scheduled.",
  "admin.game.row.score": "Score",
  "admin.game.row.reschedule": "Reschedule",
  "admin.game.row.cancel": "Cancel",
  "admin.game.row.newStart": "New start",
  "admin.game.row.newVenue": "New venue",
  "admin.game.row.venuePlaceholder": "Central Park",
  "admin.game.row.rescheduled": "Game rescheduled.",
  "admin.game.row.cancelConfirm":
    "Cancel this game? It will be removed from the calendar and cannot be undone.",
  "admin.game.row.cancelling": "Cancelling…",
  "admin.game.row.cancelYes": "Yes, cancel game",
  "admin.games.title": "Season games",
  "admin.games.empty": "This season has no games yet.",

  // Season catalog
  "admin.catalog.seasons.title": "Seasons",
  "admin.catalog.seasons.description":
    "Edit or delete seasons. Only an empty season can be deleted.",
  "admin.catalog.seasons.empty": "No seasons yet. Create the first one above.",
  "admin.catalog.seasons.status": "Status",
  "admin.catalog.seasons.dates": "Dates",
  "admin.catalog.seasons.updated": "Season {year} updated.",
  "admin.catalog.seasons.deleted": "Season {year} deleted.",
  "admin.catalog.seasons.activeNote":
    "Marking a season active archives the others.",
  "admin.catalog.seasons.start": "Start",
  "admin.catalog.seasons.end": "End",
  "admin.catalog.seasons.confirm":
    "Delete the season “{name}”? Only possible if it has no competitions, enrollments or games.",
  "admin.catalog.seasons.confirmLabel": "Yes, delete season",

  // Competition catalog
  "admin.catalog.competitions.title": "Season competitions",
  "admin.catalog.competitions.description":
    "Edit the name, type, parent competition and order. Only an empty competition can be deleted.",
  "admin.catalog.competitions.empty":
    "This season has no competitions yet. Create the first one above.",
  "admin.catalog.competitions.kind": "Type",
  "admin.catalog.competitions.parent": "Parent",
  "admin.catalog.competitions.levelOrder": "Level / order",
  "admin.catalog.competitions.updated": "Competition “{name}” updated.",
  "admin.catalog.competitions.deleted": "Competition “{name}” deleted.",
  "admin.catalog.competitions.levelNote":
    "Level {level}: the current API only allows changing it when the competition is created.",
  "admin.catalog.competitions.parentField": "Parent competition",
  "admin.catalog.competitions.order": "Order",
  "admin.catalog.competitions.confirm":
    "Delete the competition “{name}”? Only possible if it has no enrolled teams or games.",
  "admin.catalog.competitions.confirmLabel": "Yes, delete competition",

  // Team catalog
  "admin.catalog.teams.title": "Organization teams",
  "admin.catalog.teams.description":
    "Edit the name, slug and abbreviation. Only a team without enrollments can be deleted.",
  "admin.catalog.teams.empty": "No teams yet. Create the first one above.",
  "admin.catalog.teams.slug": "Slug",
  "admin.catalog.teams.abbreviation": "Abbreviation",
  "admin.catalog.teams.updated": "Team “{name}” updated.",
  "admin.catalog.teams.deleted": "Team “{name}” deleted.",
  "admin.catalog.teams.confirm":
    "Delete the team “{name}”? Only possible if it has no enrollments in any season.",
  "admin.catalog.teams.confirmLabel": "Yes, delete team",

  // Team season catalog
  "admin.catalog.enrollments.title": "Competition enrollments",
  "admin.catalog.enrollments.description":
    "Edit the name and abbreviation, move the enrollment to another competition, or delete it if it has no games.",
  "admin.catalog.enrollments.empty":
    "No teams are enrolled in this competition yet. Enroll one above.",
  "admin.catalog.enrollments.team": "Team",
  "admin.catalog.enrollments.competition": "Competition",
  "admin.catalog.enrollments.abbreviation": "Abbreviation",
  "admin.catalog.enrollments.updated": "Enrollment “{name}” updated.",
  "admin.catalog.enrollments.deleted": "Enrollment “{name}” deleted.",
  "admin.catalog.enrollments.moveNote":
    "Moving an enrollment requires administration permission on the destination competition.",
  "admin.catalog.enrollments.confirm":
    "Delete the enrollment “{name}”? Only possible if it has no associated games.",
  "admin.catalog.enrollments.confirmLabel": "Yes, delete enrollment",

  // Player catalog
  "admin.catalog.players.title": "Organization players",
  "admin.catalog.players.description":
    "Edit the name, authorize its publication or delete the player. The name stays hidden until the league records the corresponding consent.",
  "admin.catalog.players.consentDisclaimer":
    "The league is responsible for obtaining each participant's approval —and that of their guardian or responsible adult if they are a minor— before publishing their name. Without that consent, the platform keeps the name hidden and shows only jersey and position.",
  "admin.catalog.players.empty": "No players yet. Create the first one above.",
  "admin.catalog.players.firstName": "First name",
  "admin.catalog.players.lastName": "Last name",
  "admin.catalog.players.publicName": "Public name",
  "admin.catalog.players.hideName": "Hide name",
  "admin.catalog.players.authorizeName": "Authorize name",
  "admin.catalog.players.consentIntro":
    "Record who authorizes publishing the full name of {name}. Without this record, the public only sees jersey and position.",
  "admin.catalog.players.guardian": "Guardian or responsible adult name",
  "admin.catalog.players.relationship": "Relationship (optional)",
  "admin.catalog.players.consentGranted": "Public name authorized for {name}.",
  "admin.catalog.players.consentRevoked": "Public name hidden for {name}.",
  "admin.catalog.players.updated": "Player {name} updated.",
  "admin.catalog.players.deleted": "Player {name} deleted.",
  "admin.catalog.players.deletedWithRoster.one":
    "Player {name} deleted with {count} roster entry.",
  "admin.catalog.players.deletedWithRoster.other":
    "Player {name} deleted with {count} roster entries.",
  "admin.catalog.players.forceWarning":
    "The player has roster entries. Confirm again to delete the player along with them.",
  "admin.catalog.players.confirm": "Delete {name}?",
  "admin.catalog.players.confirmForce":
    "Delete {name} and all their roster entries? This action cannot be undone.",
  "admin.catalog.players.confirmLabel": "Yes, delete player",
  "admin.catalog.players.confirmForceLabel": "Yes, delete player and roster",

  // Roster catalog
  "admin.catalog.roster.title": "Competition rosters",
  "admin.catalog.roster.description":
    "Edit jersey, position, eligibility and status, or remove a player from the roster.",
  "admin.catalog.roster.empty": "This competition has no enrollments yet.",
  "admin.catalog.roster.playerCount.one": "{count} player",
  "admin.catalog.roster.playerCount.other": "{count} players",
  "admin.catalog.roster.emptyTeam": "This roster has no players yet.",
  "admin.catalog.roster.identifiedHidden": "Names hidden for your role",
  "admin.catalog.roster.player": "Player",
  "admin.catalog.roster.jersey": "Jersey",
  "admin.catalog.roster.position": "Position",
  "admin.catalog.roster.eligibility": "Eligibility",
  "admin.catalog.roster.status": "Status",
  "admin.catalog.roster.remove": "Remove",
  "admin.catalog.roster.updated": "{name}'s roster updated.",
  "admin.catalog.roster.deleted": "{name} removed from the roster.",
  "admin.catalog.roster.updatedLabel": "Status",
  "admin.catalog.roster.eligibleFrom": "Eligible from",
  "admin.catalog.roster.eligibleUntil": "Eligible until",
  "admin.catalog.roster.confirm":
    "Remove {name} from the {team} roster?",
  "admin.catalog.roster.confirmLabel": "Yes, remove from roster",

  // Roster CSV paste
  "admin.csv.summary": "Paste CSV",
  "admin.csv.inputLabel": "CSV rows",
  "admin.csv.instructionsBefore": "One player per line:",
  "admin.csv.instructionsColumns": "first name, last name, jersey, position",
  "admin.csv.instructionsAfter":
    "Jersey and position may be empty. Quotes allow names with commas.",
  "admin.csv.preview": "Preview",
  "admin.csv.previewing": "Previewing…",
  "admin.csv.apply": "Apply",
  "admin.csv.applying": "Applying…",
  "admin.csv.empty": "The CSV has no valid rows. Use one line per player.",
  "admin.csv.fixRows.one": "Fix {count} row before previewing.",
  "admin.csv.fixRows.other": "Fix {count} rows before previewing.",
  "admin.csv.previewResult": "Preview: {players}, {entries} and {updates}.",
  "admin.csv.imported": "Roster imported: {players}, {entries} and {updates}.",
  "admin.csv.players.one": "{count} new player",
  "admin.csv.players.other": "{count} new players",
  "admin.csv.entries.one": "{count} new roster entry",
  "admin.csv.entries.other": "{count} new roster entries",
  "admin.csv.updates.one": "{count} update",
  "admin.csv.updates.other": "{count} updates",
  "admin.csv.line": "Line {line}: {message}",
  "admin.csv.table.row": "Row",
  "admin.csv.table.name": "Name",
  "admin.csv.table.jersey": "Jersey",
  "admin.csv.table.position": "Position",
  "admin.csv.table.action": "Action",
  "admin.csv.pending": "Pending",
  "admin.csv.action.createPlayer": "New player",
  "admin.csv.action.createRosterEntry": "New roster entry",
  "admin.csv.action.updateRosterEntry": "Update",
  "admin.csv.action.unchanged": "Unchanged",
  "admin.csv.error.unclosed": "There are unclosed quotes.",
  "admin.csv.error.tooManyColumns": "There are more than four columns.",
  "admin.csv.error.missingName": "The first name or last name is missing.",
  "admin.csv.error.duplicate": "Duplicate player in the CSV: {name}.",
  "admin.csv.error.duplicateApi":
    "The CSV has duplicate players. Each first and last name must appear only once.",
  "admin.csv.error.invalid":
    "The CSV is not valid: check names, jersey numbers and positions.",
  "admin.csv.error.forbidden":
    "You do not have permission to edit this enrollment's roster.",
  "admin.csv.error.notFound":
    "The team enrollment no longer exists. Refresh the lists.",
  "admin.csv.error.conflict":
    "The roster changed while you were editing. Refresh and try again.",
  "admin.csv.error.unknown": "Could not import the roster (error {status}).",

  // Onboarding checklist
  "admin.onboarding.kicker": "Getting started",
  "admin.onboarding.ready.title": "League ready to operate",
  "admin.onboarding.ready.recommended": "Recommended: {items}.",
  "admin.onboarding.ready.complete": "All steps are complete.",
  "admin.onboarding.hide": "Hide",
  "admin.onboarding.title": "Prepare the league",
  "admin.onboarding.description":
    "Minimum steps before you can schedule and score games.",
  "admin.onboarding.recommended": "Recommended",
  "admin.onboarding.done": "Done",
  "admin.onboarding.pending": "Pending",
  "admin.onboarding.review": "Review",
  "admin.onboarding.goToStep": "Go to step",
  "admin.onboarding.season.label": "Season created",
  "admin.onboarding.season.detail": "Create the season and set its status.",
  "admin.onboarding.competition.label": "Competition created",
  "admin.onboarding.competition.detail": "Add at least one competition to the season.",
  "admin.onboarding.teamSeasons.label": "At least two enrolled teams",
  "admin.onboarding.teamSeasons.detail": "Enroll two teams in the competition.",
  "admin.onboarding.rosters.label": "Every enrolled team has a roster",
  "admin.onboarding.rosters.detail": "Add players to each enrollment.",
  "admin.onboarding.games.label": "At least one scheduled game",
  "admin.onboarding.games.detail": "Schedule the season's first game.",
  "admin.onboarding.users.label": "At least one user besides the admin",
  "admin.onboarding.users.detail": "Recommended: invite another person to operate the league.",

  // League transfer
  "admin.transfer.kicker": "League transfer",
  "admin.transfer.title": "Export and import",
  "admin.transfer.description":
    "Download the league as JSON or load an exported bundle to preview changes before applying them. Importing requires the bundle's organization to match this console.",
  "admin.transfer.export.title": "Export",
  "admin.transfer.export.season": "Season to export",
  "admin.transfer.export.allSeasons": "All seasons",
  "admin.transfer.export.submit": "Export league",
  "admin.transfer.export.pending": "Exporting…",
  "admin.transfer.export.success": "League exported: {fileName}.",
  "admin.transfer.export.failed": "Could not export the league. Try again.",
  "admin.transfer.export.identified": "Export with names and consents",
  "admin.transfer.export.identifiedHint":
    "The package is pseudonymised by default: non-public players keep only their public label and consents are omitted.",
  "admin.transfer.export.identifiedWarning":
    "Warning: this file contains personal data of minors, including guardian names. Store it only where appropriate and delete it when done.",
  "admin.transfer.import.identified": "Personal data",
  "admin.transfer.import.identifiedYes":
    "Identified: includes names and {count} consents.",
  "admin.transfer.import.identifiedNo": "Pseudonymised: no private names or consents.",
  "admin.transfer.import.title": "Import",
  "admin.transfer.import.organization": "This console's organization:",
  "admin.transfer.import.file": "JSON bundle",
  "admin.transfer.import.format": "Format",
  "admin.transfer.import.organizationLabel": "Organization",
  "admin.transfer.import.exported": "Exported",
  "admin.transfer.import.mismatch":
    "The bundle belongs to “{bundle}” and this console operates “{organization}”. The API will reject the import.",
  "admin.transfer.import.preview": "Preview",
  "admin.transfer.import.previewing": "Previewing…",
  "admin.transfer.import.apply": "Apply",
  "admin.transfer.import.applying": "Applying…",
  "admin.transfer.import.previewConflicts.one":
    "Preview with {count} conflict. Fix the bundle before applying.",
  "admin.transfer.import.previewConflicts.other":
    "Preview with {count} conflicts. Fix the bundle before applying.",
  "admin.transfer.import.previewReady": "Preview ready: no conflicts.",
  "admin.transfer.import.applied": "League imported successfully.",
  "admin.transfer.import.failed": "Could not import the league. Try again.",
  "admin.transfer.import.unreadable": "Could not read the selected file.",
  "admin.transfer.import.orgFallback": "this organization",
  "admin.transfer.conflicts.title": "Conflicts ({count})",
  "admin.transfer.diff.entity": "Entity",
  "admin.transfer.diff.created": "Created",
  "admin.transfer.diff.updated": "Updated",
  "admin.transfer.diff.unchanged": "Unchanged",
  "admin.transfer.diff.previewTitle": "Previewed differences",
  "admin.transfer.diff.appliedTitle": "Applied result",
  "admin.transfer.count.seasons": "Seasons",
  "admin.transfer.count.competitions": "Competitions",
  "admin.transfer.count.teams": "Teams",
  "admin.transfer.count.teamSeasons": "Enrollments",
  "admin.transfer.count.players": "Players",
  "admin.transfer.count.rosterEntries": "Roster entries",
  "admin.transfer.count.games": "Games",
  "admin.transfer.error.connect": "Could not reach the API. Check that it is running.",
  "admin.transfer.error.unauthorized": "Your session is invalid or expired. Sign in again.",
  "admin.transfer.error.exportBadRequest":
    "Could not export: select a season or check the organization.",
  "admin.transfer.error.exportForbidden": "You do not have permission to export this league.",
  "admin.transfer.error.exportNotFound":
    "The selected season no longer exists. Refresh the list.",
  "admin.transfer.error.exportUnknown": "Could not export the league (error {status}).",
  "admin.transfer.error.organizationMismatch":
    "The bundle belongs to “{bundle}” and this console operates “{organization}”. Export the league from the correct organization.",
  "admin.transfer.error.conflicts":
    "The API found conflicts while importing. Review the list and preview again.",
  "admin.transfer.error.importBadRequest":
    "The bundle is not valid: check the format, references and duplicate identifiers.",
  "admin.transfer.error.importForbidden":
    "You do not have permission to import into this organization.",
  "admin.transfer.error.importNotFound":
    "A bundle reference no longer exists. Export the league again.",
  "admin.transfer.error.importConflict":
    "The import conflicts with the current data.",
  "admin.transfer.error.importUnknown": "Could not import the league (error {status}).",
  "admin.transfer.error.bundleEmpty": "The file is empty.",
  "admin.transfer.error.bundleJson": "The file is not valid JSON.",
  "admin.transfer.error.bundleNotLeague": "The file does not contain a league bundle.",
  "admin.transfer.error.bundleFormat":
    "The file is not an OLB league bundle (expected {format}).",
  "admin.transfer.error.bundleOrganization":
    "The bundle does not identify the source organization.",

  // Users page
  "admin.users.page.badge": "Users and permissions",
  "admin.users.page.title": "Users",
  "admin.users.page.description":
    "Accounts, status and memberships by scope. Each membership grants a role over an organization, a competition or a team season.",
  "admin.users.page.back": "Back to the console",
  "admin.users.page.statUsers": "Users",
  "admin.users.page.statMemberships": "Memberships",
  "admin.users.page.statOrganization": "Organization",
  "admin.users.page.catalogError":
    "Could not load every scope: {error} The selection lists may be incomplete.",
  "admin.users.page.note":
    "Users without a membership exist, but they cannot sign in to any scope.",
  "admin.users.page.refresh": "Refresh lists",
  "admin.users.page.empty": "No users to show. Create the first one.",
  "admin.users.session.loginKicker": "Restricted access",
  "admin.users.session.forbiddenKicker": "Access denied",
  "admin.users.session.title": "Users",
  "admin.users.session.loginMessage":
    "You need an administration session to manage users and memberships.",
  "admin.users.session.forbiddenMessage":
    "The account does not have an org_admin membership in this organization.",
  "admin.users.session.loginHint": "Sign in to the console and return to this page.",
  "admin.users.session.forbiddenHint":
    "Ask for organization access or use the administration account.",
  "admin.users.session.goToConsole": "Go to the console",

  // Create user
  "admin.users.create.step": "Step 1",
  "admin.users.create.title": "Create user",
  "admin.users.create.description":
    "The account gets an initial password and at least one membership. Without a membership it would not appear in this list or be able to sign in.",
  "admin.users.create.name": "Name",
  "admin.users.create.namePlaceholder": "Ana Pérez",
  "admin.users.create.email": "Email",
  "admin.users.create.emailPlaceholder": "ana@liga.olb",
  "admin.users.create.password": "Initial password",
  "admin.users.create.passwordHint": "At least {min} characters.",
  "admin.users.create.memberships": "Initial memberships",
  "admin.users.create.membershipsDescription":
    "Add at least one membership. An account without a membership does not appear in the list after a reload and cannot sign in.",
  "admin.users.create.add": "Add to list",
  "admin.users.create.duplicate": "That membership is already in the list.",
  "admin.users.create.remove": "Remove",
  "admin.users.create.required": "Add at least one membership to create the user.",
  "admin.users.create.submit": "Create user",
  "admin.users.create.pending": "Creating…",
  "admin.users.create.success.one": "User created with {count} membership.",
  "admin.users.create.success.other": "User created with {count} memberships.",

  // Membership form
  "admin.users.membership.step": "Step 2",
  "admin.users.membership.title": "Add membership",
  "admin.users.membership.description":
    "The role applies to the selected scope. A user can accumulate several roles.",
  "admin.users.membership.empty": "Create a user before assigning memberships.",
  "admin.users.membership.user": "User",
  "admin.users.membership.submit": "Add membership",
  "admin.users.membership.pending": "Adding…",
  "admin.users.membership.success": "Membership added.",
  "admin.users.scope.type": "Scope type",
  "admin.users.scope.scope": "Scope",
  "admin.users.scope.role": "Role",
  "admin.users.scope.noScopes": "No scopes of this type are loaded.",

  // Users table
  "admin.users.table.kicker": "Accounts",
  "admin.users.table.title": "Users and memberships",
  "admin.users.table.description":
    "Status disables access without deleting the account or its memberships.",
  "admin.users.table.email": "Email",
  "admin.users.table.name": "Name",
  "admin.users.table.status": "Status",
  "admin.users.table.memberships": "Memberships",
  "admin.users.table.actions": "Actions",
  "admin.users.table.noMembership": "No membership · cannot sign in",
  "admin.users.table.removeAria": "Remove {role} in {scope}",
  "admin.users.table.remove": "Remove",
  "admin.users.table.disable": "Disable",
  "admin.users.table.enable": "Enable",
  "admin.users.table.password": "Password",
  "admin.users.remove.confirmBefore": "Remove the role",
  "admin.users.remove.confirmMiddle": "in",
  "admin.users.remove.confirmFor": "from {email}?",
  "admin.users.remove.confirmButton": "Confirm removal",
  "admin.users.remove.pending": "Removing…",
  "admin.users.remove.cancel": "Cancel",
  "admin.users.remove.success": "Membership deleted.",
  "admin.users.status.disabled": "User {email} disabled.",
  "admin.users.status.enabled": "User {email} enabled.",
  "admin.users.password.new": "New password",
  "admin.users.password.hint":
    "At least {min} characters. The API revokes their sessions.",
  "admin.users.password.change": "Change password",
  "admin.users.password.close": "Close",
  "admin.users.password.success":
    "Password updated. Sessions revoked: {count}.",
  "admin.users.validation.name": "Name is required.",
  "admin.users.validation.emailRequired": "Email is required.",
  "admin.users.validation.emailInvalid": "Enter a valid email.",
  "admin.users.validation.passwordMin": "The password must be at least {min} characters.",
  "admin.users.validation.user": "Select a user.",
  "admin.users.validation.scopeType": "Select a scope type.",
  "admin.users.validation.scope": "Select the membership scope.",
  "admin.users.validation.role": "Select a role.",
  "admin.users.error.connect": "Could not reach the API. Check that it is running.",
  "admin.users.error.badRequest": "The API rejected the data. Check the form.",
  "admin.users.error.unauthorized":
    "Your session is invalid or expired. Sign in to the console again.",
  "admin.users.error.forbidden": "You do not have permission to administer users.",
  "admin.users.error.notFound":
    "The user or reference no longer exists. Refresh the lists.",
  "admin.users.error.conflict": "The operation conflicts with the current state.",
  "admin.users.error.createUser": "A user with that email already exists.",
  "admin.users.error.updateUser":
    "Could not change the status. An administrator cannot disable their own account.",
  "admin.users.error.createMembership": "That role already exists in the selected scope.",
  "admin.users.error.deleteMembership":
    "You cannot remove the organization's last administration membership.",
  "admin.privacy.eyebrow": "Privacy",
  "admin.privacy.title": "Privacy and redaction",
  "admin.privacy.description":
    "Search league free text and permanently redact it for every audience.",
  "admin.privacy.search.label": "Search free text",
  "admin.privacy.search.placeholder": "Name, note or description",
  "admin.privacy.search.action": "Search",
  "admin.privacy.search.pending": "Searching…",
  "admin.privacy.search.hint": "Type at least 2 characters.",
  "admin.privacy.search.required": "Type at least 2 characters to search.",
  "admin.privacy.search.empty": "No free-text matches.",
  "admin.privacy.search.results": "Matches: {count}",
  "admin.privacy.result.meta": "Game {gameId} · event {seq} · {type}",
  "admin.privacy.result.redactions": "View game redactions",
  "admin.privacy.result.snippet": "Snippet",
  "admin.privacy.fieldLabel": "Field",
  "admin.privacy.reason.label": "Redaction reason",
  "admin.privacy.reason.placeholder": "Explain why this text must be hidden",
  "admin.privacy.reason.required": "Write a reason for the redaction.",
  "admin.privacy.action.redact": "Redact field",
  "admin.privacy.confirm.title": "Permanently redact text",
  "admin.privacy.confirm.body":
    "\"{field}\" on event {seq} will be hidden from every audience. The redaction cannot be undone.",
  "admin.privacy.confirm.action": "Redact permanently",
  "admin.privacy.cancel": "Cancel",
  "admin.privacy.pending": "Redacting…",
  "admin.privacy.success": "Field permanently redacted.",
  "admin.privacy.error.connect": "Could not reach the API. Check that it is running.",
  "admin.privacy.error.invalid": "The API rejected the request. Check the field and reason.",
  "admin.privacy.error.unauthorized":
    "Your session is invalid or expired. Sign in again.",
  "admin.privacy.error.forbidden": "You do not have permission to redact text in this league.",
  "admin.privacy.error.notFound": "The game or event no longer exists.",
  "admin.privacy.error.already": "The field was already redacted.",
  "admin.privacy.error.generic": "Could not complete the redaction.",
  "admin.privacy.redactions.title": "Redactions for game {gameId}",
  "admin.privacy.redactions.empty": "This game has no redactions.",
  "admin.privacy.redactions.field": "Field",
  "admin.privacy.redactions.reason": "Reason",
  "admin.privacy.redactions.date": "Date",
  "admin.privacy.field.note.text": "Note",
  "admin.privacy.field.note.tags": "Note tags",
  "admin.privacy.field.ball_in_play.description": "Play description",
  "admin.privacy.field.ball_in_play.raw": "Raw play text",
  "admin.privacy.field.amendment.note": "Correction note",
  "admin.privacy.field.discrepancy.resolution": "Discrepancy resolution",
  "admin.privacy.field.interference.description": "Interference description",
  "admin.privacy.field.ejection.reason": "Ejection reason",
  "admin.privacy.field.game.suspend.reason": "Suspension reason",
  "admin.privacy.field.game.start.umpires[].name": "Umpire name",
  "admin.catalog.players.guardianErase.action": "Erase guardian data",
  "admin.catalog.players.guardianErase.confirmBody":
    "The guardian's name and relationship will be permanently erased from {name}. This cannot be undone.",
  "admin.catalog.players.guardianErase.confirm": "Erase permanently",
  "admin.catalog.players.guardianErase.success": "Guardian data erased.",
  "admin.catalog.players.guardianErase.activeConsent":
    "Revoke consent before erasing guardian data.",
  "admin.catalog.players.guardianErase.errorConnect":
    "Could not reach the API. Check that it is running.",
  "admin.catalog.players.guardianErase.errorForbidden":
    "You do not have permission to erase guardian data.",
  "admin.catalog.players.guardianErase.errorNotFound": "The player no longer exists.",
  "admin.catalog.players.guardianErase.errorGeneric":
    "Could not erase the guardian data.",
};
