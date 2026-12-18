# État d’avancement (mise à jour du 2026-12-18)

## Situation actuelle — 0.5.43

Trois retours d'Hervé du 18 décembre 2026, après essai de la 0.5.42 sur PC.

- **Redimensionnement des blocs sans palier.** Le coin tiré avançait par pas de 5 % : c'était le code (`clampBlockScale`), pas la machine. L'aperçu suit maintenant la souris en continu et la valeur est enregistrée au pour cent. À moins de 1,5 % de la taille normale, le coin s'arrête sur 100 %, pour la retrouver sans viser au pixel. Les boutons de l'inspecteur (10 %) et les flèches du clavier (5 %) gardent leur pas.
- **Correction des fiches dans le logiciel** (`src/model/libraryCorrections.ts`, `src/ui/FicheEditorDialog.tsx`, `src/ui/CorrectionsDialog.tsx`). En mode Expert, un crayon sur chaque fiche constructeur de la bibliothèque, et un bouton « Corriger la fiche » dans l'inspecteur d'un bloc posé, ouvrent un tableau d'une ligne par prise : nom, sens, signal, connecteur, niveau, fantôme, canaux, format ; ajout et suppression de prises ; fabricant, modèle, famille, consommation, poids, hauteur, profondeur ; un champ « Constat et source ». La correction s'applique aussitôt à la bibliothèque du poste (recherche, pose, imports, cartes), sans toucher aux blocs déjà posés ni à la fiche livrée, dont une copie est gardée. Elle est enregistrée sur le poste (IndexedDB) et transmise à la fenêtre Infos.
- **Export et import des corrections.** « Fiches corrigées », en bas de la bibliothèque, liste les corrections avec leur écart en clair et les exporte dans un fichier JSON (`av-diagram.library-corrections`, version 1) qui contient pour chaque fiche l'original, la fiche corrigée, la note et l'écart. Le même fichier se réimporte sur un autre poste. Rien n'est envoyé : l'utilisateur transmet le fichier lui-même.
- **Report dans le dépôt** : `node scripts/apply-library-corrections.mjs <fichier> [--write]` écrit les fiches corrigées dans `src/library/devices/`, signale une fiche qui a changé depuis l'export au lieu de l'écraser, et rappelle que chaque correction reste à confirmer par une source admise. Quand une version livrée contient une correction, celle-ci disparaît d'elle-même de la liste du poste.
- **Défaut évité** : une correction enregistrée abîmée aurait fait perdre toutes les autres au démarrage ; la relecture écarte maintenant la seule entrée illisible (test à l'appui).
- **Protocole de livraison** : Hervé télécharge lui-même depuis la page GitHub du run. Après une relance partielle, cette page ne montre que les artefacts de la dernière tentative : le message de remise donne la page de la tentative qui a produit l'installeur.
- **Manuel** : chapitres 4 (correction des fiches) et 6 (taille des blocs).

Contrôles locaux : format, lint, types, tests, construction ; essai de bout en bout dans un navigateur (correction, pose d'un bloc corrigé, export, rechargement, import, retour à l'origine) et aller-retour du script de report sur le fichier exporté. Non vérifié : l'enregistrement et l'ouverture du fichier par les fenêtres natives de Windows et de macOS, et la transmission des corrections entre les deux fenêtres de l'application installée.

Limites connues : les emplacements d'options (`slots`), les sources et le pictogramme d'une fiche ne se modifient pas dans cette fenêtre ; les blocs génériques et les modèles de Mon entreprise non plus.

Reste à décider : si un constat d'Hervé sur l'appareil vaut source admise pour une fiche « vérifiée » (la règle du 15 novembre 2026 ne le prévoit pas) ; découper les trois plus gros composants.

## Version 0.5.42

Mise en forme automatique du code, décidée par Hervé le 16 décembre 2026 après le nettoyage de la 0.5.41. Aucun changement de comportement.

- **TypeScript** : Prettier 3.10.2 (version figée), réglages dans `.prettierrc.json` choisis d'après le style déjà dominant (pas de point-virgule, guillemets simples, 120 colonnes). 202 fichiers de `src/` remis en forme. Commandes `npm run format` et `npm run format:check` ; la CI refuse un fichier mal formé.
- **Rust** : `cargo fmt` (rustfmt 1.9.0, réglages par défaut) sur les 9 fichiers de `src-tauri/`.
- **Preuve d'équivalence côté interface** : l'application construite avant et après la mise en forme est identique octet pour octet, hors noms de fichiers, à cinq textes d'interface près, scindés à un espace par le formateur (le texte affiché est le même).
- **Liens de source** : décision confirmée, toute adresse `https://` s'ouvre dans le navigateur sur clic.

Contrôles locaux : format, lint, types, 464 tests, construction. Le Rust reformaté n'est validé que par la CI. Non remis en forme : les feuilles de style (une règle par ligne, choix conservé), les scripts Python, les fiches JSON de la bibliothèque.

Reste à décider : découper les trois plus gros composants (`Inspector.tsx`, `Canvas.tsx`, `Dock.tsx`).

## Version 0.5.41

Décision d'Hervé du 16 décembre 2026 : retirer l'assistant IA pour se concentrer sur le cœur du logiciel, et nettoyer l'ensemble du code. L'IA sera reprise en dernier, sur une base neuve (section 12 du cahier des charges).

- **Sauvegarde avant retrait.** Le dernier état avec l'assistant est le commit `fe6cc39` (0.5.40), présent sur la branche de travail du dépôt. Rien n'est réécrit dans l'historique. Marche à suivre pour le consulter ou y revenir : [`docs/archives/ia-2026/README.md`](archives/ia-2026/README.md).
- **Assistant IA retiré partout.** Interface (panneau de discussion, configuration, onglet des paramètres, bouton de la barre, aperçu des propositions), modèle (mise en page des propositions, génération de système), partie native (requêtes vers les fournisseurs, trousseau, moteur local, téléchargement de modèles), installeur Windows (page « Assistant IA »), scripts et workflow d'essai du modèle, chapitre du manuel, textes des deux langues. Trois dépendances natives disparaissent (`reqwest`, `url`, `keyring`) ; le fichier de verrouillage Cargo perd environ 650 lignes. Le logiciel ne fait plus aucune requête sortante.
- **Ce qui servait aussi hors de l'IA est conservé.** La recherche de la bibliothèque (accents, espaces et ponctuation ignorés : « e609 » trouve « e 609 ») est maintenant dans `src/model/librarySearch.ts`, avec ses tests. L'ouverture d'un lien de source dans le navigateur est dans `src/io/external.ts`.
- **Lien de source d'une fiche.** L'autorisation d'ouvrir un lien ne listait que les sites des fournisseurs d'IA : le lien « source » d'une fiche vérifiée ne s'ouvrait donc pas dans l'application installée. Elle couvre maintenant toute adresse `https://`, sur clic de l'utilisateur uniquement. Une source en `http://` (10 fiches) s'affiche en texte.
- **Nettoyage général.** Code mort retiré : ancien contrôle des calques verrouillés de la collaboration (remplacé en 0.5.30 par les droits attribués par l'hôte, il n'était plus appelé que par ses tests), `firstFreeU`, `rescaleCad`, `pickDirectory`, `durationLabel`, `wrapWords`, six exports inutiles. Doublons fusionnés : forme compacte d'un texte (`compact` dans `src/model/text.ts`, trois copies), produit de matrices des imports DXF, PDF et Visio (`multiplyMatrix` dans `src/model/geometry.ts`, trois copies), grille du synoptique (`GRID` et `snapToGrid`, cinq copies), feuille d'un élément (`sheetOf`, neuf copies). Le générateur du manuel ne dépend plus du nombre de chapitres. Les entrées d'un programme disparu sont purgées de la liste des programmes approuvés.
- **Manuel** : 21 chapitres, figures 1 et 2 refaites d'après l'interface actuelle.
- **Cahier des charges** : section 12 réécrite. Deux points à traiter en dernier : une IA d'aide à la création, à la modification des schémas et à l'utilisation ; une liaison à distance pour dicter depuis un téléphone la base d'un schéma au poste resté allumé.

Contrôles locaux : lint, types, 464 tests, construction de l'interface. Le Rust ne se compile pas dans l'environnement de la session : les modifications natives et l'installeur ne sont validés que par la CI.

Ce qui reste sur un poste où l'IA avait été installée (rien n'est supprimé automatiquement) : le dossier des modèles téléchargés (2,5 à 9 Go, par défaut `%LOCALAPPDATA%\io.github.herveobe.avdiagram\local-ai`), une éventuelle clé d'API dans le gestionnaire d'identifiants du système (service `io.github.herveobe.avdiagram`), et le moteur dans le dossier d'installation si la mise à jour est faite sans désinstaller l'ancienne version.

Non traité dans cette passe : la mise en forme des fichiers écrits en lignes très longues (faite en 0.5.42) et le découpage des trois plus gros composants.

## Version 0.5.40

