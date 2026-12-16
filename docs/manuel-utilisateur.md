# AV Diagram — Manuel utilisateur

Version 0.5.40 · Édition du 16 décembre 2026 · Windows et macOS

AV Diagram sert à préparer et documenter une installation audiovisuelle : synoptique, implantation, baies, câblage et tableaux techniques. Les vues partagent les mêmes équipements. Le logiciel reste en développement ; vérifier les documents produits avant leur utilisation sur un chantier.

## 1. Démarrer et se repérer

L'application fonctionne sur le poste de travail. Aucun compte n'est nécessaire pour créer un projet, dessiner, enregistrer ou exporter. Une session collaborative utilise le réseau local. Le cloud et l'assistant IA ne sont pas nécessaires à ces usages.

Sous Windows, l’installeur propose une installation pour le compte courant ou pour tous les utilisateurs. Ce second choix installe le logiciel dans Programmes et nécessite les droits administrateur. Le dossier des modèles IA est choisi séparément et doit rester accessible en écriture au compte qui utilisera l’assistant.

Au lancement, choisir Nouveau projet, Reprendre le dernier projet ou ouvrir un fichier .avd. Les projets récents permettent de retrouver un travail déjà ouvert sur ce poste. Retirer un raccourci de cette liste ne supprime pas le fichier correspondant.

La barre supérieure rassemble les menus Fichier, Édition, Affichage, Outils et Aide. Fichier contient les imports, les enregistrements et les exports ; Outils contient la collaboration, la configuration IA et les paramètres. Aide > Manuel utilisateur ouvre ce document sans connexion Internet et permet d'enregistrer son PDF. Les menus s'utilisent aussi au clavier : flèches pour se déplacer, Entrée pour choisir et Échap pour revenir.

Les cinq raccourcis initiaux sont Ouvrir, Enregistrer, Annuler, Rétablir et Exporter en PDF. Outils > Personnaliser les raccourcis ouvre les préférences de l'interface : cocher les commandes à garder, utiliser les flèches pour les ordonner ou rétablir le choix initial. Les menus restent complets lorsque leurs raccourcis sont masqués. Ces préférences sont conservées sur ce poste. Le bouton Assistant IA reste visible, grisé tant que l'assistant n'est pas configuré.

La bibliothèque occupe la gauche ; le schéma ou la vue technique se trouve au centre ; l'inspecteur montre les propriétés de la sélection à droite. Le panneau inférieur réunit les listes et alertes. La deuxième barre, sous les menus, change de vue : Synoptique, Baies, Plan, Réseau, Électricité, Intercom, Synchronisation ou Listes. Chaque bouton associe une icône et un libellé ; la vue active est soulignée en orange. Le nom du projet est centré dans la première barre, les raccourcis personnalisables et l’Assistant IA se trouvent à droite. La barre du bas indique le nombre d’équipements et de liaisons ainsi que l’état d’enregistrement.

Les captures de ce manuel montrent l'interface réelle en français, avec un projet pédagogique fictif. Les cadres et numéros ajoutés repèrent les éléments expliqués dans la légende. Les valeurs saisies dans cet exemple ne constituent pas des caractéristiques constructeur. Agrandir le PDF pour examiner un détail.

![Figure 1 - Les quatre zones principales de l'interface](../public/manual-assets/01-reperes.png)

Repères : 1. Bibliothèque des équipements à placer ; 2. Canevas du synoptique ; 3. Inspecteur de l'appareil sélectionné ; 4. Boutons de changement de vue.

Le mode Débutant présente les opérations essentielles et des indications de progression. Le mode Expert expose davantage de propriétés, les ports personnalisés et les modèles personnels. Les deux modes utilisent le même projet. Le menu Affichage permet de changer de mode, de thème et de langue ; les préférences Interface proposent aussi ces choix directement.

![Figure 2 - Choisir et ordonner ses raccourcis](../public/manual-assets/09-raccourcis.png)

Repères : 1. Préférences propres au poste ; 2. Cocher ou masquer une commande ; 3. Flèches pour modifier l'ordre des boutons sélectionnés.

## 2. Créer et organiser un projet

Choisir Nouveau projet, saisir un nom, choisir le dossier parent et le format de papier, puis sélectionner un départ vide ou un modèle. Un modèle constitue un exemple de travail à adapter aux appareils et au câblage réels.

L'application de bureau crée un dossier au nom du projet. Il contient le fichier principal .avd et le dossier Save Back Up. Si ce nom existe déjà, un numéro est ajouté au nouveau dossier ; le projet existant n'est pas écrasé. Un message indique le dossier numéroté réellement créé en cas de nom déjà utilisé. Les exports sont proposés à côté du fichier principal ; leur destination reste modifiable.

Les onglets supérieurs du synoptique représentent des feuilles logiques. Une feuille peut occuper plusieurs pages physiques A3, A4 ou d'un autre format. Ajouter et renommer des feuilles pour séparer plateau, régie ou distributions. Déplacer un équipement vers une autre feuille conserve son identité et ses connexions ; les câbles qui changent de feuille sont représentés par des renvois.

Une zone associe un nom et un code à une partie du projet. Un cadre de zone placé sur le schéma peut affecter automatiquement les équipements qu'il contient. Les codes de zone participent à la numérotation des câbles selon le format choisi dans les paramètres. Vérifier les repères après un changement de zone ou de numérotation.

## 3. Enregistrer, sauvegarder et récupérer

Ctrl+S sous Windows ou Cmd+S sur Mac enregistre la version courante en remplaçant le fichier principal .avd. Le bouton Enregistrer effectue la même opération. Les modifications courantes ne remplacent pas ce fichier en continu. Ctrl+Maj+S ou Cmd+Maj+S propose Enregistrer sous.

Dans Paramètres > Enregistrement (ce poste), définir l'intervalle des copies de sécurité et le nombre de copies à conserver. Ces copies sont automatiques et distinctes du fichier principal. Avec dix copies conservées, la onzième supprime la plus ancienne copie de ce projet. Les copies sont rangées dans Save Back Up, avec un sous-dossier stable par projet ; deux projets de même nom restent indépendants.

Une copie automatique ne fait pas passer l'indicateur du fichier principal à « enregistré ». Enregistrer sous ne déplace pas les anciennes sauvegardes. Les copies suivantes suivent le nouvel emplacement ; un dossier de secours peut être utilisé si l'emplacement principal devient inaccessible. Les paramètres indiquent le chemin réellement utilisé.

Fichier > Fermer le projet revient à l’accueil avec un canevas vide. Fermer le projet, fermer l’application ou changer de projet propose Enregistrer, Ne pas enregistrer ou Annuler lorsqu’il reste des modifications. Enregistrer doit réussir pour poursuivre la fermeture. Ne pas enregistrer ferme sans remplacer le .avd par les dernières modifications. Annuler permet de continuer à travailler.

Une copie interne sur le poste aide à reprendre après un arrêt inattendu ; elle ne remplace pas le .avd et les sauvegardes de sécurité. Pour récupérer une copie de Save Back Up, ouvrir le fichier choisi, contrôler le contenu, puis utiliser Enregistrer sous afin de conserver aussi le fichier d'origine.

Conserver une copie avant de tester une nouvelle version du logiciel ou de revenir à une version plus ancienne. Les champs ajoutés récemment peuvent ne pas être exploités par une ancienne application.

## 4. Utiliser la bibliothèque

Les menus Audio, Image, Lumière, Réseau, Distribution et Divers regroupent les familles d'équipements. La recherche accepte des noms, fabricants et références. Le calque actif peut filtrer les propositions ; Tout afficher permet d'élargir la recherche.

Glisser un modèle sur le synoptique crée une instance. Plusieurs instances d'un même modèle peuvent recevoir des noms et des affectations différents. Dans l'inspecteur, vérifier le nom, la zone, les notes et les caractéristiques utiles au projet.

Les statuts distinguent les modèles génériques, les fiches Vérifié, les fiches Communauté et les modèles personnels. Vérifié indique une documentation référencée : document du constructeur ou, à défaut, page d'un revendeur ou d'un loueur, dont la nature est notée dans la source de la fiche ; ce statut ne dispense pas de contrôler la variante, la carte ou l'option réellement installée. Communauté signifie que des informations restent à vérifier ; depuis la version 0.5.38, toutes les fiches livrées avec le logiciel sont au statut Vérifié, et ce statut ne concerne plus que des fiches importées. Une prise secteur notée « Cordon secteur détachable (embase de l'appareil non publiée) » signale que le constructeur documente l'alimentation et son cordon sans publier la forme de l'embase : contrôler l'appareil avant de commander un cordon spécifique. Une fiche sans ports documentés reste utilisable pour le placement et les listes ; aucune prise manquante ne doit être supposée présente.

