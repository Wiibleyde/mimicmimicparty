---
name: rediger-ticket
description: Rédige un ou plusieurs tickets Jira du projet SCRUM (story, tâche, bug, sous-tâches) au format de l'équipe - user story, critères d'acceptation, labels, estimation, epic - puis les crée après validation. À utiliser pour « écris le ticket pour... », « crée une US », « découpe cette feature en tickets », « ouvre un bug ».
argument-hint: "[besoin, feature ou bug à décrire]"
---

# Rédiger un ticket Jira

Besoin : `$ARGUMENTS`.

Jira : serveur MCP `atlassian`, site `mimicmimicparty.atlassian.net` (cloudId `6022556f-1ad3-416f-b772-6630fc1511bf`), projet `SCRUM`. S'il n'est pas connecté, demander `/mcp` à l'utilisateur, ou rédiger le ticket en Markdown pour qu'il le colle.

## 1. Comprendre avant d'écrire

- Chercher les tickets existants sur le même sujet (JQL `project = SCRUM AND text ~ "<mots clés>"`) : ne pas créer de doublon, compléter plutôt.
- Trouver l'epic de rattachement (JQL `project = SCRUM AND issuetype = Epic`).
- Lire le code et la doc concernés (`docs/features/` des dépôts, `docs/protocole/` du parent) pour que les critères collent à l'existant : noms des écrans, messages WebSocket, routes.
- Si le besoin est flou (qui, quoi, pourquoi), poser les questions avant de rédiger.

## 2. Choisir le type

| Type     | Quand                                                             |
| -------- | ----------------------------------------------------------------- |
| Story    | Valeur visible pour un joueur, un hôte ou l'équipe ; rattachée à un epic |
| Tâche    | Travail technique sans valeur visible directe (CI, refacto, infra)  |
| Subtask  | Étape d'une story ; pas de description                            |

Le projet n'a pas de type Bug (seulement Epic, Story, Tâche, Subtask) : un bug se crée en Tâche, avec le modèle Bug ci-dessous.

### Découpage front de l'équipe

- L'epic **SCRUM-341 « Intégration des pages »** porte le **visuel et la navigation** : une story par maquette, titrée `Intégrer la page <code Figma> <nom>` (ex. « Intégrer la page D-1 Accueil »).
- Le **branchement** WebSocket ou API d'un écran est une sous-tâche `Brancher ... (front)` de la story fonctionnelle, liée en « relates to » à la story de SCRUM-341.
- Ne pas créer de tâche « Écran ... » dans une story fonctionnelle : elle doublonnerait SCRUM-341.
- Une story qui touche le protocole implique back, front et doc commune : le dire dans les critères (skill `synchro-protocole`).

## 3. Rédiger

Titre court, à l'infinitif, en français : « Afficher le classement final », « Rejoindre une salle par son code ».

### Story

```markdown
En tant que <joueur | hôte | spectateur | développeur>, je veux <action> afin de <bénéfice>.

**Critères d'acceptation**

- <comportement observable et vérifiable>
- <cas limite : joueur déconnecté, salle pleine, délai dépassé...>
- <erreur : ce qui s'affiche ou est renvoyé>

**Notes techniques** (facultatif)

- <message WebSocket, route, fichier ou doc concerné>
```

Chaque critère se vérifie par un test ou une démo : pas de « doit être fluide », mais « le son démarre en moins de 200 ms chez tous les joueurs ».

### Bug

```markdown
**Constat** : <ce qui se passe>

**Attendu** : <ce qui devrait se passer, avec la doc qui le dit>

**Reproduire**

1. ...

**Environnement** : <navigateur, local ou prod, branche ou version>
```

Joindre captures ou logs s'il y en a.

### Champs

- **Labels** : un ou plusieurs domaines (`Archi`, `Back`, `Front`, `Infra`, `BDD`) et une priorité produit (`MVP`, `Plus`, `Bonus`). Pas de label sur les sous-tâches.
- **Priorité** : `Medium` sauf demande contraire.
- **Story points** (`customfield_10016`) : Fibonacci (1, 2, 3, 5, 8, 13). Repère : un écran simple = 2. Au-delà de 8, proposer un découpage.
- **Sprint** (`customfield_10020`) : demander lequel ; retrouver son id sur un ticket du sprint visé. Ne pas le passer aux sous-tâches : elles héritent du parent, et Jira refuse le champ (erreur 400).
- **Assigné** : demander ; trouver l'accountId avec la recherche d'utilisateurs du MCP. Les sous-tâches ont le même assigné que la story.
- **Sous-tâches** : en général trois, titres courts sans description (ex. « Implémenter ... (back) », « Brancher ... (front) », « Tests et doc »).

## 4. Valider puis créer

Montrer à l'utilisateur le ou les tickets complets (type, titre, description, labels, points, epic, sprint, assigné, sous-tâches) et **attendre son accord** avant toute création ou modification dans Jira.

Puis créer la story, ses sous-tâches et ses liens, et donner les clés créées avec leur lien `https://mimicmimicparty.atlassian.net/browse/SCRUM-XX`.