Deux demandes d'Hervé du 16 décembre 2026, après essai.

- **Câble sur mesure** (`customCable` sur la liaison, `linkCable` dans `src/model/cables.ts`). Le menu Câble de l'inspecteur acceptait déjà n'importe quel câble du catalogue, avec l'avertissement « cable-mismatch » s'il ne convenait pas. Il propose maintenant « Câble sur mesure » : désignation libre et connecteur de chaque extrémité choisi dans tout le catalogue de connecteurs, sans restriction. Une extrémité qui ne s'enfiche pas dans la prise reliée est signalée sous le champ et dans les contrôles, sans rien bloquer. Un câble sur mesure qui convient lève l'alerte « adaptateur nécessaire ». Il apparaît dans le tableau de câblage, la nomenclature (une ligne par désignation, connecteurs et longueur), le CSV et l'Excel.
- **Ajout de prises sur un bloc replié.** L'ancien menu ne montrait qu'une prise à la fois, sans validation. Il est remplacé par une liste à cocher par sens et par signal, un bouton Valider et un bouton Fermer : on coche plusieurs prises, on valide, la liste reste ouverte pour continuer. Les prises choisies sont enregistrées avec le projet (`shownPorts` de l'équipement), restent affichées avec ou sans câble, et se masquent en les décochant. Un invité sans droit sur le bloc garde l'ancien comportement local, sans modifier le projet.
- **Manuel** : chapitres 6 et 7, figure 4 refaite d'après l'interface réelle ; fiche d'aide « Replier les prises » mise à jour.

Vérifié dans un navigateur sur un projet d'essai (liste, validation, prises affichées, avertissement du câble sur mesure). Non vérifié : fenêtre native, import d'un patch Excel contenant un câble sur mesure (la colonne Câble est exportée, son réimport n'a pas été essayé).

## Version 0.5.39

Synoptique, 16 décembre 2026, demandé par Hervé après ses essais : même avec les prises repliées, certains blocs prennent trop de place sur le plan.

- **Taille d'affichage par bloc** (`src/model/blockScale.ts`, champ `scale` de l'équipement). De 50 % à 200 %, par pas de 5 %. Tout le contenu du bloc suit : nom, modèle, pictogramme, prises, renvois entre feuilles. Rien n'est masqué.
- **Deux façons de régler.** Sur le schéma, un carré au coin inférieur droit du bloc sélectionné se tire (proportions conservées, aperçu pendant le geste, double-clic pour la taille normale, flèches du clavier). Dans l'inspecteur, « Taille du bloc sur le schéma » avec Réduire, Agrandir et Taille normale. Plusieurs blocs sélectionnés prennent la même taille.
- **Conséquences vérifiées.** Un seul pas d'annulation par geste ; les câbles restent accrochés aux prises (contrôlé dans un navigateur sur le projet d'exemple : 30 extrémités, aucun écart, bloc pivoté compris) ; le PDF et l'impression reprennent la taille puisqu'ils capturent le canevas ; l'encombrement estimé (mise en page automatique, limites de feuille) en tient compte.
- **Limites.** L'export draw.io garde des blocs de taille normale. Les sous-schémas repliés et les notes ne sont pas concernés (les notes et les cadres se redimensionnaient déjà). Un poste resté en version antérieure ouvre le projet mais affiche les blocs en taille normale.
- **Documentation** : chapitre 6 du manuel, fiche d'aide « Redimensionner un bloc » pour l'assistant.

Non vérifié ici : le rendu dans la fenêtre native Windows et macOS, et l'export PDF réel d'un bloc réduit. À essayer par Hervé.

## Version 0.5.38

Bibliothèque, 16 novembre 2026 : Hervé a demandé une bibliothèque entièrement au statut « Vérifié », en me confiant les décisions. Deux passes supplémentaires d'agents sur les 409 fiches restantes et sur 17 fiches déjà vérifiées qui gardaient un connecteur non précisé.

- **1 519 fiches livrées, toutes « Vérifié ».** Sur 426 fiches examinées : 272 vérifiées sur preuve, 32 fusionnées (doublons), 46 écartées (fabrication de loueur, référence introuvable, accessoire sans signal), 76 mises en attente de preuve. Les 154 fiches sorties restent dans `src/library/devices/` et sont listées dans `src/library/excluded.json` avec leur motif.
- **Rien d'inventé, aucun site contourné.** Une prise principale sans preuve après trois passes met la fiche en attente ; elle ne devient pas vérifiée.
- **Modélisation de ce que le constructeur ne publie pas.** Connecteur `mains-cord` (cordon secteur détachable, embase non publiée) sur 130 fiches ; prises secondaires non publiées retirées et citées dans `notes` ; Ethernet cuivre en `rj45` et MIDI en DIN 5 par la norme. Onze connecteurs ajoutés au catalogue (`src/model/connectors.ts`). Règles inscrites dans `CLAUDE.md`.
- **Tests** : les assertions qui figeaient le statut communauté de fiches précises (Aramis, Arcaline 2, CCU Sony, SmartPack) suivent les nouvelles règles.
- **Reste à faire par Hervé** : désigner la référence des ETC SmartPack du parc ; fournir une photo de la face arrière pour les fiches en attente qu'il veut retrouver.
- **Rapport** : `docs/inventaire/verification-communaute-2026-11-16.md` et son fichier `.json`.

## Version 0.5.37

Bibliothèque, 15 novembre 2026 : vérification des 464 fiches « Communauté » par une équipe de 21 agents, puis relecture. Hervé a élargi les sources admises : après les documents du constructeur, une photo ou un schéma du constructeur, puis une page de revendeur ou de loueur, à condition de noter la nature de la source (règle ajoutée à `CLAUDE.md`).

- **55 fiches passées en « Vérifié »**, 30 corrigées ou complétées sans pouvoir être vérifiées, 379 inchangées. La bibliothèque compte 1 264 fiches vérifiées et 409 en communauté (1 209 et 464 auparavant).
- **Relecture.** Les ports FireWire du Lexicon PCM96, supprimés par un agent, sont rétablis avec réserve : le manuel lu ne les montre pas, la presse de 2008 les décrit. Les douze Modulo Pi RMP suivent la même règle : texte de la fiche technique de la gamme et photo du châssis dans la même fiche.
- **Blocage restant.** L'embase secteur des écrans (Samsung, LG, Sony, NEC) n'est nommée dans aucun document accessible ; plusieurs sites de manuels refusent l'accès automatisé et n'ont pas été contournés.
- **Rapport** : `docs/inventaire/verification-communaute-2026-11-15.md` (bilan, liste des fiches, décisions à prendre) et son fichier `.json` (détail par fiche).

## Version 0.5.36

Assistant IA, 15 novembre 2026, d'après le second essai d'Hervé avec le Qwen3 14B sur la 0.5.35 (concert acoustique, « retours de scène amplifiés ») : le modèle a encore retenu le retour Nexo 45N12, à entrées Speakon seules, puis demandé s'il fallait un amplificateur (réponse en 7 min 17 s).

- **Enceinte amplifiée ou passive, d'après la fiche** (`src/model/speakers.ts`). Une entrée ligne, micro ou numérique signifie que l'amplification est dans l'enceinte ; des entrées au niveau haut-parleur seules, qu'un amplificateur externe est nécessaire. Quand la demande dit « amplifiée », « active » ou « passive », le plan ne propose que les enceintes dont les entrées le confirment.
- **Correction appliquée plutôt que question.** Quand une liaison impossible désigne la fiche du plan qui se branche, une question posée aussitôt après est renvoyée une fois au modèle, avec cette correction ; il peut encore interroger l'utilisateur ensuite.

## Version 0.5.35

Correctif du 15 novembre 2026, signalé par Hervé : dans la note « Demande d'origine à vérifier » d'une proposition de l'assistant, les mots étaient coupés en fin de ligne (« ampli / fiées »). La mise en page des notes découpait le texte à longueur fixe ; elle passe maintenant à la ligne entre deux mots, et ne coupe qu'un mot plus long que la ligne entière.

## Version 0.5.34

Assistant IA, 15 novembre 2026, d'après les premiers essais d'Hervé avec le Qwen3 14B (portable Ryzen 9 8945HS, 32 Go, moteur sur processeur seul).

- **Premier schéma complet obtenu en local.** Demande « conférence, trois micros dynamiques, une console numérique, deux enceintes amplifiées » : 6 équipements et 5 liaisons proposés sans question, en environ 5 minutes. La mention « Expérimental » reste tant que d'autres cas ne sont pas réussis.
- **Durée affichée dans le chat.** Chaque réponse (ou erreur) de l'assistant indique le temps écoulé depuis l'envoi (« Réponse en 4 min 12 s ») ; un décompte s'affiche pendant qu'il travaille.
- **Recherche du catalogue : pluriels et féminins.** « enceintes amplifiées » ne trouvait pas la fiche « Enceinte amplifiée » et proposait une console amplifiée ; « micros statiques » ne trouvait pas le micro statique générique. Les mots courants sont ramenés à leur radical ; une référence (mot avec chiffre) reste cherchée telle quelle.
- **Fiche générique gardée parmi les candidats.** Second essai (concert acoustique avec retours amplifiés) : le modèle avait reçu pour candidat un retour Nexo 45N12, à entrées Speakon, et demandait s'il fallait ajouter un amplificateur. Quand le modèle n'est pas imposé, une fiche générique pertinente reste désormais parmi les deux candidats du rôle : la liaison impossible se corrige sans interroger l'utilisateur.

