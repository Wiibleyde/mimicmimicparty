---
name: ecrire-adr
description: Rédige un Architecture Decision Record dans le bon dépôt (parent si la décision concerne le front et le back, sinon le sous-dépôt), avec le bon numéro et le format du projet. À utiliser quand on acte un choix technique, « écris un ADR », « documente cette décision ».
argument-hint: "[sujet de la décision]"
---

# Écrire un ADR

Sujet : `$ARGUMENTS`.

## 1. Choisir le dépôt

- **Dépôt parent** (`docs/adr/`) : la décision concerne le front et le back à la fois (protocole, flux de bout en bout, stack de dev, organisation des dépôts).
- **Back** ou **front** (`<sous-dépôt>/docs/adr/`) : la décision ne concerne que ce dépôt.

Une décision commune ne s'écrit qu'une fois, dans le dépôt parent ; les sous-dépôts y renvoient par URL GitHub absolue.

## 2. Numéroter

Lister `docs/adr/` du dépôt choisi et prendre le plus grand numéro + 1, sur quatre chiffres (le front a deux `0001` : prendre le maximum). Nom du fichier : `NNNN-titre-court.md`, en minuscules, mots séparés par des tirets, sans accent.

## 3. Rédiger

Relire le dernier ADR du dépôt et suivre sa forme. Modèle :

```markdown
# NNNN - Titre de la décision

- Statut : proposé
- Date : AAAA-MM-JJ
- Ticket : SCRUM-XX

## Contexte

Le problème, les contraintes, ce qui oblige à décider.

## Décision

Ce qui est décidé, concrètement.

## Alternatives écartées

- **Option** : pourquoi elle n'a pas été retenue.

## Conséquences

Ce que ça change, y compris les inconvénients acceptés.
```

Règles :

- en français, phrases courtes, pas de tiret long (uniquement `-`) ;
- chemins de code relatifs au dépôt concerné (`src/ws/handler.ts` du back) ;
- un ADR qui en remplace un autre le dit (« Remplace l'ADR 0003 du back ») et l'ancien passe en statut « remplacé par ... ».

## 4. Finir

- Back : formater avec `bunx biome format --write docs/adr/<fichier>` (Biome formate le Markdown du back).
- Dépôt parent : ajouter l'ADR à la liste du `README.md` si une doc y renvoie.
- L'ADR part dans la même PR que le code ou la doc qu'il justifie.
