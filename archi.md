src/
  index.ts                 démarrage : Bun.serve({ fetch: app.fetch, websocket })
  http/
    app.ts                 Hono : middlewares, montage des routes des modules
  modules/                 tout le « CRUD » classique, via HTTP
    auth/                  routes.ts · service.ts · repo.ts · schema.ts
    users/                 profil, amis
    sounds/                packs, sons, upload
  realtime/                la porte d'entrée WebSocket, unique
    gateway.ts             upgrade, session, heartbeat, reconnexion
    router.ts              message validé (zod) → handler, selon `type`
    protocol.ts            schémas zod des messages client↔serveur
  game/
    core/                  PUR : aucun import de Hono, Prisma, ws ou timers
      machine.ts           lobby → loading → playing → scoring → results
      types.ts             GameState, GameEvent, Effect
    modes/                 un fichier par mode, même interface
      classic.ts · telephone.ts · mystere.ts
    scoring/               pitch.ts · rhythm.ts (purs, très testés)
    runtime/               le « shell » qui fait les entrées/sorties
      room.ts              une Room = file de messages + timers + diffusion
      room-manager.ts      code → Room, création et nettoyage
  infra/
    prisma.ts
    storage.ts             interface Storage + implémentation Garage (S3)
    clock.ts               horloge injectable (sync, tests)
  lib/
    env.ts · errors.ts · logger.ts