## Version 0.5.33

Correctif du 15 novembre 2026, signalé par Hervé sur un portable de 32 Go : le choix du Qwen3 14B affichait à tort « mémoire inférieure au repère conseillé ». Windows rapporte la mémoire utilisable (31,2 Go, la part réservée au matériel et au circuit graphique intégré n'est pas comptée) et l'application la comparait au repère de 32 Go. La mémoire installée est maintenant déduite en arrondissant au multiple de 2 Go supérieur ; l'affichage (« Mémoire installée : 32 Go »), l'avertissement et le modèle proposé par défaut utilisent ce même chiffre. Un vrai manque (15,4 Go pour un repère de 32 Go) reste signalé.

## Version 0.5.32

Correctifs du 15 novembre 2026, d'après la vérification du même jour.

- **Lancement réparé.** Depuis le 11 novembre (option `freezePrototype` de Tauri), l'application de bureau tournait sans fenêtre : la dépendance d3-color du canevas plantait au chargement et l'interface n'affichait jamais la fenêtre, créée cachée. L'option est retirée, la partie native affiche désormais la fenêtre d'office après 8 secondes, et un test de non-régression est ajouté. **La 0.5.31 compilée ne s'ouvre pas : installer la 0.5.32.**
- **Enregistrement atomique.** Le fichier .avd est écrit dans un fichier temporaire voisin puis renommé (`src-tauri/src/atomic.rs`) : une coupure pendant l'écriture ne tronque plus le projet.
- **Collaboration LAN.** Plafond global de 30 codes erronés par 10 minutes, toutes adresses confondues, avec avertissement à l'hôte ; file d'envoi bornée par participant (256 messages et 64 Mio pour un invité) : un invité qui ne lit plus est retiré. Le protocole reste le 7.
- **Programmes externes.** llama-server et le convertisseur ODA se choisissent dans une fenêtre système ouverte par la partie native, qui mémorise les chemins approuvés ; tout autre chemin est refusé. Un chemin enregistré par une version précédente doit être choisi à nouveau, une fois.
- **IA locale.** Mention « Expérimental » (0/100 sur les 7 passes d'évaluation du Qwen3 4B) ; délai d'une réponse locale porté de 10 à 30 minutes.
- **Interface.** Finition visuelle dans la direction du cahier des charges (section 13) : échelles de jetons (espacement, rayons, typographie, focus), champs et listes unifiés, survols neutres (l'orange reste réservé à la sélection), contrastes AA dans les deux thèmes. Aucune géométrie du canevas modifiée. Les captures du manuel montrent encore l'ancien rendu.
- **CI.** L'essai du modèle d'IA réel quitte les contrôles bloquants (`.github/workflows/local-ai.yml`, lancement manuel ou hebdomadaire) ; actions tierces épinglées par empreinte ; plus de double exécution push et pull request.
- **Dépendances et tests.** uuid forcé en 11.1.1 (alerte GHSA-w5hq-g745-h8pq levée) ; 40 tests de comportement ajoutés pour l'interface.

Contrôles : lint, types, 598 tests généraux, compilation, 58 tests Rust et clippy réussis. La fenêtre de choix native sous Windows et le test de disposition des fenêtres ne sont vérifiables que par la CI du commit publié.

Reste ouvert : signature des installeurs (certificats payants), choix du modèle local par défaut, poids du fichier principal de l'interface (5,4 Mo, dominé par la bibliothèque d'équipements).

## Version 0.5.31

Collaboration LAN chiffrée (protocole 7, 11 novembre 2026) : échange de clé protégé par le code, qui ne circule plus, puis chiffrement authentifié de chaque message. **Installer la 0.5.31 sur tous les postes** ; les versions précédentes sont refusées avant tout échange. Détails dans [collaboration.md](collaboration.md).

## Version 0.5.30

Chaque métier inclut automatiquement l'édition du calque et du matériel Réseau, y compris la configuration des switches. Réseau seul ne donne pas accès aux métiers Audio, Image, Lumière ou Électrique. L'hôte peut cocher **Droits complets** par invité : celui-ci peut modifier tout le projet, y compris depuis Général, les feuilles, les baies et les paramètres communs. Le retrait rétablit ses métiers précédents. Seul l'hôte administre la session et les attributions ; avant son démarrage, tous les invités restent en lecture seule.

La case Réseau indique son attribution implicite ; les attributions explicites sont conservées. Droits complets est distinct des cinq métiers, désactive leurs cases sans les effacer et reste révocable pour un utilisateur déconnecté. Les gardes locaux, la validation chez l'hôte, l'historique et la fenêtre Infos suivent cette règle.

Contrôles : trois attentes en échec avant correction, puis 73 tests ciblés sur neuf fichiers et **523 tests généraux réussis, six essais IA réelle ignorés**. Types et compilation réussis ; lint sans erreur avec quatre avertissements historiques. Revue indépendante et contrôle du principal sans défaut du delta restant. Manuel HTML/PDF régénéré. **Protocole LAN 6 : installer la 0.5.30 sur tous les postes.** Aucun fichier d'équipement ou format .avd modifié. Les contrôles natifs et installateurs doivent être confirmés par la CI du commit publié ; le LAN physique reste à retester. [Périmètre et preuves](developpement/collaboration-droits-simplifies-2026-11-06.md).

## Version précédente — 0.5.29

Les droits collaboratifs suivent les métiers attribués à l’invité, indépendamment du filtre affiché ; Général reste en lecture seule. Le métier Audio peut renseigner l’interface réseau de sa console et la raccorder à une prise libre d’un switch partagé, sans pouvoir modifier les paramètres de ce switch ni les interfaces Image d’autres appareils. Les ports Audio d’une caméra restent modifiables sans ouvrir ses propriétés Vidéo.

Trois refus sont reproduits puis corrigés : suppression d’un appareil mixte non relié, liaison Dante vers un switch et ajout d’une prise en mode Expert Image. Les suppressions touchant une liaison protégée restent atomiquement refusées. L’annulation et le rétablissement vérifient les droits actuels avant tout envoi, y compris après retrait d’une attribution. Les motifs de refus indiquent l’appareil ou la prise concernés.

Contrôles : 57 tests ciblés sur les droits, les sessions et les interfaces, puis 516 tests généraux réussis ; 6 essais IA réelle ignorés. Types et compilation réussis ; lint sans erreur, avec les quatre avertissements historiques. Une revue indépendante a contrôlé les règles et les interfaces ; son observation sur le motif d’une infobulle est corrigée et vérifiée séparément. Manuel HTML/PDF régénéré. Le protocole LAN passe à **5** : tous les postes doivent utiliser la 0.5.29. Aucun équipement du catalogue n’est modifié. Les contrôles Rust/Tauri passent par la CI du commit publié ; la séance sur le LAN de l’établissement reste à retester. [Périmètre et preuves](developpement/collaboration-metiers-2026-11-05.md).

## Version précédente — 0.5.28

L’hôte choisit les calques de chaque invité par cases à cocher. Un invité peut modifier plusieurs calques et plusieurs invités peuvent travailler sur un même calque. Le retrait est individuel, y compris pour un poste déconnecté ; les autres droits sont conservés. La vue générale reste en lecture seule pour les invités et l’hôte garde tous les droits. Les anciennes réservations uniques restent lisibles lors d’une reprise.

Les droits, le démarrage de session et leur retrait sont transmis à la fenêtre Infos détachée. Les propositions reçues restent contrôlées chez l’hôte et un invité ne peut pas modifier les attributions. Le protocole LAN passe à **4** : mettre à jour tous les postes avant de tester, notamment les Mac encore en 0.5.26.

Contrôles locaux : défaut reproduit avant correction, 43 tests ciblés puis **504 tests réussis, 6 essais IA réelle ignorés**, types et compilation réussis ; lint sans erreur avec quatre avertissements historiques. Le manuel HTML/PDF est régénéré. Les simulations couvrent trois instances, les modifications simultanées, l’annulation individuelle, la reconnexion et le retrait sélectif. Rust/Tauri et le LAN physique ne sont pas testés localement ; les builds natives doivent être confirmées par la CI du commit publié. Ce changement ne modifie aucune fiche du catalogue.

## Version précédente — 0.5.27

Les 17 réponses des lots audio 04 et lumière 02 sont prises en compte : 15 fiches distinctes créées, 6 fiches précisées, 11 doublons génériques ou combinés écartés du catalogue actif et 6 fiches canoniques réutilisées sans modification. Les anciens projets gardent leurs appareils et leurs ports. Les variantes non documentées restent Communauté ; aucune nouvelle promotion Vérifié.

La bibliothèque active compte **1 650 modèles réels : 741 Vérifié et 909 Communauté**, plus 30 génériques. La séparation augmente le nombre de fiches à compléter. Les références SX/SX2, Korrigan/Super Korrigan, Victor, Arcaline, MFW, Gio et SmartPack portable 6/12 sont distinctes ; le ME 80 est limité à sa capsule. Aramis reste HMI 2 500 W lampe, sans consommation système déduite. Voir le [bilan et les limites](inventaire/retours-audio04-lumiere02-2026-11-04.md).

La recherche de 40 références du 4 novembre est partielle : ces choix de variantes ne valident pas globalement les caractéristiques des deux lots. Les anciens lots audio 03, vidéo pro 01 et lumière pro 01 restent en attente. Les réponses déjà appliquées et les anciens lots ne doivent pas être rejoués. Contrôles de la 0.5.27 réussis : 28 tests ciblés, 498 tests généraux, types et compilation ; lint sans erreur avec quatre avertissements historiques. Six essais IA réelle ignorés ne comptent pas comme réussis. Builds natives à confirmer dans la CI, essais matériels non effectués.

## Version précédente — 0.5.26

Les 21 décisions du tableau de périmètre sont appliquées : **16 retraits et 5 conservations** (les deux GoPro et les trois références Panasonic GH4/GH5). Aucun cas de ce tableau ne reste à trancher. Les 2 156 fichiers de modèles et les appareils/ports des anciens projets sont conservés ; aucun statut technique n’est promu par ce choix de périmètre.

Bibliothèque active : **1 646 modèles réels**, dont **741 Vérifié et 905 Communauté**, plus 30 génériques. Les 32 retraits initiaux et les 16 retraits utilisateur portent le total à 48. Le relevé des champs est recalculé : 459 connectiques explicitement à documenter. Voir le [bilan des décisions](inventaire/retours-tri-av-professionnel-2026-10-31.md).

Les lots techniques audio 03, vidéo pro 01 et lumière pro 01 attendent leurs réponses spécifiques. Leurs caractéristiques ne sont pas validées par ce tableau de périmètre. Aucune nouvelle recherche n’est lancée ; les anciennes révisions 533/156/822 et le D5000 ne sont pas rejoués. Contrôles finaux réussis : 490 tests, types et compilation ; lint sans erreur avec quatre avertissements historiques. Six essais IA réels sont ignorés localement. Les nouvelles builds restent à confirmer dans la CI ; la réserve IA macOS antérieure reste indépendante.

## Version précédente — 0.5.25

La bibliothèque est recentrée sur l’audiovisuel professionnel : 32 retraits appliqués sur les catégories DJ/CD, certains appareils vidéo grand public et accessoires sans appareil autonome. Le nouvel ordre retire les mixettes et platines DJ même professionnelles ; le Xone:92 n’est donc plus conservé malgré la décision antérieure. Les 21 cas mixtes restent présents en attente du tableau utilisateur. Les 2 156 fichiers source et les équipements déjà enregistrés dans les projets sont préservés.

Après tri : 1 662 modèles réels, dont 741 Vérifié et 921 Communauté, plus 30 génériques. Le relevé des champs manquants couvre toutes les références conservées ; il ne constitue pas une vérification technique complète. 471 fiches indiquent encore une connectique à documenter. Deux agents ont examiné vingt références vidéo et vingt lumière en priorité à partir des notices locales ; le lot audio03 déjà préparé n’est pas repris. Les propositions techniques attendent la validation de leurs tableaux avant intégration. Voir le [bilan et les limites](inventaire/tri-av-professionnel-2026-10-31.md).

Le test catalogue a été vérifié en échec avant les exclusions, puis vingt cas catalogue ont réussi. Contrôles globaux réussis : 490 tests, types et compilation ; lint sans erreur et quatre avertissements historiques. Six essais IA réels restent ignorés localement. Les nouvelles builds restent à constater dans la CI. La réserve IA macOS de la 0.5.24 reste distincte ; aucun changement du moteur IA n’est fait dans ce lot.


## Version précédente — 0.5.24

Clôture du suivi du 31 octobre : le commit bc7d38e1fe1bd3d2bfda628158dcd7821bbb0386 est publié, la CI de PR et les contrôles Windows sont réussis. Les deux installateurs sont disponibles. Réserve IA macOS : 4 essais sur 6 réussis, 2 délais dépassés (conférence et configuration), cause de lenteur encore inconnue. Aucun rerun sans preuve transitoire et aucun allongement de délai ; suivi périodique supprimé à la clôture pour éviter des vérifications répétitives. Bilan publié dans la description de PR et consigné localement.

Le développement est organisé en équipe : un principal attribue des tâches bornées, choisit le modèle selon leur difficulté, relit les changements et contrôle leur intégration. Les vérifications courantes utilisent un agent économique ; les corrections IA emploient un modèle généraliste plus capable. Les responsabilités, preuves et limites de relance sont conservées dans le [guide de l'équipe](developpement/equipe-agents.md) et son tableau de travail. Un suivi local reprend la campagne toutes les heures et s'arrête quand elle est terminée ou ne contient plus que des décisions à soumettre au bilan final.

Deux erreurs d'intention de l'assistant sont corrigées : une explication ou une interdiction explicite ne déclenche plus la réorganisation locale du schéma ; l'abandon explicite d'une demande ne réutilise plus son ancienne clarification. Les commandes positives et la reprise normale d'une réponse restent contrôlées. Neuf régressions ont échoué avant correction, puis les 38 tests ciblés ont réussi. Le contrôle intégré final a réussi : 489 tests, types et compilation ; lint sans erreur avec quatre avertissements historiques. Six essais IA réels restent ignorés localement. Les builds de ce nouveau commit sont suivis dans le [bilan de campagne](developpement/bilan-2026-10-31.md).

La CI de la base 0.5.23 a réussi ses contrôles courants, natifs Windows, installation Windows et IA réelle Windows. Le banc réel macOS a atteint son plafond cumulé de 45 minutes après chargement du moteur : la lenteur est démontrée, sa cause matérielle ne l'est pas. La réussite de toutes ses assertions reste à établir ; aucun délai n'est augmenté arbitrairement. Le prochain run doit être suivi sur le commit corrigé.

Aucune fiche du lot audio 03 n'est appliquée : son tableau préparé attend les réponses utilisateur. La bibliothèque et les décisions des lots antérieurs restent identiques à la 0.5.23. Formation, tablette, distribution officielle et stock daté restent en attente ; la PR demeure en brouillon.

## Version précédente — 0.5.23

Les vingt décisions du lot audio 02 sont appliquées : douze équipements retirés du catalogue général, huit conservés et validés par l’utilisateur. L’instruction explicite ultérieure valide le D5000 : cordon secteur captif avec fiche de type C déclaré, prises de pédalier omises, quatre jacks audio conservés. Les puissances Midas 75/95/120 W et QSC 42 W sont documentées ; le poids QSC 2,98 kg est retenu sur choix utilisateur avec contradiction livres/kg signalée. Le XTA précise la commutation AES sur les mêmes XLR. Les réserves mécaniques restent techniques et ne remettent pas les décisions utilisateur en attente.

Bibliothèque active : 749 Vérifié, 945 Communauté et 30 génériques ; 722 références du chantier initial restent non examinées. Les anciens projets gardent leurs appareils et ports. [Décisions, sources et réserves](inventaire/retours-lot-audio-02-2026-10-29.md). Validation locale : 479 tests réussis, 6 ignorés ; types et compilation réussis, lint 0 erreur / 4 avertissements préexistants. Installateurs et essais natifs à confirmer dans GitHub Actions. Aucun nouveau lot lancé ; chaque prochain lot sera présenté dans son tableau avant validation finale.

## Version précédente — 0.5.22

Le sélecteur d’affichage devient **Câbles / Multi**, avec l’infobulle « Mode d'affichage des liaisons ». Le premier mode conserve les liaisons séparées, le second regroupe les liaisons déjà affectées aux multipaires ; les préférences existantes gardent leur sens. Le manuel et la traduction anglaise suivent ce renommage.

À la demande de l’utilisateur, chaque lot documentaire doit être présenté dans un tableau interactif avant validation finale. Le contrôle documentaire du lot audio 02 est publié, mais sa validation utilisateur est **en attente** du tableau de vingt lignes fourni dans la conversation. Les 8 statuts techniques Vérifié / 12 Communauté ne constituent pas un accord utilisateur. Les réponses partielles ne valident pas les lignes absentes. Voir la [règle de vérification par lots](inventaire/methode-verification-par-lots.md) et le [lot audio 02](inventaire/lot-audio-02-2026-10-29.md). Aucun nouveau lot lancé. Contrôles ciblés : traductions synchronisées, clés de préférences conservées, saisie/restauration/envoi du tableau et transmission partielle validés. Manuel HTML/PDF régénéré (22 chapitres, 10 captures) ; compilation réussie. Les installateurs et le survol dans l’application native restent à confirmer après publication.

## Version précédente — 0.5.21

Deuxième lot audio borné : 20 fiches examinées avec un seul agent, 8 passent Vérifié et 12 restent Communauté avec réserves explicites. Les prises USB, générations Pioneer, entrées TouchMix-16, sorties et niveaux audio, poids nets et budgets documentés sont corrigés. Bibliothèque active : 753 Vérifié, 953 Communauté et 30 génériques. Le chantier initial totalise 498 fiches examinées ; 722 restent non examinées. [Bilan, sources et données encore manquantes](inventaire/lot-audio-02-2026-10-29.md). Aucun troisième lot lancé. Validation locale : 479 tests réussis, 6 ignorés ; types et compilation réussis, lint sans erreur (quatre avertissements préexistants). Installateurs et essais natifs à confirmer dans la CI.

## Version précédente — 0.5.20

Les neuf compléments du 29 octobre sont intégrés : puissances choisies pour les budgets, poids Attero et profondeurs Distressor/Lexicon renseignés, avec origine publiée/déclarée/calculée et réserves explicites. Les six retraits précédents restent appliqués ; les anciennes réponses ne sont pas rejouées. Bibliothèque active : 745 Vérifié, 961 Communauté et 30 génériques. Quatre fiches repassent Communauté à cause de valeurs actives encore déclaratives ou contradictoires. [Détail des compléments, sources et limites](inventaire/complements-lot-audio-01-2026-10-29.md). Aucun nouveau lot lancé ; 742 références non examinées restent en attente. Validation locale : 479 tests réussis, 6 ignorés ; types et compilation réussis, lint sans erreur (quatre avertissements préexistants). Installateurs et essais natifs à confirmer après publication.

## Version précédente — 0.5.19

Les vingt réponses utilisateur au lot audio 01 sont traitées : six équipements retirés de la bibliothèque générale, quatorze conservés, onze fiches corrigées ou annotées. Les projets enregistrés gardent leurs équipements et leur patch. Le SEL110-2 et le PCM96SUR-A DB25/FireWire sont maintenant identifiés ; les valeurs déclarées sans justificatif et les contradictions de notices restent explicites. Bibliothèque active : 749 Vérifié, 957 Communauté et 30 génériques. Aucun nouveau lot lancé ; 742 références non examinées restent en attente. [Décisions, corrections et réserves](inventaire/retours-lot-audio-01-2026-10-28.md). Validation locale : 479 tests validés (460 hors catalogue, 19 catalogue), 6 ignorés ; types et compilation réussis, lint sans erreur (quatre avertissements préexistants). Installateurs et essais natifs à confirmer après publication.

## Version précédente — 0.5.18

Un lot limité de 20 fiches audio est examiné avec un seul agent et priorité aux notices locales : 12 passent en Vérifié, 8 restent Communauté avec réserves explicites. Bibliothèque active : 752 Vérifié, 960 Communauté et 30 génériques. Les copies de sorties, cartes optionnelles, puissances en VA et poids de transport sont distingués. Les 742 références encore non examinées restent en attente ; aucun second lot n’est lancé. [Bilan, sources et réserves du lot](inventaire/lot-audio-01-2026-10-28.md). Validation locale : 479 tests réussis, 6 ignorés ; types et compilation réussis, lint sans erreur (quatre avertissements préexistants). Les nouveaux installateurs et essais natifs restent à confirmer dans la CI.

## Version précédente — 0.5.17

Le lot de recherche déjà réalisé est contrôlé pour publication : 458 fiches enrichies, 740 Vérifié et 972 Communauté dans la bibliothèque active, plus 30 génériques. Quarante statuts provisoires sont conservés en Communauté quand une prise ou le fabricant reste incertain. Les 762 références non examinées restent en attente ; aucune nouvelle recherche n’est lancée. [Bilan, sources et réserves](inventaire/recherche-equipements-2026-10-28.md). Validation locale : 479 tests réussis, types et compilation réussis, lint sans erreur (quatre avertissements préexistants). Les installateurs et essais natifs de cette version restent à confirmer dans la CI.

## Version précédente — 0.5.16

Le banc Qwen3 4B de la 0.5.15 a réussi ses six essais réels sous Windows et ses six essais sous macOS : réorganisation de l’existant, clarification, configuration et construction des scénarios de recette. Cela ne garantit pas toutes les formulations. 476 tests locaux réussis pour cette correction. [Détail IA](ia-correctifs-0.5.15.md).

Le contrôle natif Windows attend maintenant la fin de l’animation de restauration avant de vérifier la géométrie, avec le même délai maximal et la même tolérance. Il a échoué auparavant sur une lecture transitoire ; aucun changement de la mémorisation des fenêtres de l’application n’est introduit. Le nouveau passage de ce contrôle et les builds 0.5.16 restent à confirmer sur GitHub.

La recherche documentaire ajoute seize fiches Vérifié et documente cinq réserves supplémentaires. Les sorties manquantes, les poids et les variantes sont corrigés à partir des manuels lus ; l’AT831b seul reprend sa prise TA3F et non le XLR de son module AT8531. Bibliothèque active : 492 Vérifié, 1 220 Communauté, 30 génériques. Le journal distingue les documents lus des références non examinées ; la vérification globale reste inachevée. [Suivi documentaire](inventaire/suite-manualslib-2026-10-26.md).

## Version précédente — 0.5.15

Le diagnostic du nombre de câbles explicite la différence entre quantité d’appareils et câbles par paire. Le lot Midas corrige la PRO1 (passée Vérifié), le DL351 et la HD96 ; les divergences de version restent documentées.

## Version précédente — 0.5.13

Le tri exclut désormais les ensembles de plusieurs appareils, même fabricant : 78 ensembles et deux accessoires sont écartés ; 30 fiches deviennent explicitement unitaires. 1712 références constructeur et 30 génériques restent disponibles. Les anciens projets conservent les appareils déjà placés. [Détail et recherche de manuels en cours](inventaire/bibliotheque-unitaire-2026-10-26.md).

Quatre fiches Shure sont vérifiées après consultation de leur documentation. Les autres liens documentaires ajoutés n’impliquent pas une vérification technique complète. La recherche reste inachevée et distingue les documents retrouvés, les accès à confirmer et les références non encore examinées.

Le [cahier des charges IA](cahier-des-charges-ia.md) analyse le défaut de mise en page de l’existant et définit les actions à ajouter, la clarification, les connaissances et la recette. 25 scénarios initiaux sont enregistrés. Les nouvelles actions IA ne sont pas encore codées : le problème de la capture reste ouvert.

## Version précédente — 0.5.12

Le template Concert enregistre les sorties ligne de console en stéréo. Les 2 156 fiches ont été revues pour le périmètre et le classement ; le relevé de chaque décision est conservé dans [l’audit de bibliothèque](inventaire/audit-bibliotheque-0.5.12.md). Écrans de projection, optiques et effets sont conservés. Les valeurs et connectiques non établies restent à documenter.

Les retours C01 corrigent l’accueil après installation IA, l’avertissement de dossier homonyme, le zoom/cadrage local par feuille, Fermer le projet et Reprendre le dernier projet après abandon de la récupération. La fermeture conserve la protection des modifications et ne remplace pas le dernier récent par un canevas vide.

## Version précédente — 0.5.11

La 0.5.11 ajoute un parcours général : analyse du besoin (rôles, quantités, contraintes, hypothèses, trois questions au maximum), recherche groupée dans le catalogue puis câblage des rôles sur des prises libres et compatibles. Les parcours rapides SDI et M7CL/01V96 sont conservés. Le plan interdit la perte silencieuse de ses quantités et les références exactes reconnues sont contrôlées. Les contraintes sont conservées en note ; les affectations internes des autres architectures restent à vérifier. Aucune couverture universelle n’est annoncée.

Les propositions sont placées dans les pages imprimables, avec choix de formats plus grands avant Appliquer ; le format et les ajouts s’annulent ensemble. Les notes sont réparties après les équipements. La largeur estimée des blocs repliés tient compte des deux colonnes de prises et du résumé des ports libres. Mon entreprise est séparé de la Bibliothèque générale, avec des doublons admis entre espaces. L’import accepte une quantité totale déclarée, modifiable localement ; ce total n’est pas une disponibilité datée. Les alertes de parc sont partagées entre ajouts manuels et aperçus IA. Le choix du catalogue IA peut interdire les ajouts externes. Les connecteurs Booqable/ERP, les dates et les réservations restent une étape ultérieure.

La 0.5.10 reprend l’organisation de la capture de référence : menus et titre du projet sur la première ligne, huit vues avec icônes et libellés sur la deuxième. Le nom du projet est centré et les raccourcis restent personnalisables à droite. La navigation quitte la barre du bas, qui conserve les compteurs et l’état d’enregistrement. Mode présentation et fenêtre Infos gardent leur rôle. La disposition est vérifiée à 1920, 1440 et 1024 pixels, avec navigation, raccourcis et thème clair/sombre. Le manuel et sa capture de repérage sont actualisés. Le test d’installation lit les champs Windows par WM_GETTEXT avec délai borné ; GetWindowText renvoyait un texte vide pour un champ rempli après sa création.

La 0.5.9 propose les deux portées d’installation Windows : compte courant (sélection initiale) et tous les utilisateurs (Programmes, droits administrateur). L’emplacement existant est retrouvé à la mise à jour et le paramètre de déploiement /D reste respecté. Les modèles IA gardent leur propre dossier dans le profil utilisateur, choisi séparément ; une installation pour tous partage le logiciel et son moteur, pas automatiquement les modèles ni les réglages de chaque compte. La désinstallation cible la bonne copie, même si une installation personnelle et une installation partagée coexistent.

La 0.5.8 corrige l’activation de l’IA locale : le moteur démarrait, mais le test de configuration pouvait rappeler des outils jusqu’à sa limite de quatre étapes. Un seul appel explicite à check_project sur un projet fictif suffit maintenant, sans attendre une conclusion libre du modèle. Ce test est exécuté avec le vrai modèle en français et en anglais dans le banc de validation. Les trois parcours de configuration partagent le même diagnostic, avec la cause précise au lieu d’un message générique de téléchargement.

La 0.5.7 ajoute un premier parcours de cahier des charges métier : interview et duo live sur M7CL-48ES/01V96. Le modèle identifie les références et les quantités ; un moteur déterministe prépare les prises, les six mixages, les exclusions et les notes de réglage dans trois zones. Les machines, la guitare/ampli, les casques et la fonction vidéo utilisent des blocs génériques explicitement annoncés ; les entrées à plusieurs modes gardent une seule prise physique. Les choix facultatifs non imposés ne sont pas exposés au petit modèle. Les fiches 01V96, SB168-ES, HA8000 et DR-40 sont documentées et vérifiées ; la M7CL-48ES est complétée. Ce parcours est limité à cette architecture et ne configure aucun appareil. Les autres cahiers des charges restent à prendre en charge progressivement.

La 0.5.6 reconnaît les demandes naturelles de plateau et les verbes accentués (« reliées »), ainsi qu’un mélangeur désigné directement par son nom. Le plateau SDI peut être vidéo seul, sans console ajoutée implicitement. Une génération ne peut plus réussir avec une simple annonce sans proposition. Quand une fiche demandée n’a pas de connectique documentée, une seule requête compacte exige au maximum trois questions ciblées ; les précisions conservent la demande initiale. Aucun port constructeur n’est inventé pour contourner une fiche incomplète.

La 0.5.5 précharge les références courtes citées dans une question, sans exiger la marque, et distingue les niveaux des entrées et des sorties audio du format physique des connecteurs. Les outils exposent un résumé des niveaux analogiques sur toutes les prises, indépendamment de la pagination. Les recherches tolèrent les séparateurs CL5 / CL-5 / CL 5 ; les variantes restent à préciser. La fiche CL5 était déjà correcte (+4 dBu sur les sorties XLR) : aucun niveau constructeur n’a été modifié par supposition.

La 0.5.4 reconnaît également les alias de modèles importés avec une colonne fabricant, en contrôlant la marque pour éviter les rapprochements erronés.

La 0.5.3 regroupe les commandes dans cinq menus et permet de choisir et d’ordonner les raccourcis dans les préférences Interface. L’import CSV/Excel propose un aperçu, les colonnes marque/modèle, le tri des lignes et les familles ; il enregistre les modèles sur le poste, sans publier de stock ou de prix. Une référence connue reprend sa fiche ; les autres restent sans prises et « à documenter ». Aucun catalogue en ligne n’est parcouru automatiquement.

L’assistant propose désormais un synoptique complet en une opération annulable et vérifie les quantités demandées. Pour le plateau TV SDI standard, le logiciel choisit les vrais ports des références retenues, avec des entrées SDI distinctes et un mix audio stéréo XLR ; aucune prise n’est inventée. Les affectations internes des appareils restent à configurer. Le contexte fourni au petit modèle est réduit pour cette opération. Le manuel comprend dix captures annotées, dont les préférences et l’import de catalogue.

La 0.5.1 rend l’IA accessible : bouton Assistant IA grisé avant activation, onglet dans les paramètres, option dans l’installeur Windows et choix du dossier des modèles. Les API externes sont configurables avec accord d’envoi des données, clé dans le trousseau et test des outils sur un projet fictif. La 0.5.0 avait ajouté le moteur llama.cpp embarqué sur Windows/macOS, les modèles Qwen3 4B/8B téléchargés sur demande avec reprise et contrôle SHA-256, la recherche dans le manuel et la validation humaine des ajouts. Voir [le fonctionnement et les limites](ia-locale.md).

La 0.4.3 ajoute huit captures réelles annotées au manuel hors ligne HTML/PDF. Au premier lancement, la fenêtre principale est maximisée ; les ouvertures suivantes reprennent la disposition locale, y compris Infos lorsqu'elle était ouverte et que les écrans nécessaires sont disponibles. Les positions sont ramenées dans la zone de travail si un écran a été débranché.

Depuis 0.4.1, la présentation repliée des prises est mémorisée par équipement, partagée et annulable. La 0.4.2 ajoute l'import draw.io brut/compressé, l'import partiel Visio VSDX, l'export draw.io et la conversion DWG locale facultative par ODA File Converter installé et choisi sur le poste. Voir les [limites des échanges](echanges-0.4.2.md). Le [manuel complet](manuel-utilisateur.md), en HTML et PDF, est intégré hors ligne.

Les baies, le plan d'implantation métrique, l'import/export DXF, les listes Excel et le réimport de patch, les vues réseau/électrique/intercom/synchronisation et le réglage des câbles sur blocs pivotés sont codés. Voir le [guide des vues et échanges](vues-et-echanges-0.4.0.md) pour leurs fonctions et limites. Le protocole LAN est passé à 3 : installer la même version sur tous les postes.

Le catalogue contient 2 156 modèles réels et 30 génériques : 474 fiches vérifiées et 1 682 fiches Communauté. La 0.5.2 avait ajouté le TriCaster 2 Elite ; la 0.5.3 ajoute 108 références après le tri de l’inventaire fourni (7 vérifiées et 101 à documenter, sans connectique supposée). Les ordinateurs, logiciels, câbles, structure, supports, consommables, batteries/chargeurs, appareils de mesure et panneaux de brassage ont été exclus de cet ajout. La 0.5.4 complète ce lot avec les CCU HXCU-FB70/HXCU-TX70 et les Scarlett 2i2 de 2e/4e générations, soit 112 ajouts au total dont 11 vérifiés et 101 à documenter. La Scarlett 2i2 de 3e génération existante garde son identifiant. Le Kino Flo à quatre tubes non identifié est écarté à la demande de l’utilisateur ; les trois désignations en attente de ce relevé sont donc résolues. L'intégralité du catalogue français Novelty hors Structure est référencée, avec les variantes et synonymes regroupés ; l'ajout d'une référence ne vérifie pas ses caractéristiques.

Prochaines validations : fichiers draw.io/Visio et DWG de production avec ODA installé, DXF réels, patch Excel, budgets saisis avec les fiches constructeur, export papier à l'échelle, collaboration et dialogues natifs sur Windows/macOS. Le contrôle manuel à deux écrans reste à faire lorsqu'un second écran sera disponible. Décision du 20 octobre : mode formation, distribution officielle avec certificats et portage tablette en attente pour la première version ; le manuel remplace le lot formation. Le cloud des projets reste en attente. Les API IA externes sont configurables ; aucun compte payant n’a été utilisé dans nos essais. Pas de lecteur DWG autonome embarqué ; pas d'export Visio natif.

Les sections suivantes conservent l'historique antérieur ; leurs décomptes et anciennes listes de tâches ne décrivent pas la version actuelle.

## Historique au 2026-10-09

## Fait

**Application**
- Synoptique complet (lots 1 et 2) : bibliothèque, liaisons typées, règles, multipaires, groupes, pages, PDF multi-planches, fusion.
- Bibliothèque en menus dépliables : Audio, Image, Lumière, Réseau, Distribution, Divers, puis sous-menus par famille.
- Tracé automatique des liaisons (contournement des blocs, voies écartées, étiquettes sans chevauchement), bouton « Tracé auto ».
- Nouveaux signaux : Radiofréquence (câbles d'antenne, code ANT) et DMX (code DMX).
- Assistant IA (lot 6) : 1re partie faite puis **mise en attente** (décision du 2026-09-25) ; voir `cahier-des-charges.md` § 12.7.
- Installateur Windows de test : un commit dont le message contient `[build]` le construit (onglet Actions, artefact
  « AV-Diagram-windows »). Les étiquettes `v*` ne peuvent pas être poussées depuis la session cloud.

**Bibliothèque** : 133 fiches au total, dont, ajoutées le 2026-09-25 à partir des documents constructeurs :
- L-Acoustics (28) : K2, K3, Kara II, Kiva II, L2, A10/A15 Focus et Wide, X8, X12, X15 HiQ, 5XT, Syva (+ Low, Sub), Soka,
  KS28, KS21, SB18, SB15m, SB10i, LA4X, LA12X, LA7.16, LA2Xi, P1, LS10.
- Yamaha (19) : CL5, CL3, CL1, QL5, QL1, Rio3224-D2, Rio1608-D2, XMV (8 versions), PC412-D/DI, PC406-D/DI.
- Shure (21) : AD4D, AD4Q, AD1, AD2, AD3, ADX1M, UA845UWB, P10T, P10R+, P9T, P9RA+, SLXD1, SLXD2, SLXD4D (Communauté),
  AXT600, AD600, AD610, Beta 57A, Beta 58A, Beta 87A, KSM9.
- Avid C|24 complétée (poids et consommation : communauté Avid), MTRX Studio corrigée (pédale sur jack 6,35).

**Bibliothèque, ajouts du 2026-09-26** :
- Blackmagic Design (20), Yamaha DM7 / DM3 / TF / M7CL / 01V96i (11), DiGiCo SD10 et SD-Rack (2).
- Micros : Sennheiser e 604, e 825-S, e 835, e 845, e 845-S, e 904, e 906, e 935, MD 441 U ; DPA 4060, 4061, 4066,
  4080, 4088, 4099 CORE+, 4466, 4488 (connecteur selon version : MicroLock, TA4F, LEMO, mini-jack) ;
  Shure Beta 56A, Beta 98A, Beta 98AMP, KSM137 ; AKG C214, C451 B, C414 XLS / XLII, C1000 S, C430 ;
  Audix i5, D2, D4, D6, OM7 ; Audio-Technica AT8035, AT8015 ; Electro-Voice RE20, RE27N/D (connecteur non précisé).
- DI Radial : J48, JDI, ProD2, ProAV1, JPC (Communauté), Twin-Iso, HotShot DM1.
- Intercom Green-GO : MCX, MCXD, BPX, WBPX, WAA, Interface X, RDX.
- Réseau : Swisson XES-8G, Luminex GigaCore 20t (avec et sans PoE++), Netgear GS516UP, GS108.
- Lumière : nouvelles familles Projecteurs, Contrôle lumière, Distribution DMX et pictogramme projecteur.
  Robe (17 : BMFL Blade / FollowSpot LT / WashBeam, MegaPointe, Pointe, iFORTE LTX, iFORTE Fresnel, FORTE, ESPRITE,
  MiniMe, Tarrantula, Spiider, Spikie, iBOLT, LEDBeam 150, PATT 2013, ONEPATT) ; Ayrton Rivale Profile, Ghibli,
  MagicBlade-R ; MA Lighting (12 : grandMA3 full-size / light / compact XT, processing units M / L / XL, grandMA2
  full-size / light / ultra-light, NPU, onPC command wing, dot2 XL-F) ; Luminex LumiNode 12 / 4 / 2 ; Swisson XPD-28.
- Lumière (suite) : ARRI SkyPanel S30-C / S60-C / S360-C, L5-C / L7-C / L10-C ; GLP JDC Line 1000 / 500, JDC1 ;
  Astera AX1, AX2 (50 et 100), AX3, AX5, AX9, Hyperion, Titan Tube, NYX Bulb, PixelBrick, PowerBox 2x86 W, Titan PowerBox ;
  Elation Proteus Maximus / Hybrid, KL Panel / XL, TVL2000 II, DTW Blinder 700 IP, KL Fresnel 6 CW ;
  SGM P-2, P-5, P-6, P-10, Q-7 POI, Q-10 POI, G-Spot POI ; Chauvet COLORado 2-Quad Zoom, Ovation Rêve E-3 / F-3 IP,
  WELL Fit ; ETC Source Four LED Series 2 Lustr.
- Image : Kiloview N50 / N60 ; AJA Ki Pro Ultra 12G, Ki Pro Rack, 3G-AMA, HD10AMA ; Roland V-160HD ;
  NovaStar MCTRL660, MCTRL4K, VX6s, VX1000.
- Connecteurs ajoutés : MicroDot, MicroLock (DPA), Mini-USB, Seetronic Powerkon IP65.

**Synoptique, 2026-10-08** :
- Rotation des équipements par quart de tour (R / Maj+R), tracé des liaisons adapté (ports en haut et en bas).
- Calques par domaine (Audio, Image, Lumière, Réseau, Électrique), propres à chaque poste ; rappels de
  connexions entre domaines (ex. entrées audio d'une caméra), à prendre en compte ou à ignorer.
- Collaboration en temps réel : proposition dans `collaboration.md` (session sur le réseau local), en attente de validation.

**Bibliothèque, ajouts du 2026-10-08** (352 fiches au total) :
- Écrans Samsung sous les références du catalogue Novelty (décision du 2026-10-08) : DB55, DB48, DB40, DB32, DB22, DB10,
  DM75, DM32, ME95, ME75, ME32, ED75E, UE55, UE46, QB75H (Communauté, génération Samsung indiquée sur la fiche), QM98F (Vérifié).
- Écrans LG : 75UH5F-H, 55UH5F-H, 43UH5F-H, 55SM5KE, 43SM5KE (Vérifié) ; 98UH5E, 32SM5J, 75UM3DG-H (Communauté).
- Panasonic : AW-UE150, AW-UE100, AW-HE130, AV-HS6000 (AV-HS60U2 + AV-HS60C2), AV-HS410, TH-43/55/65/75/86EQ2W.
- Datapath Fx4 (sorties HDMI), Epson EB-PU2220B, SWIT M-1073H, Kramer VS-311H / VS-41H / VM-4HDCPxl, NovaStar MCTRL R5.
- Allen & Heath SQ-5 (Vérifié), Xone:92 (Communauté, d'après le manuel Mk2).
- Outils : l'empreinte de l'autorité du proxy est recalculée à chaque lancement (`tools/bibliotheque/proxyca.mjs`).

**Synoptique, retours des essais Windows** (2026-10-09) :
- Démarrage : fenêtre d'accueil (nouveau projet, reprendre le dernier, ouvrir un .avd, rejoindre une session,
  8 projets récents gardés sur l'appareil). Paramètres > Enregistrement (ce poste) : dossier par défaut pour
  Enregistrer et Ouvrir, copie automatique du projet en .avd (plugin persisted-scope).
- Écran noir à la connexion corrigé (boucle de sélection) ; tracé figé après déplacement corrigé.
- Sélection : cadre au glisser dans le vide (blocs entièrement dedans, liaisons touchées) ; Maj ou Ctrl + cadre
  et Maj ou Ctrl + clic ajoutent ou retirent ; Ctrl+A ; vue déplacée à la molette, clic milieu ou Espace + glisser.
- Menu clic droit : multipaire, relier en série, tracé automatique, dupliquer, pivoter, grouper, supprimer.
- Zones : bouton « Zone » (cadre lié à une zone du projet, saisi par son titre ou ses bords, renommage à Entrée) ;
  les blocs posés dedans en prennent le code (préfixe des numéros de câble).
- Multipaire : vue Câbles en tronc commun (peigne au départ, câble épais, peigne avant les entrées), toutes
  sources confondues ; regroupement depuis la sélection.
- Relier en série : sorties des équipements sélectionnés (ordre du schéma) vers les entrées libres d'une
  destination, à partir d'une entrée choisie, multipaire proposé.
- Tracé : voies ordonnées sans croisement dans les couloirs (liaisons gauche-droite) ; poignée pour déplacer le
  segment vertical à la main.
- Liaison douteuse : fenêtre à la connexion (annuler, garder, ne plus signaler dans ce schéma) ; contrôles
  désactivés listés dans Alertes, réactivables au clic droit.
- Bibliothèque filtrée sur le calque actif (« Tout afficher » possible).
- Aligner et répartir (gauche, centres, droite, haut, bas, écarts égaux, colonne, ligne) ; croix de recherche ;
  Échap pour désélectionner ; panneaux redimensionnables (bibliothèque, inspecteur, panneau du bas).
- Mode débutant : « Pas à pas » (étapes cochées au fil du travail), « Et ensuite ? » (relier les sorties
  libres, ajouter N exemplaires), aide sur le schéma vide ; ports compatibles allumés pendant une liaison.
- Sauvegardes de sécurité tournantes (dossier Sauvegardes, délai et nombre réglables, la plus ancienne
  remplacée) ; zoom par pincement sur pavé tactile (Windows : Ctrl + molette ; macOS : gestes WebKit).
- Nouveau projet : nom, dossier (fichier .avd créé tout de suite ; Ctrl+S y enregistre, Ctrl+Maj+S :
  enregistrer sous), format de la feuille et point de départ. Mode d'export « Page ajustée » : bords de la feuille en
  pointillés discrets derrière le schéma (cartouche et légende compris), feuille centrée sur le schéma, à 100 % tant
  qu'il tient, agrandie au-delà (échelle affichée).
- Double écran : bouton de la barre du haut ; fenêtre « Infos » (inspecteur et listes), ouverte sur le
  deuxième écran s'il existe, synchronisée avec le schéma (projet, sélection, annulation, alignement).
- Limites : voies ordonnées et poignée pour les ports à gauche ou à droite seulement (blocs pivotés : tracé
  automatique classique) ; emplacement de l'enregistrement interne sous Windows à confirmer.

**Lot 3, vues liées : vue Baies (V4)** (complétée le 2026-10-18, version 0.3.0) : bouton « Baies » de la barre du bas.
- Baies 19" (hauteur 4 à 47 U, renommables), faces avant et arrière, montage par glisser-déposer depuis la liste
  « À monter » (équipements dont la hauteur en U est renseignée) ou d'une position à l'autre ; refus des
  chevauchements et des dépassements, avec message.
- Même instance que le synoptique : sélectionner un équipement dans une baie l'ouvre dans l'inspecteur ; l'inspecteur
  affiche « Hauteur (U) » et la baie de l'équipement (lien vers la vue, bouton « Retirer de la baie »).
- Bilan par baie : U occupés / libres, poids, puissance et dissipation (1 W = 3,412 BTU/h), hauteur utile en mm,
  nombre d'équipements sans poids ou puissance renseignés.
- Alertes (cahier des charges 3.1) : rackable absent des baies (désactivable par équipement), montage à revoir
  (baie raccourcie, hauteur modifiée). Baies partagées en collaboration et prises en compte par la fusion.
- Compléments V4 : export PDF vectoriel avant/arrière avec plages de U lisibles et inventaire des cartes,
  contrôle de profondeur et de charge maximale, conflits entre faces, formulaire de montage au clavier,
  cartes et slots avec ports sur l'hôte et bilans complets. Voir [baies.md](baies.md).
- Cartes et slots partagés par identifiant : ajouts concurrents dans des slots distincts conservés et
  annulation locale. Connexions aux anciennes versions refusées avant synchronisation : installer 0.3.0 partout.

**Catalogues Novelty et Audio Pro couverts à 100 %** (2026-10-08) : 813 fiches au total (458 Vérifié, 355 Communauté).
- 753 équipements distincts ; tous couverts par une fiche, sauf 26 hors périmètre (câbles, optiques, consommables)
  et 36 désignations imprécises (modèle non identifiable), listés dans `tools/bibliotheque/inventaire-traitement.csv`.
- Contrôle : `python3 tools/bibliotheque/couverture.py --reste` (doit afficher « reste : 0 »).
- Ajouts du jour : Pioneer DJ, Technics, Rane, Denon, Numark, Xone ; Taiden ; Altair ; Klark Teknik, BSS, beyerdynamic ;
  micros DPA, Schoeps, AKG, Electro-Voice, Neumann, Audio-Technica ; Lexicon, TC Electronic, Avalon ; Innovason, Bose,
  Fohhn, Clear-Com, Turbosound, Avid, Soundcraft, Bosch, QSC, RME, Tascam ; Blackmagic, Panasonic, NovaStar, Sony,
  Decimator, écrans, Ross, Barco, Folsom, Datapath, Analog Way, Kiloview, Lumantek, Teradek ; lumière (Chauvet, ETC, MA,
  SGM, Robe, Elation, W-DMX, MDG, ChamSys, GLP, Cameo, ARRI, Enttec, Luminex, LumenRadio...) ; réseau ; armoires électriques.
- Modèle : niveau de signal « Phono » (règles phono vers ligne et inverse) ; connecteurs DIN 6 et DIN 8.

**Travail à plusieurs sur le réseau local** (2026-10-08) : session hébergée par l'application de bureau, rejointe
par adresse et code à 6 chiffres ; document partagé Yjs (fusion champ par champ), annulation propre à chacun,
présence (nom, couleur, calque, contour des blocs sélectionnés), reconnexion automatique, tchat, calques réservés
(protection contre les modifications croisées), reprise après perte de l'hôte (poste de secours, « Reprendre la
session »). Mode d'essai et limites :
`collaboration.md`. Reste : découverte automatique (mDNS), essais à 3 postes sur un réseau réel.

**Import d'un synoptique PDF d'un autre logiciel** (2026-10-08) : PDF vectoriel lu sur le poste, cadres -> équipements,
traits -> liaisons, textes au bord -> ports, repères et longueurs lus, fiches de la bibliothèque proposées, déductions
signalées, vérification avant import sur une nouvelle feuille. Détail et limites : `import-pdf.md`.

**Export PDF** (2026-10-08) : format A4 à A0, paysage ou portrait (le schéma prend la forme de la zone de la planche,
légende placée au-dessus du cartouche si la largeur manque), filigrane en diagonale ({client}, {project}, {date},
{revision}) incrusté dans l'image du schéma et répété sur la planche, aussi appliqué aux exports PNG et SVG ; protection
optionnelle (impression permise, modification et copie interdites). Réglages gardés dans le projet.

**Export professionnel** (2026-10-08) : cartouche aux champs inspirés de l'ISO 7200 (logo, propriétaire légal,
numéro, statut, établi / approuvé par, date d'émission automatique, historique des indices), rempli à l'export et
pré-rempli par un modèle propre au poste ; format avec choix mise à l'échelle ou taille fixe (pages A1, B1...,
découpage affiché sur le canevas) ; filigrane paramétrable ; chiffrement AES-256 par l'application de bureau.
Détail : `export-pdf.md`. Version navigateur abandonnée : application de bureau seule, Windows et macOS (Intel et Apple Silicon, macOS 12.3 minimum, voir `compatibilite.md`). Les essais de collaboration sont reportés à la fin de la version complète.

**Inventaire des prestataires** : `inventaire-prestataires.md` et `inventaire/*.csv`
(Novelty : 627 références ; Audio Pro : 226).

## Sources bloquées ou incomplètes

- Blackmagic : 1 M/E Constellation HD et Micro Converter bidirectionnel 3G refusés (limitation de débit), à retenter.
- Midas (mediadl.musictribe.com, cdn.mediavalet.com) : erreurs 500 / 502.
- Electro-Voice : products.electrovoice.com présente un certificat incomplet ; seules les pages www.electrovoice.com sont
  lisibles (ND868, ND308, ND408, RE200 non trouvés).
- Cisco SG300 : fiche technique refusée (403). Decimator : certificat du site incomplet. Ross : page de
  caractéristiques servie dans une autre langue, manuel introuvable (404).
- Neumann KM 184 / KMS 105 : page sans alimentation ni connecteur.
- Sony, Canon, LG (pages produit), Kramer (pages produit) : accès refusé (Akamai) ; les PDF restent souvent accessibles.
- Midas, Behringer, Klark Teknik : documentation Music Tribe (mediadl.musictribe.com) toujours en erreur 502.
- Barco : vérification anti-robot. LG 75UM3E : aucune fiche trouvée.
- beyerdynamic M 88 / M 201 / Opus 87 : caractéristiques non affichées sur le site du constructeur.
- Martin, Sony Pro : refus d'accès → déposer leurs manuels sur le Drive (Panasonic accessible depuis le 2026-10-08).

## Ancienne liste de tâches (historique)

1. **Bibliothèque, compléments** (catalogues couverts à 100 % le 2026-10-08, voir ci-dessus) :
   - Passer en Vérifié les fiches Communauté dès qu'une fiche constructeur est disponible (surtout lumière et image).
   - Préciser les 36 désignations imprécises (`tools/bibliotheque/inventaire-traitement.csv`, colonne remarque).
   - Fiches minimales à compléter (connecteurs non précisés) : OXO, Portman, DeSisti, Scenilux, RVE, armoires de distribution.
2. **Import PDF** : essais sur de vrais synoptiques (Visio, AutoCAD, Vectorworks, draw.io) ; pages en image via l'assistant IA.
   **Collaboration** : essais réels à plusieurs postes (voir `collaboration.md`, section Tester), découverte mDNS.
3. **Lot 3** : vues liées. Fait : baies (V4, export des élévations, limites et cartes inclus). Reste : essais réels de V4, plan d'implantation (V3), réseau (V5), intercom (V6), synchro (V7), électrique (V8).
4. **Synoptique** : voies ordonnées et poignée pour les blocs pivotés ; essais sur un schéma chargé
   (plusieurs consoles, retours) ; confirmer la copie automatique dans le dossier choisi après redémarrage.
5. **Lot 5** : mode formation. **Lot 6** : imports / exports avancés ; assistant IA en attente.
6. Points de bibliothèque à confirmer : section « Points en suspens » de `bibliotheque-a-documenter.md`.

## Pour reprendre

Les scripts de création des fiches sont dans `tools/bibliotheque/` (voir son README). Chaque fiche « Vérifié » cite sa
source (page ou document constructeur, date) ; ne rien inventer, marquer « non précisé » ce que la documentation ne dit pas.