Le catalogue commun est filtré selon les usages d’AV Diagram : supports mécaniques, câbles seuls, consommables, licences seules et prestations sont écartés. Les ensembles de plusieurs appareils, qu’ils proviennent d’un loueur ou du fabricant, sont exclus : placer les appareils séparément. Les lots homogènes identifiables peuvent être représentés par une fiche unitaire. Les écrans de projection, optiques et machines à effets restent disponibles. Les appareils d’un ancien projet ne sont pas supprimés quand leur fiche est retirée du catalogue actif. Le relevé de nettoyage distingue les fiches conservées, reclassées et écartées. Le catalogue Novelty français reste référencé hors Structure, avec ces exclusions supplémentaires. Les caractéristiques inconnues restent vides. Les variantes réellement différentes sont conservées ; les synonymes d'un même produit peuvent être regroupés. Les fiches constructeur servent à compléter la connectique, les dimensions, le poids et la puissance ; une image commerciale seule ne suffit pas à établir ces valeurs.

En mode Expert, créer ou ajuster les ports d'un équipement, puis enregistrer un modèle dans Mon entreprise. Une nouvelle instance issue d'un modèle ne doit pas reprendre les adresses IP et les affectations de déploiement d'un autre projet. Vérifier aussi les options de carte et le type de slot avant leur réutilisation.

Fichier > Importer un catalogue d'équipements accepte CSV et Excel (.xlsx). Le même bouton se trouve sous la bibliothèque. Préparer les en-têtes sur la première ligne ; choisir la feuille et les colonnes fabricant et modèle dans l'aperçu. Une colonne facultative peut fournir la quantité totale possédée. Seules les colonnes choisies sont utilisées. Les références reconnues reprennent la fiche existante ; une correspondance ambiguë reste à documenter. Sans quantité, les exemplaires identiques sont regroupés en un modèle. Avec une quantité, préparer une seule ligne par modèle ; les lignes chiffrées en double sont signalées pour éviter un total trompeur.

Pour les nouveaux modèles, choisir une famille commune puis la corriger ligne par ligne si nécessaire. Décocher les éléments à exclure et parcourir les pages de l'aperçu. Les références sans connectique demandent un accord explicite : elles sont ajoutées sans prise inventée. Les compléter dans l'éditeur de ports avant de les relier. L'import reste local dans Mon entreprise, disponible aussi dans la recherche de commandes et pour l'assistant IA ; il ne publie pas le catalogue dans la bibliothèque commune. Réimporter le même catalogue conserve les modèles déjà présents. Une erreur de lecture ou de stockage est signalée avant de présenter l'import comme terminé.

La bibliothèque comporte deux onglets : Mon entreprise et Bibliothèque générale. Les modèles importés ou personnalisés restent locaux dans Mon entreprise ; ils ne sont pas publiés dans la bibliothèque commune. Le même modèle peut exister dans les deux espaces. Utiliser sa version Mon entreprise pour le comptage du parc ; une instance issue de la bibliothèque générale conserve son origine externe. La quantité totale se modifie sous chaque fiche de Mon entreprise ; un champ vide signifie non renseignée, et zéro est une quantité connue.

Les alertes du parc s’appliquent aux ajouts manuels comme aux propositions IA. Elles signalent le matériel externe, les quantités dépassées et la disponibilité non vérifiée, avec des pistes : choisir un autre modèle du parc, réduire les quantités ou prévoir une location. Elles se trouvent dans Alertes et, pour l’IA, avant Appliquer. Le total possédé ne prouve pas la disponibilité aux dates de la prestation. Les connexions aux logiciels de stock, les disponibilités datées et les réservations ne sont pas encore implantées ; vérifier le logiciel de gestion de stock.

Un catalogue en ligne peut fournir un export CSV/Excel à utiliser dans cette fenêtre. Cette version ne parcourt pas automatiquement les sites et ne demande pas leurs identifiants. Pour un export d'inventaire Booqable, choisir les désignations de produits puis vérifier les lots, les variantes et la famille dans l'aperçu. Une ligne de location ne constitue pas à elle seule une fiche constructeur vérifiée.

