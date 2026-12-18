# Archive de l'assistant IA (2026)

L'assistant IA a été retiré du logiciel dans la version 0.5.41, sur décision d'Hervé du 16 décembre 2026. Il sera repris en dernier, sur une base neuve : voir la section 12 du [cahier des charges](../../cahier-des-charges.md).

Ce dossier garde la documentation du prototype. Elle décrit un état passé du logiciel : les chemins de fichiers cités dans ces documents (`src/ai/`, `src-tauri/src/ai.rs`, `docs/ia/`…) n'existent plus dans le dépôt.

## Contenu

| Fichier ou dossier | Nature |
|---|---|
| `cahier-des-charges-ia.md` | Cahier des charges détaillé de l'assistant (reprise du 26 octobre 2026) |
| `ia-locale.md` | Installation, confidentialité et limites de l'IA locale |
| `ia-correctifs-0.5.14.md`, `ia-correctifs-0.5.15.md` | Correctifs apportés après essais |
| `recette-ia-reprise.json` | Cas de recette |
| `ia/plan-assistant.md` | Plan de l'assistant |
| `ia/metier.md`, `ia/procedures.md`, `ia/questions-aide.json` | Fiches métier et procédures d'utilisation que l'assistant consultait |
| `ia/evaluation/` | Cas d'évaluation et résultats des essais du modèle local |
| `third-party/` | Licences du moteur et du modèle qui étaient distribués avec l'IA locale (llama.cpp, Qwen3, bibliothèques d'exécution Visual C++) |

## Sauvegarde du code

Le dernier état du logiciel avec l'assistant est le commit `fe6cc393631548e6340a14b0b9c5560f0607d28c` (version 0.5.40, 16 décembre 2026), présent sur la branche `claude/audiovisual-schema-app-wxgoez` du dépôt GitHub. Rien n'a été réécrit dans l'historique : ce commit reste accessible tant que la branche ou une branche qui la contient existe.

Consulter l'ancien code sans toucher au travail en cours :

```bash
git worktree add ../av-diagram-0.5.40 fe6cc39   # copie de lecture dans un dossier voisin
git show fe6cc39:src/ai/tools.ts                # ou lire un seul fichier
git diff fe6cc39 HEAD --stat                    # tout ce qui a changé depuis
```

Revenir à la version 0.5.40 complète (annule le retrait, à ne faire que sur décision) :

```bash
git switch -c reprise-0.5.40 fe6cc39
```

Pour rendre cette sauvegarde indépendante de la branche, poser une étiquette depuis un poste autorisé à en pousser : `git tag sauvegarde-avant-retrait-ia-0.5.40 fe6cc39 && git push origin sauvegarde-avant-retrait-ia-0.5.40`. La session qui a fait le retrait n'a pas pu la pousser (le relais Git de la session refuse les étiquettes).

L'installeur Windows de la 0.5.40 reste téléchargeable 30 jours après sa construction, dans les artefacts du run GitHub Actions `49836173404`.

## Ce qui a été retiré

- Interface : `src/ai/`, `src/store/aiStore.ts`, `src/ui/AssistantPanel.tsx`, `AiSetupDialog.tsx`, `LocalAiSetup.tsx`, l'onglet « Assistant IA » des paramètres, le bouton de la barre supérieure, l'aperçu des propositions sur le canevas, les textes `ai.*` des traductions, les styles associés.
- Modèle : `src/model/proposalLayout.ts`, `systemDiagram.ts`, `speakers.ts`, `diagramLayout.ts`, qui ne servaient qu'à l'assistant.
- Partie native : `src-tauri/src/ai.rs`, `local.rs`, `local_models.rs`, les dépendances `reqwest`, `url` et `keyring`, le moteur embarqué (`resources/local-ai/`).
- Installeur Windows : page « Assistant IA », lancement avec téléchargement du modèle.
- Outils : `scripts/prepare-local-ai.py`, `scripts/test-local-ai.py`, workflow `local-ai.yml`.
- Manuel : chapitre « Installer et utiliser l'assistant IA ».

La recherche de la bibliothèque, que l'assistant et l'interface partageaient, a été conservée et déplacée dans `src/model/librarySearch.ts`.