![Figure 3 - Vérifier un catalogue avant de l'ajouter](../public/manual-assets/10-catalogue.png)

Repères : 1. Colonnes du fichier à utiliser ; 2. Références retenues, familles et état de la connectique ; 3. Accord pour les fiches à documenter puis ajout local à Mon entreprise. Le modèle Atelier fictif sert uniquement à la démonstration.

## 5. Dessiner et manipuler les équipements

Cliquer sélectionne un élément. Un cadre de sélection dans le vide sélectionne les blocs inclus et les câbles touchés. Maj ou Ctrl avec un clic ou un cadre ajoute ou retire des éléments de la sélection. Échap désélectionne lorsque aucun dialogue n'est ouvert. Les commandes du clic droit regroupent les actions courantes.

Glisser un bloc change sa position. La molette, le clic milieu ou Espace avec un glisser permettent de naviguer selon le dispositif de pointage. Le zoom et l'ajustement de vue sont accessibles sur le canevas. F affiche l'ensemble du dessin ; la recherche permet de retrouver un appareil ou une commande.

R fait pivoter la sélection d'un quart de tour ; Maj+R tourne dans l'autre sens. Les ports changent de côté et les câbles sont recalculés. La rotation du bloc dans le synoptique est indépendante de l'orientation physique dans le plan.

Les outils d'alignement et de répartition servent à organiser plusieurs équipements. Dupliquer crée d'autres instances ; les prises reçoivent leurs propres identifiants. Une adresse IP est effacée lors d'une duplication et un rôle d'horloge maître forcé redevient automatique afin d'éviter une affectation involontaire en double.

Les notes et cadres complètent la présentation. Grouper la sélection crée un sous-schéma ; ouvrir son bloc permet de travailler à l'intérieur. Dissoudre le groupe replace le contenu sur la feuille parente. Conserver le .avd pour garder cette organisation lors d'un échange avec un autre logiciel.

## 6. Replier les prises d'un appareil

Le comportement est commun à toutes les familles : stagebox, caméra, console lumière, mélangeur, switch ou autre appareil. En mode Automatique, les appareils de plus de 16 prises n'affichent que les prises reliées. Ceux de 16 prises ou moins restent complets.

Sélectionner un appareil fait apparaître Tous les ports ou Ports reliés. Ce dernier choix peut aussi replier un petit appareil. Dans l'inspecteur, Prises visibles sur le schéma permet de choisir l'un des deux modes ou de revenir à Automatique. Le choix est enregistré dans le projet, partagé avec les collaborateurs et annulable.

En mode replié, Ajouter des prises indique le nombre de prises libres accessibles dans le calque autorisé. Choisir Entrées, Sorties ou Bidirectionnels, cocher une ou plusieurs prises dans la liste regroupée par signal, puis cliquer sur Valider : les prises cochées s'affichent sur le bloc, prêtes à recevoir un câble. La liste reste ouverte pour en ajouter d'autres, dans le même sens ou dans un autre ; Fermer la referme. Les prises ajoutées restent affichées, avec ou sans câble, et sont enregistrées dans le projet. Pour masquer une prise libre, la décocher puis valider.

Les noms et numéros d'origine restent les mêmes. Les prises reliées vers une autre feuille restent visibles avec leur renvoi. Replier ne supprime aucun port ni câble. Les tableaux conservent les données complètes ; les exports graphiques reprennent la présentation choisie.

Réduire ou agrandir un bloc. Quand un bloc prend encore trop de place une fois ses prises repliées, sa taille d'affichage se règle sans rien masquer : le nom, le modèle, le pictogramme et les prises sont réduits ou agrandis ensemble, et les câbles suivent.

Sur le schéma, sélectionner le bloc, puis tirer le petit carré de son coin inférieur droit : le bloc garde ses proportions, et un double-clic sur ce carré rétablit la taille normale. Dans l'inspecteur, Taille du bloc sur le schéma propose les boutons Réduire le bloc, Agrandir le bloc et Taille normale. Avec plusieurs blocs sélectionnés, tirer le coin de l'un d'eux donne la même taille à tous.

La taille va de 50 % à 200 %, par pas de 5 %. Elle est enregistrée dans le projet, partagée avec les collaborateurs et annulable. Elle ne change ni les prises, ni les câbles, ni les listes ; l'impression et le PDF reprennent la taille choisie. En dessous de 70 %, vérifier la lisibilité des noms de prises au format d'impression prévu. L'export draw.io garde des blocs de taille normale.

![Figure 4 - Ajouter des prises sur une stagebox repliée](../public/manual-assets/02-prises-repliees.png)

Repères : 1. Les prises déjà reliées restent visibles ; 2. Après Ajouter des prises, choisir Entrées, Sorties ou Bidirectionnels ; 3. Cocher les prises à afficher ; 4. Valider, puis tirer les câbles ou cocher d'autres prises. L'exemple comporte 32 entrées audio, 24 sorties audio et une prise réseau.

![Figure 5 - Mémoriser le mode de présentation d'un appareil](../public/manual-assets/03-choix-des-prises.png)

Repères : 1. Dans l'inspecteur, Prises visibles sur le schéma propose Automatique, Tous les ports ou Ports reliés. Le réglage concerne l'appareil sélectionné.

## 7. Relier et contrôler le câblage

Tirer un câble d'une poignée de port à l'autre. Les ports compatibles peuvent être mis en évidence pendant l'opération. Un port bidirectionnel peut servir d'extrémité dans les deux sens ; le sens du flux doit rester cohérent avec l'installation réelle.

Le logiciel compare notamment les familles de signaux, les directions, les connecteurs et certaines caractéristiques déclarées. Une liaison douteuse ouvre une fenêtre permettant de l'annuler, de la conserver ou de ne plus signaler ce contrôle pour ce schéma. Les contrôles ignorés restent consultables et réactivables. L'absence d'alerte ne prouve pas qu'un appareil ou un câble réel est adapté.

Sélectionner un câble pour renseigner son type, sa longueur, sa référence, ses canaux et ses notes. Le menu Câble de l'inspecteur propose d'abord les câbles du catalogue compatibles avec les deux prises, puis tous les autres : aucun choix n'est refusé. Câble sur mesure permet de décrire un câble hors catalogue, par exemple une bretelle fabriquée à l'atelier : écrire sa désignation, puis choisir librement le connecteur de chaque extrémité parmi tous ceux du logiciel. Si une extrémité ne s'enfiche pas dans la prise reliée, un avertissement s'affiche sous le champ et dans les contrôles de la liaison ; le câble est conservé tel quel. Le câble sur mesure apparaît dans le tableau de câblage, la nomenclature et les exports. Le logiciel ne vérifie ni son brochage ni sa qualité. Les repères suivent les zones et le format de numérotation du projet. Les données non renseignées ne sont pas remplacées par des valeurs constructeur supposées.

Relier en série raccorde les sorties sélectionnées aux entrées libres d'une destination, à partir d'un port choisi. Contrôler l'ordre de départ et d'arrivée avant d'appliquer. Un multipaire regroupe plusieurs liaisons sous un câble physique commun ; les paires et les extrémités restent distinctes.

Le sélecteur Câbles / Multi porte l’infobulle « Mode d'affichage des liaisons ». Câbles montre chaque liaison séparément ; Multi regroupe les liaisons affectées à un même multipaire. Sans affectation à un multipaire, les deux modes peuvent sembler identiques. Ce choix modifie l’affichage sans changer les connexions. Le tracé automatique contourne les blocs et ordonne les voies. En sélectionnant un câble, déplacer sa poignée pour régler un coude ; les deux axes sont pris en charge selon l'orientation des ports. Les flèches déplacent la poignée de 5 unités et Maj multiplie ce pas par dix. Réinitialiser le tracé rend la main au calcul automatique. Annuler rétablit le réglage précédent.

## 8. Calques et travail collaboratif en LAN

En travail individuel, les calques Audio, Image, Lumière, Réseau et Distribution aident à lire le même projet. Ils ne constituent pas des copies indépendantes des appareils : une caméra peut porter de l'image, de l'audio, du contrôle et de l'alimentation.

Pour héberger une session, ouvrir le projet puis Session Collaborative. Renseigner son nom, ouvrir la salle d'attente et communiquer le code aux invités. Les postes doivent utiliser la même version récente du logiciel et pouvoir se joindre sur le réseau local.

Côté invité, lancer Session Collaborative, renseigner son nom, sélectionner le projet de l'hôte trouvé sur le réseau et saisir son code. Si la recherche automatique échoue, les options avancées permettent de saisir l'adresse IP de l'hôte. Une connexion manuelle réussie avec une découverte absente peut indiquer un filtrage réseau des annonces.

Les échanges de la session sont chiffrés. Le code ne circule jamais sur le réseau : il sert à établir une clé propre à chaque connexion, puis le projet, le tchat et la présence sont chiffrés et authentifiés. Un poste qui ne connaît pas le code ne peut ni lire les échanges ni se faire passer pour l'hôte : une fausse session annoncée sur le réseau est refusée avec le message de code incorrect. Le code reste à communiquer de vive voix ou par un canal de confiance. Hors du lieu, utiliser un VPN pour joindre le réseau local.

L’hôte coche les métiers autorisés pour chaque invité, puis utilise Commencer la session. Plusieurs invités peuvent partager un métier et un invité peut cumuler plusieurs métiers. Chaque métier inclut le calque et le matériel Réseau : sa case est cochée automatiquement. Réseau seul reste limité au domaine Réseau. Les changements de droits prennent effet pendant la session. Utiliser la version 0.5.31 ou une version compatible avec le protocole 7 sur tous les postes.

Le métier Audio permet de travailler sur les appareils audio et leurs interfaces techniques, ainsi que sur les équipements réseau : renseigner l’IP d’une console, ajouter ou configurer un switch, puis raccorder son port Dante. Choisir le filtre Réseau ne retire pas les droits sur les interfaces de ses propres appareils. Les mêmes principes s’appliquent aux métiers Image, Lumière et Électrique. Sur une caméra, les ports audio relèvent de l’Audio et les ports vidéo de l’Image ; Réseau seul n'accorde pas ces ports.

Cocher **Droits complets** permet à un invité de modifier tout le projet, y compris depuis Général, les feuilles, les baies et les paramètres communs. Les métiers précédemment cochés sont conservés et reprennent effet au retrait de ce droit. Les autres invités gardent Général en lecture seule. Seul l'hôte commence ou termine la session, gère les attributions et exclut les participants. Avant le démarrage, tous les invités restent en lecture seule.

Un appareil non relié peut être supprimé par son métier principal malgré ses ports d’autres domaines. Une liaison protégée empêche sa suppression et le message explique l’élément bloquant. Les interfaces proposent les actions permises, et les propositions des invités restent contrôlées par l’hôte. Les réglages communs du projet, fonds de plan, circuits et imports sont accessibles à l’hôte et aux invités avec Droits complets.

Terminer la session reste visible chez l'hôte ; Quitter la session permet à un invité de partir. Le projet reste ouvert sur les postes. Une perte de connexion est traitée différemment d'une fin volontaire : les modifications locales sont conservées et la reconnexion est tentée. Un poste de secours configuré peut reprendre l'hébergement ; le poste initial rejoint ensuite cette session actualisée.

Lors d'une coupure complexe, conserver les fichiers de chaque poste avant toute fusion manuelle. Deux hôtes isolés ne doivent pas être considérés comme automatiquement réunifiés. Vérifier ces scénarios sur le réseau de l'établissement, notamment les règles de pare-feu, avant un travail important.

## 9. Organiser les baies

La vue Baies représente le montage des mêmes équipements en rack 19 pouces. Créer une baie, lui donner un nom et une hauteur utile, puis indiquer sa profondeur et sa charge maximale si elles sont connues. La numérotation en U part du bas de la baie.

Choisir un équipement et le monter dans la baie à l'unité et sur la face souhaitées. Les faces avant et arrière se consultent séparément. Un appareil occupe sa hauteur déclarée ; vérifier la profondeur disponible et l'absence de chevauchement. Un poids ou une dimension inconnus rendent le bilan incomplet.

Un équipement reste unique entre baie et synoptique : le renommer se répercute dans les vues liées. Le démonter ne supprime pas son existence ni son câblage. Les listes permettent de retrouver les appareils non montés.

Les cartes s'installent dans les emplacements déclarés de l'hôte. Le type mécanique de la carte doit correspondre au slot. Les ports de la carte apparaissent sur l'équipement hôte avec des identifiants stables. Retirer une carte utilisée peut demander de supprimer les liaisons de ses ports ; lire le bilan avant de confirmer.

La puissance et le poids du châssis s'entendent hors cartes et sont additionnés à ceux des cartes. Ne pas renseigner deux fois une valeur totale constructeur. Exporter les élévations et la nomenclature, puis contrôler les unités, les faces et les limites sur les documents produits.

![Figure 6 - Monter les mêmes équipements dans une baie](../public/manual-assets/04-baies.png)

Repères : 1. Choisir l'appareil, la baie, la face et l'unité basse, puis Monter / déplacer ; 2. Contrôler les positions sur les faces avant et arrière ; 3. Lire les unités occupées et les bilans renseignés. Les valeurs sont celles de l'exemple.

## 10. Préparer le plan d'implantation

Dans Plan, choisir un équipement existant à placer, puis cliquer dans le plan ou utiliser Placer au centre. Un modèle de bibliothèque peut aussi être déposé. La vue réutilise l'instance : ne pas créer un second appareil uniquement pour représenter son implantation.

L'inspecteur permet de saisir X et Y en mètres, l'orientation, la largeur et la profondeur. La position physique est indépendante de celle du bloc sur le synoptique. Une empreinte réelle est dessinée quand les dimensions sont renseignées ; sinon un symbole pointillé indique cette absence d'information.

Régler les dimensions de la salle et la grille. Glisser déplace un équipement ; le clavier suit l'aimantation, Maj augmentant le pas. Glisser le fond déplace la vue. F ajuste l'ensemble. Retirer du plan conserve l'appareil et ses câbles.

Mesurer affiche une distance droite entre deux points. Cette mesure ne devient pas automatiquement une longueur de câble : tenir compte du cheminement, des réserves et des changements de niveau réels.

Un fond DXF peut être importé pour chaque feuille. Confirmer l'unité avant toute mesure. Les calques du fond peuvent être masqués. Remplacer le fond d'une feuille conserve les équipements placés ; vérifier leur correspondance avec la nouvelle origine et les nouvelles unités.

Le PDF ajusté indique l'échelle calculée. L'export à échelle fixe utilise le 1:N du plan et peut répartir le résultat sur plusieurs pages. Vérifier les réglages d'impression du lecteur PDF : une seconde option « ajuster au papier » peut modifier l'échelle prévue.

![Figure 7 - Placer les appareils sur un plan métrique](../public/manual-assets/05-plan.png)

Repères : 1. Dimensions du plan en mètres, aimantation et échelle PDF ; 2. Appareil sélectionné, dont la position se règle aussi dans l'inspecteur ; 3. Mesurer une distance droite entre deux points du plan.

## 11. Documenter le réseau

La vue Réseau présente les interfaces des équipements. Renseigner les adresses IPv4, préfixes, VLAN natifs et VLAN tagués. Les filtres et la pagination facilitent la recherche. Les adresses invalides sont refusées ; les doublons potentiels et certaines incohérences sont signalés.

Les VLAN tagués sont documentés ; ils ne décrivent pas à eux seuls la configuration interne du switch. Les comparaisons de liaison directe utilisent notamment le VLAN natif et le sous-réseau saisis. Des réseaux physiquement isolés peuvent utiliser les mêmes adresses : examiner le contexte d'une alerte.

Pour le PoE, déclarer le rôle du port, la demande du récepteur ou le plafond du fournisseur et le budget total de l'appareil fournisseur. Les demandes connues sont additionnées ; les inconnues sont signalées comme telles. Un budget incomplet ne peut pas être validé par un simple total inférieur au plafond.

Le débit prévu concerne le câble et doit être saisi comme un débit agrégé. Le logiciel le compare aux capacités déclarées. Il ne mesure pas le trafic, ne configure pas les appareils et ne simule pas le routage, la redondance ou le multicast. Les exports techniques et Excel servent à partager ces déclarations.

![Figure 8 - Renseigner les interfaces réseau, extrait du tableau](../public/manual-assets/06-reseau.png)

Repères : 1. Adresse IPv4 de l'interface, avec son préfixe dans la colonne suivante ; 2. VLAN natif déclaré. Ces valeurs documentent le projet ; elles ne configurent pas les appareils.

## 12. Préparer les bilans électriques

Créer les circuits depuis la vue Électricité. Définir leur nom, le caractère monophasé ou triphasé, la tension phase-neutre et le calibre par phase lorsqu'il est connu. L'hôte et les invités avec Droits complets gèrent ces éléments communs en collaboration.

Affecter chaque équipement à son circuit et à une phase. L1, L2 et L3 représentent les charges monophasées. ABC indique explicitement une charge triphasée déclarée équilibrée ; aucune répartition n'est déduite pour une charge non affectée.

Renseigner la puissance absorbée du châssis, les cartes éventuelles et le facteur de puissance de l'ensemble. Ne pas confondre la puissance audio de sortie, la puissance lumineuse ou la capacité maximale d'une alimentation avec la consommation électrique de l'appareil.

Les courants connus sont calculés à partir des données renseignées. Les charges sans phase exploitable et les données manquantes sont comptées séparément ; un signe « au moins » indique un bilan incomplet. Le logiciel ne fait pas de foisonnement automatique. Retirer un circuit enlève les affectations correspondantes sans supprimer les appareils.

Ces bilans aident à préparer l'installation. Ils ne dimensionnent pas les protections, ne vérifient pas la conformité électrique et ne remplacent pas l'étude menée par une personne compétente.

## 13. Intercom et synchronisation

La vue Intercom permet de documenter les canaux et groupes sur les ports concernés. La matrice représente les câbles physiques entre appareils. Cliquer raccorde ou retire une liaison avec les contrôles de compatibilité du synoptique. Annuler rétablit l'état précédent.

La matrice ne programme pas une centrale d'interphonie. Les routes internes, touches de panneaux, logiques de conférence ou licences propres au constructeur doivent être préparées et vérifiées avec ses outils.

Dans Synchronisation, renseigner le protocole, le domaine d'horloge, le rôle et la fréquence ou cadence des ports. Les rôles distinguent maître forcé, automatique/éligible et suiveur. Plusieurs sorties d'un même appareil maître ne constituent pas plusieurs maîtres concurrents ; plusieurs appareils maîtres dans un même domaine peuvent déclencher une alerte.

Les contrôles comparent les déclarations : présence d'une source ou d'un candidat, domaines et protocoles des câbles, cadences différentes. Ils ne simulent pas une élection PTP et ne mesurent pas une distribution d'horloge réelle. Conserver des noms de domaines cohérents avec le plan de déploiement.

## 14. Listes, Excel et import de patch

Les listes de câblage, patch et nomenclature se mettent à jour depuis les équipements et leurs liaisons. Les tableaux techniques présentent aussi interfaces réseau, PoE, débits, circuits, phases, intercom, synchronisation et alertes.

L'export Excel produit un fichier .xlsx avec plusieurs feuilles. Les valeurs numériques restent des nombres. Une case vide signifie une information inconnue ou non commune aux exemplaires concernés. Le total d'une nomenclature n'invente pas les puissances ou poids manquants.

Pour préparer un patch à réimporter, conserver la feuille Patch et ses colonnes d'identifiants, même si elles sont masquées. Renseigner l'équipement source, son port, l'équipement destination et son port. Les noms doivent être non ambigus ; les identifiants servent à retrouver les éléments d'origine.

L'import présente un aperçu et les erreurs avant l'application. Une erreur empêche le lot entier d'être appliqué : le projet reste inchangé. Les avertissements de compatibilité doivent être vérifiés. L'application d'un lot valide constitue une opération annulable.

Les lignes sans destination sont ignorées et ne suppriment pas de câbles. Une case facultative vide dans une colonne présente efface la valeur correspondante ; une colonne absente la conserve. Une virgule décimale est acceptée pour les nombres prévus. Les formules ne sont pas exécutées : les remplacer par leurs valeurs simples.

Limites de lecture : fichier de 10 Mo, 10 000 lignes par feuille, 50 Mo décompressés et lot de patch de 2 000 liaisons maximum. En cas de dépassement, séparer les données en fichiers plus petits. L'hôte réalise les imports communs pendant une collaboration.

## 15. Importer un PDF, DXF ou DWG

L'import de synoptique PDF attend un document vectoriel contenant textes et traits lisibles. Un scan ou une capture est une image ; il ne fournit pas automatiquement les prises et les connexions. Choisir la page, vérifier les appareils et leurs fiches proposées, corriger les noms et familles, puis sélectionner les liaisons à reprendre.

L'aperçu distingue les informations lues du document et celles déduites d'un mot-clé, d'une couleur ou d'une position. Un connecteur non précisé reste inconnu. Les textes libres et tracés non résolus doivent être examinés ; le résultat n'est pas un clone de toutes les fonctions du logiciel d'origine.

Un DXF peut devenir un fond de plan ou passer par cette reconnaissance de synoptique. Confirmer l'unité si elle n'est pas déclarée. Les blocs imbriqués, textes et courbes 2D pris en charge sont montrés dans l'aperçu ; les éléments ignorés sont signalés. Les courbes sont approchées par des segments. Les références externes ne sont pas ouvertes et les mises en page AutoCAD complexes ne sont pas reproduites.

Pour un DWG, l'application propose une conversion locale facultative. Installer séparément ODA File Converter depuis son éditeur, puis choisir son programme quand AV Diagram le demande. Sous Windows, sélectionner ODAFileConverter.exe ; sur Mac, sélectionner ODAFileConverter dans le dossier Contents/MacOS de son application. Le convertisseur n'est pas fourni avec AV Diagram et reste soumis à ses propres conditions d'utilisation et compatibilités système. La fenêtre de choix est ouverte par la partie native de l'application, qui retient le programme choisi : un autre programme ne peut pas être lancé.

Seul le DWG choisi est copié dans un dossier temporaire privé. La conversion produit un DXF destiné à l'aperçu ; le fichier original n'est pas modifié. L'opération est limitée à 60 secondes et les fichiers temporaires sont nettoyés. Fermer la fenêtre arrête la conversion en cours. Vérifier le DXF obtenu avant de l'appliquer au projet.

Sans convertisseur compatible, exporter un DXF texte ou un PDF vectoriel depuis le logiciel de CAO. AV Diagram n'intègre pas un lecteur DWG autonome. Un dessin 3D, des objets propriétaires ou une référence externe peuvent demander une préparation dans l'outil d'origine.

## 16. Échanger avec draw.io et Visio

Le bouton d'import draw.io / Visio accepte .drawio, .xml et .vsdx. Les pages draw.io brutes et compressées sont reconnues. Pour Visio, l'import partiel lit les formes, leurs textes, les coordonnées et les connexions enregistrées. Les formules ne sont pas exécutées : seules leurs valeurs enregistrées peuvent être utilisées.

La fenêtre de vérification présente les pages du document. Choisir une page, contrôler les équipements, les fiches proposées et les connexions, puis importer dans une nouvelle feuille. Refaire l'opération pour les autres pages souhaitées. Annuler retire l'import sans modifier les feuilles antérieures. Si Rétablir recrée une feuille, sélectionner son onglet pour retrouver son dessin.

![Figure 9 - Vérifier un synoptique avant son import](../public/manual-assets/07-import.png)

Repères : 1. Choisir la page du document ; 2. Examiner l'aperçu en parallèle des listes d'équipements et de liaisons à droite ; 3. Importer la sélection après vérification. Le nom de la nouvelle feuille se règle en bas à gauche.

Les connexions explicites du fichier sont utilisées. Si un nom ou un type de prise n'est pas écrit, l'interface le signale comme déduit ou non précisé. Les formes décoratives, groupes, images et géométries avancées peuvent être simplifiés ou ignorés ; lire les avertissements. Les références externes ne sont pas chargées, les macros et les DTD XML ne sont pas acceptées.

L'export draw.io produit un document éditable avec les feuilles non vides, les blocs, les prises affichées et les connexions sur chaque feuille. Les annotations textuelles sont conservées. Il s'agit d'un échange de synoptique : la totalité des données techniques, des baies, des plans et des propriétés métier du .avd n'y est pas transférée. Conserver le .avd comme fichier de référence. Les renvois entre feuilles, l'organisation des sous-schémas et certains détails de tracé demandent une vérification après échange.

Il n'y a pas d'export Visio natif dans cette version. Les anciens fichiers .vsd binaires ne sont pas pris en charge ; enregistrer une copie .vsdx depuis Visio. Limites : fichier de 10 Mo, 50 pages, 2 000 éléments sur une page, 4 000 sur le document et lecture de 15 secondes maximum. Les archives Visio sont aussi limitées à 50 Mo de XML décompressé.

## 17. Papier, PDF, images et DXF

Le format de papier et les marges déterminent les pages affichées sur le canevas. En déplaçant les équipements au-delà de la page initiale, d'autres pages physiques apparaissent. Les pages extérieures devenues vides sont retirées ; un espace vide intérieur entre deux zones occupées peut rester nécessaire à la continuité de l'assemblage.

À l'export PDF, choisir entre ajuster sur une page et conserver une taille fixe sur plusieurs pages. Ajuster réduit le schéma si nécessaire ; vérifier l'échelle et la taille du texte. La pagination multiple préserve davantage la lisibilité. Le logiciel ne déplace pas automatiquement les appareils pour recomposer le dessin.

![Figure 10 - Choisir la pagination du PDF](../public/manual-assets/08-export.png)

Repères : 1. Format de papier ; l'orientation se choisit juste à côté ; 2. Conserver sur plusieurs pages ou Mettre à l'échelle sur une page ; 3. Exporter après contrôle du cartouche, du filigrane et de la protection dans les autres onglets. L'estimation de pages dépend du dessin courant.

Renseigner le cartouche : client, lieu, propriétaire, titre, numéro de document, auteur, approbation, statut et indice selon le besoin. Les révisions décrivent les évolutions du document. Un modèle de cartouche propre au poste peut préremplir les prochains exports.

Le filigrane peut contenir du texte et des champs du projet. Des copies par destinataire permettent d'identifier les documents diffusés. La protection PDF de l'application de bureau propose un mot de passe d'ouverture et des restrictions de lecture. Des restrictions sans mot de passe d'ouverture restent une mesure dissuasive dont le respect dépend du lecteur ; elles ne rendent pas le document secret.

Les images PNG et SVG reprennent la vue graphique. Le DXF exporte la géométrie du plan en mètres ou celle du synoptique comme schéma de principe sans échelle physique. Les tableaux PDF sont paginés ; les tableaux vides sont exclus. Excel conserve les tableaux complets pour leur exploitation.

Avant diffusion, ouvrir le fichier exporté dans un lecteur indépendant, vérifier toutes les pages, le cartouche, les renvois et le filigrane, puis contrôler une mesure sur papier si une échelle réelle est nécessaire.

## 18. Deux écrans et présentation

Au premier lancement, la fenêtre principale est maximisée, avec sa barre de titre et les boutons du système. Les ouvertures suivantes reprennent la position, la taille et le mode de chaque fenêtre. Une fenêtre minimisée n'est pas restaurée comme telle. Ces préférences restent propres au poste ; elles ne sont pas enregistrées dans le projet ni partagées en collaboration. Le zoom et le cadrage du synoptique sont également retenus localement pour chaque projet et feuille.

La disposition est retenue après la décision de fermeture. Si Infos était ouverte, elle est rouverte au lancement suivant. Lorsqu'une disposition sur deux écrans est mémorisée mais qu'un seul reste disponible, Infos ne s'ouvre pas automatiquement ; le bouton de double écran permet toujours de l'ouvrir. Une fenêtre dont l'écran a disparu est replacée dans la zone de travail disponible.

Le bouton de double écran ouvre Infos pour l'inspecteur et les listes. Le schéma reste dans la fenêtre principale. Projet, sélection et modifications sont synchronisés ; les actions restent soumises aux mêmes droits et à l'annulation.

Fermer Infos seule permet de poursuivre dans la fenêtre principale. Quitter depuis la principale demande la décision d'enregistrement, puis ferme aussi Infos. Annuler ou un échec d'enregistrement conserve les deux fenêtres. Si Infos ne peut pas être fermée, la principale indique le problème et reste disponible pour réessayer.

F5 active la présentation : le schéma occupe l'espace sans les outils d'édition. Échap permet de revenir. Ce mode convient à une lecture ou une projection ; il ne crée pas une copie distincte du projet.

## 19. Raccourcis essentiels

| Action | Windows | Mac |
|---|---|---|
| Enregistrer | Ctrl+S | Cmd+S |
| Enregistrer sous | Ctrl+Maj+S | Cmd+Maj+S |
| Ouvrir | Ctrl+O | Cmd+O |
| Annuler | Ctrl+Z | Cmd+Z |
| Rétablir | Ctrl+Maj+Z | Cmd+Maj+Z |
| Rechercher une commande | Ctrl+K | Cmd+K |
| Tout sélectionner sur le synoptique | Ctrl+A | Cmd+A |
| Dupliquer | Ctrl+D | Cmd+D |
| Grouper / dégrouper | Ctrl+G / Ctrl+Maj+G | Cmd+G / Cmd+Maj+G |
| Pivoter / sens inverse | R / Maj+R | R / Maj+R |
| Ajuster la vue | F | F |
| Présentation / sortie | F5 / Échap | F5 / Échap |

Ces raccourcis concernent l'éditeur ; un champ de saisie ou un dialogue peut prendre la priorité. Maj correspond à la touche Shift.

## 20. Dépanner et vérifier avant diffusion

Si Enregistrer échoue, conserver le document ouvert et essayer Enregistrer sous vers un dossier local accessible. Vérifier l'espace disponible et les droits du dossier. Une copie interne ou une sauvegarde automatique ne confirme pas à elle seule l'écriture du fichier principal.

Si une session n'apparaît pas, vérifier le nom du poste invité, la version installée, le réseau et les règles de pare-feu. Essayer l'adresse IP dans les options avancées. Si Rejoindre reste désactivé, contrôler la sélection de l'hôte, le nom de l'invité et le code demandé. Ne pas désactiver globalement les protections du réseau de l'établissement.

Si un port semble absent, vérifier le mode Ports reliés, le calque et le statut de documentation de la fiche. Utiliser Tous les ports ou Ajouter une connexion. Une prise non documentée doit être complétée depuis une source fiable.

Si un import échoue, conserver le fichier d'origine. Réduire aux pages ou calques utiles, vérifier l'extension, les unités et les limites annoncées. Pour un fichier Visio ancien, créer une copie .vsdx. Pour un DWG, préparer un DXF si le convertisseur local n'est pas disponible. Un import refusé ne doit pas être interprété comme une suppression du projet courant.

Si le PDF contient plus de pages que prévu, examiner les blocs, annotations et détours de câble éloignés de la zone principale. Choisir une page ajustée pour une vue d'ensemble ou plusieurs pages pour la lecture. Contrôler la prévisualisation avant l'impression.

Avant un chantier, vérifier au minimum : variantes et cartes des appareils ; noms et repères ; sens des flux ; types et longueurs de câbles ; affectations réseau ; budgets PoE et électriques ; références d'horloge ; faces et unités des baies ; échelle, cartouche et révisions. Les fichiers générés décrivent les données renseignées dans AV Diagram, pas une mesure automatique de l'installation.

## 21. Installer et utiliser l’assistant IA

Le bouton Assistant IA de la barre supérieure ouvre le chat. Il reste grisé tant que l’assistant n’est pas activé. Pour l’installer ou le configurer, ouvre Paramètres → Assistant IA → Installer / configurer l’IA. Tu peux choisir l’IA locale ou une IA externe via API. Ces réglages concernent ce poste, pas le projet ; AV Diagram reste utilisable sans assistant.

Choisir son IA. AV Diagram n’impose aucune IA en ligne. Deux options sont proposées, et l’assistant reste facultatif.

| Critère | IA locale (gratuite) | IA personnelle (Claude, Gemini, ChatGPT, Mistral) |
|---|---|---|
| Coût | Gratuite | Facturée par le fournisseur à chaque demande ; un schéma complet peut demander plusieurs dizaines d’échanges |
| Données | Rien ne quitte l’ordinateur | Messages et parties utiles du schéma envoyés au fournisseur, après accord |
| Installation | Case de l’installeur Windows ou Paramètres → Assistant IA ; 2,5 à 9 Go à télécharger | Clé API du fournisseur, enregistrée dans le trousseau du système |
| Aide à l’utilisation du logiciel | Oui, d’après ce manuel | Oui, d’après ce manuel |
| Vérification et modification simple d’un schéma | Oui | Oui |
| Cahier des charges long, vague ou très contraint | Limitée : propositions parfois incomplètes, à vérifier de près | Meilleurs résultats, à vérifier aussi |

Limites de l’IA locale. Le modèle local est plus petit que les IA en ligne. Il est expérimental : il convient aux explications et aux vérifications, mais ne construit pas encore un schéma complet de façon fiable (0/100 sur les essais de novembre 2026 avec le Qwen3 4B). Pour une demande de plus de 1 500 caractères ou de plus de cinq contraintes (exclusions, retours séparés, redondance, matériel imposé…), le chat affiche avant de commencer : « Cette demande est complexe pour l’IA locale ; le résultat sera à vérifier de près. » La demande est traitée quand même. Découpe-la en étapes ou passe à une IA personnelle si le résultat ne convient pas. Un rappel de ces limites reste affiché en haut du chat ; pour une IA personnelle, ce rappel indique que chaque demande est facturée par le fournisseur.

Sous Windows, l’installeur propose une case facultative Installer l’IA locale, décochée par défaut, le choix du modèle (Qwen3 4B, 8B ou 14B) et le dossier des modèles. Si tu la coches, le logiciel s’ouvre après l’installation et télécharge le modèle choisi avec progression et annulation. Après le téléchargement, lance le test et active l’assistant. Si tu passes cette étape, retrouve-la dans les paramètres. Sur Mac, utilise directement les paramètres après installation.

Pour l’IA locale, le moteur est inclus dans les builds Windows et macOS. Le moteur Mac exige macOS 13.3 ou plus ; le logiciel reste utilisable sur macOS 12.3 sans ce moteur. Aucun compte ni clé API n’est nécessaire. Choisis le dossier des modèles dans la configuration. Changer de dossier ne déplace ni ne supprime ceux déjà téléchargés : sélectionne à nouveau leur dossier pour les retrouver.

Choisis Qwen3 4B (environ 2,50 Go, au moins 8 Go de mémoire conseillés), Qwen3 8B (environ 5,03 Go, au moins 16 Go conseillés) ou Qwen3 14B (environ 9,00 Go, au moins 32 Go conseillés). Plus le modèle est gros, meilleures sont ses propositions, mais plus il est lent et gourmand en mémoire. Ces repères ne garantissent pas la vitesse ; garde de la mémoire libre pour le système et les autres logiciels. Les modèles officiels sont sous licence Apache-2.0, consultable dans l’écran de configuration.

Clique sur Télécharger le modèle. Seul ce téléchargement utilise Internet (Hugging Face) ; aucun nom de projet, schéma ou conversation n’est envoyé. Tu peux annuler puis reprendre. AV Diagram vérifie la taille et l’empreinte du fichier avant de l’utiliser. En cas d’erreur d’espace disque ou de réseau, corrige la cause puis reprends. Le modèle reste sur ce poste, hors du dossier du projet et des Save Back Up.

Clique sur Charger et tester. Le logiciel vérifie que le modèle peut répondre et appeler les outils d’AV Diagram sur un projet fictif. L’activation reste bloquée tant que ce test n’a pas réussi. Le premier chargement et les réponses sur processeur peuvent prendre plusieurs minutes. Le moteur démarre à la demande et s’arrête à la fermeture du logiciel ; le bouton Arrêter interrompt une réponse.

Demande par exemple « Propose un micro dynamique générique pour la voix » ou « Comment retrouver une sauvegarde automatique ? ». Pour une question d’usage du logiciel, commence par « Comment… » ou « Où… », par exemple « Comment je fais pour ajouter une zone ? » : l’assistant répond par étapes avec les noms exacts des menus et des boutons, cite la fiche ou le chapitre utilisé et ne modifie pas le schéma. S’il ne trouve pas la réponse, il doit le dire. L’assistant consulte la bibliothèque et le manuel local. Les passages du manuel portent leur chapitre source. Une fiche Communauté ou aux ports non documentés ne devient pas vérifiée parce que l’assistant la consulte.

Les ajouts s’affichent en pointillés. Lis la réponse, les équipements, les prises et les alertes, puis clique sur Appliquer ou Refuser. Appliquer constitue une étape annulable par Ctrl+Z ou Cmd+Z. L’assistant peut proposer de réorganiser les équipements existants ; il ne peut pas les supprimer ni remplacer leur modèle. Les droits attribués par l’hôte s’appliquent aussi à ses propositions. Si le schéma change pendant une demande ou avant l’application, redemande une proposition.

Pour réorganiser le schéma ouvert, demande par exemple « Adapte ce schéma pour qu’il tienne sur une seule page ». Pour ne déplacer que certains appareils, sélectionne-les puis demande de réorganiser la sélection. Les commandes explicites sont calculées localement, sans attendre le modèle. L’aperçu conserve les appareils et les connexions, replie les prises inutilisées et recalcule les tracés manuels concernés. Si nécessaire, il propose un format plus grand ; compare les formats avant Appliquer. Pour imposer le format actuel sur plusieurs pages, indique par exemple « Garde l’A3 et répartis proprement sur plusieurs pages ». Les groupes de sous-feuilles se traitent en ouvrant leur feuille. Une annotation indivisible trop grande peut empêcher l’application.

Pour un synoptique ou un cahier des charges, décris le besoin naturellement, par exemple « Sonorise une conférence : trois micros dynamiques, une console, deux enceintes actives », en précisant si possible les quantités, les références imposées et les flux. Toutes les demandes de construction suivent le même parcours, quelle que soit la famille (son, vidéo, lumière, réseau, intercom, synchronisation) :

1. L’IA analyse le besoin : but, rôles matériels et quantités, contraintes, hypothèses. Le logiciel recherche aussitôt les fiches candidates de chaque rôle dans le catalogue autorisé.

2. Si une information change le système (participants, sorties attendues, matériel imposé…), l’assistant pose au plus trois questions groupées et n’ajoute rien. Une demande comme « je veux un podcast » conduit à ces questions. Un choix laissé libre, comme une marque, devient une hypothèse annoncée et ne bloque pas la proposition.

3. Le logiciel construit le système : il choisit des prises libres, documentées et compatibles, et pose les liaisons. Une capacité insuffisante, un appareil laissé sans liaison ou un raccordement impossible fait refuser tout l’ensemble, sans ajout partiel.

4. Le moteur de règles vérifie la proposition ; la réponse résume les ajouts, les hypothèses, les réglages restant à faire sur les appareils et les alertes.

Une référence citée dans la demande, par exemple « ma console XYZ900 », ne peut pas être remplacée en silence : une proposition qui l’omet est refusée, et l’assistant doit la proposer ou poser une question. Une référence dont la connectique n’est pas documentée conduit à une question plutôt qu’à un bloc sans prises. Un appareil absent de la bibliothèque doit être signalé. Pour un ajout isolé, l’assistant peut aussi poser un seul équipement ou une seule liaison.

Les hypothèses, exigences et la demande originale restent dans une note modifiable du projet. Pour un invité sans droit sur les annotations communes, elles sont conservées dans les notes du premier équipement ajouté. Les ajouts sont rangés selon les liaisons, avec les ports inutilisés repliés. Vérifie les quantités et le câblage proposés : le modèle léger peut encore se tromper. Les câbles ne prouvent pas les bus, les mixages, les exclusions ni les abonnements réseau : ces réglages restent à contrôler et à faire sur les appareils.

Au-dessus du chat, Matériel autorisé pour l’IA permet Mon entreprise uniquement ou Tous les modèles, priorité à mon entreprise. Le premier choix interdit un ajout extérieur au catalogue local ; une fiche manquante doit être signalée. Le second autorise les compléments de bibliothèque générale. Changer ce réglage efface la conversation et la proposition en attente. Les alertes du parc restent visibles dans les deux cas ; une proposition n’effectue aucune réservation.

La proposition est rangée par flux et zones, avec les prises libres repliées et les notes réparties après les équipements. Les appareils sont placés à l’intérieur des pages imprimables. Si le format courant exige plusieurs pages, Mise en page proposée affiche leur nombre à 100 % et permet de comparer les formats plus grands. L’aperçu se réorganise immédiatement ; le format n’est enregistré qu’avec Appliquer et Ctrl+Z annule aussi ce changement. Pour garder cette taille à l’export, choisir plusieurs pages ; Tenir sur une page réduit le dessin. La proposition ne garantit pas une lisibilité papier identique à tous les formats : vérifier l’aperçu et un tirage d’essai.

Pour une IA externe, choisis IA externe via API, puis le fournisseur et le modèle. Crée ta clé API dans sa console et enregistre-la dans le trousseau sécurisé du système. Un abonnement de discussion ne remplace pas une clé API ; le fournisseur facture son usage selon son offre. L’écran indique les données qui seront envoyées. Donne ton accord puis lance le test des outils sur un schéma fictif avant de terminer. Aucun modèle local n’est nécessaire. Une clé de serveur personnalisé est liée à son adresse, en HTTPS pour un serveur distant.

Quand l’assistant pose une question, réponds dans le même chat : la demande initiale est conservée et complétée par ta réponse. Pour repartir sur un autre sujet, commence par « Annule cette demande » ou « Changeons de sujet ». L’assistant ne doit pas annoncer une recherche future en laissant le schéma vide ; s’il conclut sans construire le plan qu’il a établi, il est relancé, puis la demande s’arrête sans rien ajouter. Les propositions restent à vérifier et à appliquer dans l’aperçu.

Tu peux citer une référence sans sa marque, par exemple « console CL5 ». Les séparateurs sont tolérés : CL5, CL-5 et CL 5 renvoient à la même référence. Si plusieurs variantes correspondent, précise celle souhaitée. L’assistant reçoit les niveaux des entrées et des sorties séparément : une prise XLR ne signifie pas nécessairement niveau micro. Les niveaux inconnus restent non documentés. Pour un appareil déjà posé dont les prises ont été personnalisées, demande à l’assistant de consulter cet appareil dans le schéma.

Le modèle local est déjà entraîné. Le manuel, le catalogue et les outils lui permettent de consulter le projet ; aucune conversation ne sert à l’entraîner automatiquement. Enrichir les documents ou corriger les fiches est différent d’un entraînement du modèle.

Les réponses peuvent contenir des erreurs. L’assistant ne remplace ni les fiches constructeur ni la validation de conception. Les grandes demandes sont à découper ; l’historique et les résultats d’outils sont limités. La lecture automatique de riders et les documents constructeur personnels ne sont pas inclus dans ce lot. Le mode avancé permet de connecter un serveur déjà installé, uniquement sur ce poste (Ollama, LM Studio ou llama.cpp).

## 22. Périmètre de cette première version

Le mode formation, la distribution officielle avec certificats et le portage tablette sont en attente. Le manuel couvre les usages disponibles. L’assistant IA local et les connexions API sont facultatifs et expérimentaux. Le cloud des projets reste en attente. Les vidéos explicatives pourront être réalisées à partir de captures du logiciel, accompagnées d'un texte, de sous-titres et éventuellement d'une voix de synthèse.

Les installateurs de test Windows et Mac ne constituent pas une distribution certifiée. Les parcours natifs, la collaboration sur le réseau réel, les fichiers de production variés et l'impression à l'échelle doivent être validés sur les postes utilisés. Conserver les projets et leurs sauvegardes avant toute mise à jour importante.
