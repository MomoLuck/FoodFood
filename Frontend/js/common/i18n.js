const STORAGE_KEY  = 'ff.lang';
const DEFAULT_LANG = 'de';
export const LANGS = ['de', 'en', 'fr', 'it', 'es'];
export const LANG_LABEL = { de: 'Deutsch', en: 'English', fr: 'Français', it: 'Italiano', es: 'Español' };
const LOCALE_TAG = { de: 'de-DE', en: 'en-US', fr: 'fr-FR', it: 'it-IT', es: 'es-ES' };

// --- woerterbuch pro sprache
const dict = {
  de: {
    'nav.home':'Home','nav.recipes':'Rezepte','nav.favourites':'Favoriten','nav.calendar':'Essensplan','nav.shopping':'Einkauf','nav.community':'Community','nav.profile':'Profil',
    'common.save':'Speichern','common.cancel':'Abbrechen','common.back':'Zurück','common.edit':'Bearbeiten','common.delete':'Löschen','common.minutes':'Min','common.portions':'Portionen','common.author':'Autor','common.level':'Level','level.easy':'einfach','level.medium':'mittel','level.hard':'schwer','common.time':'Zeit',
    'login.title':'FoodFood — Anmelden','login.tab.login':'Anmelden','login.tab.register':'Registrieren',
    'login.field.name':'Name','login.field.username':'Username','login.field.password':'Passwort',
    'login.stayLoggedIn':'Angemeldet bleiben','login.forgot':'Passwort vergessen?',
    'login.submit.login':'Anmelden','login.submit.register':'Konto erstellen',
    'login.peek.hint':'Erst stöbern?','login.peek.link':'Community-Rezepte ansehen ↓','login.scrollHint':'Mehr unten','landing.backToTop':'Zum Anmelden','login.headline.kochbuch':'Koch<em>buch.</em>','login.headline.einkauf':'Einkaufs<em>zettel.</em>','login.headline.wochen':'Wochen<em>plan.</em>',
    'dash.morning':'Guten Morgen','dash.afternoon':'Guten Tag','dash.evening':'Guten Abend',
    'dash.newRecipe':'Neues Rezept','dash.todayDinner':'Heute · Abendessen','dash.cookNow':'Jetzt kochen',
    'dash.thisWeek':'Diese Woche','dash.plan':'Plan','dash.recent':'Meine Rezepte','dash.empty':'frei','dash.noRecent':'Noch keine Rezepte angelegt. Leg los und tipp dein erstes ein!',
    'recipes.title':'Rezepte','recipes.search':'Titel oder Zutat suchen…',
    'recipes.filterTime.all':'Zeit · alle','recipes.filterTime.30':'≤ 30 Min','recipes.filterTime.60':'≤ 60 Min','recipes.filterTime.120':'≤ 2 Std',
    'recipes.filterLevel.all':'Level · alle','recipes.filterTag.all':'Tag · alle',
    'recipes.count':'Rezepte','recipes.empty':'Keine Rezepte gefunden.','recipes.loadMore':'Weitere laden',
    'recipe.fav':'Favorit','recipe.addToCart':'Auf die Einkaufsliste','recipe.addedToCart':'Zur Einkaufsliste hinzugefügt','recipe.favSet':'Favorit setzen','recipe.public':'Öffentlich','recipe.private':'Privat','recipe.publicToggleHint':'Sichtbarkeit für andere','recipe.notFound':'Rezept nicht gefunden.','recipe.deleteConfirm':'Rezept wirklich löschen?',
    'recipe.ingredients':'Zutaten','recipe.steps':'Zubereitung',
    'editor.newTitle':'Neues Rezept','editor.editTitle':'Rezept bearbeiten',
    'editor.field.title':'Titel','editor.field.titlePh':'Titel des Rezepts','editor.field.blurbPh':'Kurze Beschreibung...','editor.section.basics':'Basics','editor.ai.btn':'KI-Import','editor.ai.notReady':'KI-Import folgt — URL gemerkt: ','editor.field.blurb':'Beschreibung',
    'editor.field.timeMin':'Zeit (Min)','editor.field.tags':'Tags (komma-getrennt)','editor.field.tagsPh':'italienisch, ofen',
    'editor.field.image':'Bild','editor.image.drop':'Bild hierher ziehen oder klicken',
    'editor.ing.title':'Zutaten','editor.ing.add':'+ Zutat','editor.ing.addGroup':'+ Gruppe','editor.ing.groupPh':'z.B. für Soße','editor.step.title':'Schritte','editor.step.add':'+ Schritt',
    'editor.ing.qty':'Menge','editor.ing.unit':'Einheit','editor.ing.name':'Zutat',
    'editor.step.placeholder':'Was passiert in diesem Schritt?','editor.step.titlePh':'Titel des Schritts','editor.field.tagsExisting':'Vorhandene:','editor.field.tagsPlaceholderDD':'Tag wählen oder eingeben',
    'editor.ai.title':'KI-Import','editor.ai.desc':'Rezept aus URL importieren — Bild, Zutaten und Schritte werden ausgelesen.',
    'editor.ai.import':'Importieren','editor.ai.note':'Benötigt einen Provider + API-Key im Profil.','editor.ai.tab.url':'URL','editor.ai.tab.image':'Bild','editor.ai.descImage':'Foto vom Rezept hochladen — KI erkennt Zutaten und Schritte.','editor.ai.imageDrop':'Bild hierher ziehen oder klicken','editor.ai.loading':'Lade KI-Antwort…',
    'cal.title':'Wochenplan','cal.kw':'KW','cal.createShop':'Einkauf erstellen',
    'cal.meal.breakfast':'Frühstück','cal.meal.lunch':'Mittag','cal.meal.dinner':'Abend','cal.meal.other':'Sonstiges','cal.meal.pick':'Gruppe wählen','cal.pool':'Rezept-Pool','cal.poolHint':'Per Drag&Drop auf einen Tag ziehen.','cal.showCommunity':'Community-Rezepte anzeigen','cal.empty':'frei',
    'shop.title':'Einkaufsliste','shop.clearDone':'Erledigte löschen','shop.regenerate':'Aus Wochenplan','shop.clearAll':'Alle löschen','shop.addRecipe':'Rezept hinzufügen','shop.gen.1d':'1 Tag','shop.gen.2d':'2 Tage','shop.gen.3d':'3 Tage','shop.gen.1w':'1 Woche','shop.noFavs':'Keine Favoriten','shop.added':'Hinzugefügt',
    'shop.extras':'Eigene Einträge','shop.extras.placeholder':'Eigener Eintrag…','shop.extras.add':'+ Hinzufügen',
    'shop.overview':'Übersicht','shop.total':'Gesamt','shop.done':'Erledigt','shop.open':'Offen',
    'shop.bulk':'Alle erledigt','shop.empty':'Keine geplanten Rezepte. Wochenplan füllen!',
    'fav.title':'Favoriten','fav.count':'gemerkt','fav.empty':'Noch keine Favoriten — Herzchen drücken auf einer Rezept-Seite.',
    'com.title':'Community','com.authorWeek':'Autor der Woche',
    'com.authorBlurb':'{recipe} — {count} Favoriten diese Woche','com.stats.recipes':'Rezepte','com.stats.recipeOne':'Rezept','com.stats.favs':'Favoriten','com.stats.since':'seit','com.aowTopRecipes':'Top-Rezepte','com.authorBlurbEmpty':'Noch niemand hat diese Woche genug Herzen gesammelt.',
    'com.viewProfile':'Profil ansehen','com.shared':'Rezepte','com.by':'von','com.empty':'Noch keine geteilten Rezepte.','editor.field.public':'Öffentlich (im Community-Feed zeigen)','author.recipesTitle':'Öffentliche Rezepte','author.empty':'Noch keine öffentlichen Rezepte.','author.publicCount':'öffentliche Rezepte','author.notFound':'Autor nicht gefunden',
    'profile.subtitle':'seit 2026 dabei',
    'profile.tab.account':'Konto','profile.tab.prefs':'Präferenzen','profile.tab.ai':'KI','profile.tab.data':'Daten','profile.tab.info':'Info','profile.tab.dataMgmt':'Konto verwalten','profile.acc.toggleChangepw':'Passwort ändern','profile.prefs.hint':'Werden auf alle deine Rezepte angewendet.','profile.prefs.unitsDesc':'Wie Zutaten angezeigt werden (g/kg vs. oz/lb).','profile.prefs.langDesc':'UI-Sprache. Wechselt sofort beim Klick.','profile.dataMgmt.title':'Konto löschen','profile.dataMgmt.warn':'Dein Konto und alle Rezepte, Favoriten, geplanten Mahlzeiten und Einkaufslisten werden unwiderruflich gelöscht.','profile.dataMgmt.deleteBtn':'Konto endgültig löschen','profile.dataMgmt.confirm':'Wirklich? Alle deine Daten werden gelöscht.','profile.dataMgmt.confirmFinal':'Ist das wirklich endgültig?',
    'profile.acc.title':'Kontodaten','profile.acc.username':'Username','profile.acc.displayName':'Anzeigename','profile.acc.newPass':'Neues Passwort','profile.acc.changepw':'Passwort ändern','profile.acc.oldPw':'Aktuelles Passwort','profile.acc.newPw':'Neues Passwort','profile.acc.savePw':'Passwort speichern','profile.acc.logout':'Abmelden',
    'profile.prefs.title':'Präferenzen','profile.prefs.servings':'Standard-Portionen','profile.prefs.units':'Einheitensystem',
    'profile.prefs.metric':'metrisch','profile.prefs.imperial':'imperial','profile.prefs.veg':'Vegetarische Rezepte hervorheben','profile.prefs.lang':'Sprache',
    'profile.ai.title':'KI-Integration','profile.ai.note':'API-Key wird verschlüsselt auf dem Server gespeichert. Ohne Key sind KI-Features deaktiviert.',
    'profile.ai.provider':'Provider','profile.ai.key':'API-Key',
    'profile.data.title':'Daten','profile.data.export':'Rezepte exportieren (JSON)','profile.data.import':'Daten importieren','profile.data.delete':'Konto löschen',
    'profile.info.title':'Über','profile.info.version':'Version','profile.info.school':'Schule','profile.info.team':'Projektgruppe',
    'footer.impressum':'Impressum','footer.privacy':'Datenschutz','footer.privacyLong':'Datenschutzerklärung','legal.back':'← Zur Startseite'
  },
  en: {
    'nav.home':'Home','nav.recipes':'Recipes','nav.favourites':'Favourites','nav.calendar':'Meal Plan','nav.shopping':'Shopping','nav.community':'Community','nav.profile':'Profile',
    'common.save':'Save','common.cancel':'Cancel','common.back':'Back','common.edit':'Edit','common.delete':'Delete','common.minutes':'min','common.portions':'servings','common.author':'Author','common.level':'Level','level.easy':'easy','level.medium':'medium','level.hard':'hard','common.time':'Time',
    'login.title':'FoodFood — Sign in','login.tab.login':'Sign in','login.tab.register':'Sign up',
    'login.field.name':'Name','login.field.username':'Username','login.field.password':'Password',
    'login.stayLoggedIn':'Keep me signed in','login.forgot':'Forgot password?',
    'login.submit.login':'Sign in','login.submit.register':'Create account',
    'login.peek.hint':'Just browsing?','login.peek.link':'See community recipes ↓','login.scrollHint':'More below','landing.backToTop':'Back to sign-in','login.headline.kochbuch':'Cook<em>book.</em>','login.headline.einkauf':'Shopping<em>list.</em>','login.headline.wochen':'Weekly<em>plan.</em>',
    'dash.morning':'Good morning','dash.afternoon':'Good afternoon','dash.evening':'Good evening',
    'dash.newRecipe':'New recipe','dash.todayDinner':'Today · Dinner','dash.cookNow':'Cook now',
    'dash.thisWeek':'This week','dash.plan':'Plan','dash.recent':'My recipes','dash.empty':'free','dash.noRecent':'No recipes yet. Add your first one!',
    'recipes.title':'Recipes','recipes.search':'Search title or ingredient…',
    'recipes.filterTime.all':'Time · all','recipes.filterTime.30':'≤ 30 min','recipes.filterTime.60':'≤ 60 min','recipes.filterTime.120':'≤ 2 hr',
    'recipes.filterLevel.all':'Level · all','recipes.filterTag.all':'Tag · all',
    'recipes.count':'recipes','recipes.empty':'No recipes found.','recipes.loadMore':'Load more',
    'recipe.fav':'Favourite','recipe.addToCart':'Add to list','recipe.addedToCart':'Added to shopping list','recipe.favSet':'Add to favourites','recipe.public':'Public','recipe.private':'Private','recipe.publicToggleHint':'Visibility','recipe.notFound':'Recipe not found.','recipe.deleteConfirm':'Really delete this recipe?',
    'recipe.ingredients':'Ingredients','recipe.steps':'Steps',
    'editor.newTitle':'New recipe','editor.editTitle':'Edit recipe',
    'editor.field.title':'Title','editor.field.titlePh':'Recipe title','editor.field.blurbPh':'Short description...','editor.section.basics':'Basics','editor.ai.btn':'AI Import','editor.ai.notReady':'AI Import coming soon — URL noted: ','editor.field.blurb':'Description',
    'editor.field.timeMin':'Time (min)','editor.field.tags':'Tags (comma-separated)','editor.field.tagsPh':'italian, oven',
    'editor.field.image':'Image','editor.image.drop':'Drop an image here or click',
    'editor.ing.title':'Ingredients','editor.ing.add':'+ Ingredient','editor.ing.addGroup':'+ Group','editor.ing.groupPh':'e.g. for sauce','editor.step.title':'Steps','editor.step.add':'+ Step',
    'editor.ing.qty':'Amount','editor.ing.unit':'Unit','editor.ing.name':'Ingredient',
    'editor.step.placeholder':'What happens in this step?','editor.step.titlePh':'Step title','editor.field.tagsExisting':'Existing:','editor.field.tagsPlaceholderDD':'Pick or type a tag',
    'editor.ai.title':'AI import','editor.ai.desc':'Import a recipe from a URL — image, ingredients and steps are extracted.',
    'editor.ai.import':'Import','editor.ai.note':'Requires a provider + API key in your profile.','editor.ai.tab.url':'URL','editor.ai.tab.image':'Image','editor.ai.descImage':'Upload a photo of the recipe — AI extracts ingredients and steps.','editor.ai.imageDrop':'Drag image here or click','editor.ai.loading':'Loading AI response…',
    'cal.title':'Weekly plan','cal.kw':'Wk','cal.createShop':'Create shopping list',
    'cal.meal.breakfast':'Breakfast','cal.meal.lunch':'Lunch','cal.meal.dinner':'Dinner','cal.meal.other':'Other','cal.meal.pick':'Pick group','cal.pool':'Recipe pool','cal.poolHint':'Drag onto a day.','cal.showCommunity':'Show community recipes','cal.empty':'free',
    'shop.title':'Shopping list','shop.clearDone':'Clear checked','shop.regenerate':'From plan','shop.clearAll':'Clear all','shop.addRecipe':'Add recipe','shop.gen.1d':'1 day','shop.gen.2d':'2 days','shop.gen.3d':'3 days','shop.gen.1w':'1 week','shop.noFavs':'No favourites','shop.added':'Added',
    'shop.extras':'My items','shop.extras.placeholder':'Custom item…','shop.extras.add':'+ Add',
    'shop.overview':'Overview','shop.total':'Total','shop.done':'Done','shop.open':'Open',
    'shop.bulk':'Check all','shop.empty':'No planned recipes. Fill the weekly plan!',
    'fav.title':'Favourites','fav.count':'saved','fav.empty':'No favourites yet — tap the heart on a recipe page.',
    'com.title':'Community','com.authorWeek':'Author of the week',
    'com.authorBlurb':'{recipe} — {count} favourites this week','com.stats.recipes':'recipes','com.stats.recipeOne':'recipe','com.stats.favs':'favourites','com.stats.since':'since','com.aowTopRecipes':'Top recipes','com.authorBlurbEmpty':'No one has earned enough hearts this week yet.',
    'com.viewProfile':'View profile','com.shared':'Recipes','com.by':'by','com.empty':'No shared recipes yet.','editor.field.public':'Public (show in community feed)','author.recipesTitle':'Public recipes','author.empty':'No public recipes yet.','author.publicCount':'public recipes','author.notFound':'Author not found',
    'profile.subtitle':'member since 2026',
    'profile.tab.account':'Account','profile.tab.prefs':'Preferences','profile.tab.ai':'AI','profile.tab.data':'Data','profile.tab.info':'Info','profile.tab.dataMgmt':'Manage Account','profile.acc.toggleChangepw':'Change password','profile.prefs.hint':'Applied to all your recipes.','profile.prefs.unitsDesc':'How ingredients are displayed (g/kg vs. oz/lb).','profile.prefs.langDesc':'UI language. Changes immediately.','profile.dataMgmt.title':'Delete account','profile.dataMgmt.warn':'Your account and all recipes, favourites, meal plans and shopping lists will be permanently deleted.','profile.dataMgmt.deleteBtn':'Delete account permanently','profile.dataMgmt.confirm':'Are you sure? All your data will be deleted.','profile.dataMgmt.confirmFinal':'Is this really final?',
    'profile.acc.title':'Account details','profile.acc.username':'Username','profile.acc.displayName':'Display name','profile.acc.newPass':'New password','profile.acc.changepw':'Change password','profile.acc.oldPw':'Current password','profile.acc.newPw':'New password','profile.acc.savePw':'Save password','profile.acc.logout':'Sign out',
    'profile.prefs.title':'Preferences','profile.prefs.servings':'Default servings','profile.prefs.units':'Unit system',
    'profile.prefs.metric':'metric','profile.prefs.imperial':'imperial','profile.prefs.veg':'Highlight vegetarian recipes','profile.prefs.lang':'Language',
    'profile.ai.title':'AI integration','profile.ai.note':'API key is stored encrypted on the server. Without a key, AI features are disabled.',
    'profile.ai.provider':'Provider','profile.ai.key':'API key',
    'profile.data.title':'Data','profile.data.export':'Export recipes (JSON)','profile.data.import':'Import data','profile.data.delete':'Delete account',
    'profile.info.title':'About','profile.info.version':'Version','profile.info.school':'School','profile.info.team':'Project team',
    'footer.impressum':'Imprint','footer.privacy':'Privacy','footer.privacyLong':'Privacy Policy','legal.back':'← Back to start'
  },
  fr: {
    'nav.home':'Accueil','nav.recipes':'Recettes','nav.favourites':'Favoris','nav.calendar':'Planning','nav.shopping':'Courses','nav.community':'Communauté','nav.profile':'Profil',
    'common.save':'Enregistrer','common.cancel':'Annuler','common.back':'Retour','common.edit':'Modifier','common.minutes':'min','common.portions':'portions','common.author':'Auteur','common.level':'Niveau','level.easy':'facile','level.medium':'moyen','level.hard':'difficile','common.time':'Durée',
    'login.title':'FoodFood — Connexion','login.tab.login':'Connexion','login.tab.register':'Inscription',
    'login.field.name':'Nom','login.field.username':'Nom d\'utilisateur','login.field.password':'Mot de passe',
    'login.stayLoggedIn':'Rester connecté','login.forgot':'Mot de passe oublié ?',
    'login.submit.login':'Se connecter','login.submit.register':'Créer un compte',
    'login.peek.hint':'Juste regarder ?','login.peek.link':'Voir les recettes de la communauté ↓','login.scrollHint':'Plus en bas','landing.backToTop':'Retour à la connexion','login.headline.kochbuch':'Livre de <em>cuisine.</em>','login.headline.einkauf':'Liste de <em>courses.</em>','login.headline.wochen':'Plan de la <em>semaine.</em>',
    'dash.morning':'Bonjour','dash.afternoon':'Bonjour','dash.evening':'Bonsoir',
    'dash.newRecipe':'Nouvelle recette','dash.todayDinner':'Aujourd\'hui · Dîner','dash.cookNow':'Cuisiner maintenant',
    'dash.thisWeek':'Cette semaine','dash.plan':'Plan','dash.recent':'Mes recettes','dash.empty':'libre','dash.noRecent':'Pas encore de recettes. Ajoute la première !',
    'recipes.title':'Recettes','recipes.search':'Chercher un titre ou un ingrédient…',
    'recipes.filterTime.all':'Durée · toutes','recipes.filterTime.30':'≤ 30 min','recipes.filterTime.60':'≤ 60 min','recipes.filterTime.120':'≤ 2 h',
    'recipes.filterLevel.all':'Niveau · tous','recipes.filterTag.all':'Tag · tous',
    'recipes.count':'recettes','recipes.empty':'Aucune recette trouvée.','recipes.loadMore':'Charger plus',
    'recipe.fav':'Favori','recipe.addToCart':'Ajouter à la liste','recipe.addedToCart':'Ajouté à la liste de courses','recipe.favSet':'Ajouter aux favoris','recipe.public':'Public','recipe.private':'Privé','recipe.publicToggleHint':'Visibilité','recipe.notFound':'Recette introuvable.',
    'recipe.ingredients':'Ingrédients','recipe.steps':'Préparation',
    'editor.newTitle':'Nouvelle recette','editor.editTitle':'Modifier la recette',
    'editor.field.title':'Titre','editor.field.titlePh':'Titre de la recette','editor.field.blurbPh':'Description courte...','editor.section.basics':'Basics','editor.ai.btn':'Import IA','editor.ai.notReady':'Import IA à venir — URL: ','editor.field.blurb':'Description',
    'editor.field.timeMin':'Durée (min)','editor.field.tags':'Tags (séparés par virgule)','editor.field.tagsPh':'italien, four',
    'editor.field.image':'Image','editor.image.drop':'Glisser une image ici ou cliquer',
    'editor.ing.title':'Ingrédients','editor.ing.add':'+ Ingrédient','editor.ing.addGroup':'+ Groupe','editor.ing.groupPh':'p.ex. pour la sauce','editor.step.title':'Étapes','editor.step.add':'+ Étape',
    'editor.ing.qty':'Quantité','editor.ing.unit':'Unité','editor.ing.name':'Ingrédient',
    'editor.step.placeholder':'Que se passe-t-il à cette étape ?','editor.step.titlePh':'Titre de l\'étape','editor.field.tagsExisting':'Existants:','editor.field.tagsPlaceholderDD':'Choisir ou taper',
    'editor.ai.title':'Import IA','editor.ai.desc':'Importer une recette depuis une URL — image, ingrédients et étapes sont extraits.',
    'editor.ai.import':'Importer','editor.ai.note':'Nécessite un fournisseur + clé API dans le profil.','editor.ai.tab.url':'URL','editor.ai.tab.image':'Image','editor.ai.descImage':'Envoyer une photo — l\'IA extrait les ingrédients et étapes.','editor.ai.imageDrop':'Glisser l\'image ici ou cliquer','editor.ai.loading':'Chargement…',
    'cal.title':'Plan de la semaine','cal.kw':'S','cal.createShop':'Créer la liste de courses',
    'cal.meal.breakfast':'Petit-déj','cal.meal.lunch':'Midi','cal.meal.dinner':'Soir','cal.meal.other':'Autre','cal.meal.pick':'Choisir groupe','cal.pool':'Pool de recettes','cal.poolHint':'Glisser-déposer sur un jour.','cal.showCommunity':'Afficher les recettes de la communauté','cal.empty':'libre',
    'shop.title':'Liste de courses','shop.clearDone':'Supprimer les cochés','shop.regenerate':'Depuis le plan','shop.clearAll':'Tout effacer','shop.addRecipe':'Ajouter recette','shop.gen.1d':'1 jour','shop.gen.2d':'2 jours','shop.gen.3d':'3 jours','shop.gen.1w':'1 semaine','shop.noFavs':'Aucun favori','shop.added':'Ajouté',
    'shop.extras':'Mes articles','shop.extras.placeholder':'Élément personnalisé…','shop.extras.add':'+ Ajouter',
    'shop.overview':'Aperçu','shop.total':'Total','shop.done':'Fait','shop.open':'Restant',
    'shop.bulk':'Tout cocher','shop.empty':'Aucune recette planifiée. Remplis le planning !',
    'fav.title':'Favoris','fav.count':'enregistrés','fav.empty':'Aucun favori — appuie sur le cœur sur une page de recette.',
    'com.title':'Communauté','com.authorWeek':'Auteur de la semaine',
    'com.authorBlurb':'{recipe} — {count} favoris cette semaine','com.stats.recipes':'recettes','com.stats.recipeOne':'recette','com.stats.favs':'favoris','com.stats.since':'depuis','com.aowTopRecipes':'Recettes top','com.authorBlurbEmpty':'Personne n\'a encore assez de cœurs cette semaine.',
    'com.viewProfile':'Voir le profil','com.shared':'Recettes','com.by':'par','com.empty':'Aucune recette partagée.','editor.field.public':'Public (afficher dans le feed)','author.recipesTitle':'Recettes publiques','author.empty':'Aucune recette publique.','author.publicCount':'recettes publiques','author.notFound':'Auteur introuvable',
    'profile.subtitle':'membre depuis 2026',
    'profile.tab.account':'Compte','profile.tab.prefs':'Préférences','profile.tab.ai':'IA','profile.tab.data':'Données','profile.tab.info':'Infos','profile.tab.dataMgmt':'Gérer le compte','profile.acc.toggleChangepw':'Changer le mot de passe','profile.prefs.hint':'Appliqué à toutes vos recettes.','profile.prefs.unitsDesc':'Affichage des ingrédients.','profile.prefs.langDesc':'Langue de l\'interface.','profile.dataMgmt.title':'Supprimer le compte','profile.dataMgmt.warn':'Votre compte et toutes les données seront définitivement supprimés.','profile.dataMgmt.deleteBtn':'Supprimer définitivement','profile.dataMgmt.confirm':'Vraiment ? Toutes les données seront supprimées.','profile.dataMgmt.confirmFinal':'Est-ce vraiment définitif ?',
    'profile.acc.title':'Détails du compte','profile.acc.username':'Nom d\'utilisateur','profile.acc.displayName':'Nom affiché','profile.acc.newPass':'Nouveau mot de passe','profile.acc.changepw':'Changer le mot de passe','profile.acc.oldPw':'Mot de passe actuel','profile.acc.newPw':'Nouveau mot de passe','profile.acc.savePw':'Enregistrer','profile.acc.logout':'Se déconnecter',
    'profile.prefs.title':'Préférences','profile.prefs.servings':'Portions par défaut','profile.prefs.units':'Système d\'unités',
    'profile.prefs.metric':'métrique','profile.prefs.imperial':'impérial','profile.prefs.veg':'Mettre en avant les recettes végétariennes','profile.prefs.lang':'Langue',
    'profile.ai.title':'Intégration IA','profile.ai.note':'La clé API est stockée chiffrée sur le serveur. Sans clé, les fonctions IA sont désactivées.',
    'profile.ai.provider':'Fournisseur','profile.ai.key':'Clé API',
    'profile.data.title':'Données','profile.data.export':'Exporter les recettes (JSON)','profile.data.import':'Importer les données','profile.data.delete':'Supprimer le compte',
    'profile.info.title':'À propos','profile.info.version':'Version','profile.info.school':'École','profile.info.team':'Équipe projet',
    'footer.impressum':'Mentions légales','footer.privacy':'Confidentialité','footer.privacyLong':'Politique de confidentialité','legal.back':'← Accueil'
  },
  it: {
    'nav.home':'Home','nav.recipes':'Ricette','nav.favourites':'Preferiti','nav.calendar':'Piano','nav.shopping':'Spesa','nav.community':'Community','nav.profile':'Profilo',
    'common.save':'Salva','common.cancel':'Annulla','common.back':'Indietro','common.edit':'Modifica','common.minutes':'min','common.portions':'porzioni','common.author':'Autore','common.level':'Livello','level.easy':'facile','level.medium':'medio','level.hard':'difficile','common.time':'Tempo',
    'login.title':'FoodFood — Accedi','login.tab.login':'Accedi','login.tab.register':'Registrati',
    'login.field.name':'Nome','login.field.username':'Username','login.field.password':'Password',
    'login.stayLoggedIn':'Resta connesso','login.forgot':'Password dimenticata?',
    'login.submit.login':'Accedi','login.submit.register':'Crea account',
    'login.peek.hint':'Solo curiosare?','login.peek.link':'Vedi le ricette della community ↓','login.scrollHint':'Altro sotto','landing.backToTop':'Torna al login','login.headline.kochbuch':'Libro di <em>cucina.</em>','login.headline.einkauf':'Lista della <em>spesa.</em>','login.headline.wochen':'Piano della <em>settimana.</em>',
    'dash.morning':'Buongiorno','dash.afternoon':'Buon pomeriggio','dash.evening':'Buonasera',
    'dash.newRecipe':'Nuova ricetta','dash.todayDinner':'Oggi · Cena','dash.cookNow':'Cucina ora',
    'dash.thisWeek':'Questa settimana','dash.plan':'Piano','dash.recent':'Le mie ricette','dash.empty':'libero','dash.noRecent':'Ancora nessuna ricetta. Aggiungi la prima!',
    'recipes.title':'Ricette','recipes.search':'Cerca titolo o ingrediente…',
    'recipes.filterTime.all':'Tempo · tutti','recipes.filterTime.30':'≤ 30 min','recipes.filterTime.60':'≤ 60 min','recipes.filterTime.120':'≤ 2 h',
    'recipes.filterLevel.all':'Livello · tutti','recipes.filterTag.all':'Tag · tutti',
    'recipes.count':'ricette','recipes.empty':'Nessuna ricetta trovata.','recipes.loadMore':'Carica altri',
    'recipe.fav':'Preferito','recipe.addToCart':'Aggiungi alla lista','recipe.addedToCart':'Aggiunto alla lista della spesa','recipe.favSet':'Aggiungi ai preferiti','recipe.public':'Pubblico','recipe.private':'Privato','recipe.publicToggleHint':'Visibilità','recipe.notFound':'Ricetta non trovata.',
    'recipe.ingredients':'Ingredienti','recipe.steps':'Preparazione',
    'editor.newTitle':'Nuova ricetta','editor.editTitle':'Modifica ricetta',
    'editor.field.title':'Titolo','editor.field.titlePh':'Titolo della ricetta','editor.field.blurbPh':'Breve descrizione...','editor.section.basics':'Basics','editor.ai.btn':'Import AI','editor.ai.notReady':'Import AI in arrivo — URL: ','editor.field.blurb':'Descrizione',
    'editor.field.timeMin':'Tempo (min)','editor.field.tags':'Tag (separati da virgola)','editor.field.tagsPh':'italiano, forno',
    'editor.field.image':'Immagine','editor.image.drop':'Trascina un\'immagine qui o clicca',
    'editor.ing.title':'Ingredienti','editor.ing.add':'+ Ingrediente','editor.ing.addGroup':'+ Gruppo','editor.ing.groupPh':'es. per il sugo','editor.step.title':'Passaggi','editor.step.add':'+ Passaggio',
    'editor.ing.qty':'Quantità','editor.ing.unit':'Unità','editor.ing.name':'Ingrediente',
    'editor.step.placeholder':'Cosa succede in questo passaggio?','editor.step.titlePh':'Titolo del passaggio','editor.field.tagsExisting':'Esistenti:','editor.field.tagsPlaceholderDD':'Scegli o digita',
    'editor.ai.title':'Import IA','editor.ai.desc':'Importa una ricetta da un URL — immagine, ingredienti e passaggi vengono estratti.',
    'editor.ai.import':'Importa','editor.ai.note':'Richiede provider + chiave API nel profilo.','editor.ai.tab.url':'URL','editor.ai.tab.image':'Immagine','editor.ai.descImage':'Carica una foto.','editor.ai.imageDrop':'Trascina o clicca','editor.ai.loading':'Caricamento…',
    'cal.title':'Piano settimanale','cal.kw':'Sett.','cal.createShop':'Crea lista della spesa',
    'cal.meal.breakfast':'Colazione','cal.meal.lunch':'Pranzo','cal.meal.dinner':'Cena','cal.meal.other':'Altro','cal.meal.pick':'Scegli gruppo','cal.pool':'Pool ricette','cal.poolHint':'Trascina su un giorno.','cal.showCommunity':'Mostra ricette della community','cal.empty':'libero',
    'shop.title':'Lista della spesa','shop.clearDone':'Rimuovi i fatti','shop.regenerate':'Dal piano','shop.clearAll':'Cancella tutto','shop.addRecipe':'Aggiungi ricetta','shop.gen.1d':'1 giorno','shop.gen.2d':'2 giorni','shop.gen.3d':'3 giorni','shop.gen.1w':'1 settimana','shop.noFavs':'Nessun preferito','shop.added':'Aggiunto',
    'shop.extras':'Voci proprie','shop.extras.placeholder':'Voce personalizzata…','shop.extras.add':'+ Aggiungi',
    'shop.overview':'Riepilogo','shop.total':'Totale','shop.done':'Fatto','shop.open':'Aperti',
    'shop.bulk':'Segna tutti','shop.empty':'Nessuna ricetta pianificata. Compila il piano!',
    'fav.title':'Preferiti','fav.count':'salvati','fav.empty':'Ancora nessun preferito — premi il cuore su una pagina ricetta.',
    'com.title':'Community','com.authorWeek':'Autore della settimana',
    'com.authorBlurb':'{recipe} — {count} preferiti questa settimana','com.stats.recipes':'ricette','com.stats.recipeOne':'ricetta','com.stats.favs':'preferiti','com.stats.since':'da','com.aowTopRecipes':'Ricette top','com.authorBlurbEmpty':'Nessuno ha ancora abbastanza cuori questa settimana.',
    'com.viewProfile':'Vedi profilo','com.shared':'Ricette','com.by':'di','com.empty':'Nessuna ricetta condivisa.','editor.field.public':'Pubblico (mostra nel feed)','author.recipesTitle':'Ricette pubbliche','author.empty':'Nessuna ricetta pubblica.','author.publicCount':'ricette pubbliche','author.notFound':'Autore non trovato',
    'profile.subtitle':'iscritto dal 2026',
    'profile.tab.account':'Account','profile.tab.prefs':'Preferenze','profile.tab.ai':'IA','profile.tab.data':'Dati','profile.tab.info':'Info','profile.tab.dataMgmt':'Gestisci account','profile.acc.toggleChangepw':'Cambia password','profile.prefs.hint':'Applicato a tutte le ricette.','profile.prefs.unitsDesc':'Visualizzazione ingredienti.','profile.prefs.langDesc':'Lingua interfaccia.','profile.dataMgmt.title':'Elimina account','profile.dataMgmt.warn':'Il tuo account e tutti i dati saranno eliminati definitivamente.','profile.dataMgmt.deleteBtn':'Elimina definitivamente','profile.dataMgmt.confirm':'Davvero? Tutti i dati saranno eliminati.','profile.dataMgmt.confirmFinal':'È davvero definitivo?',
    'profile.acc.title':'Dettagli account','profile.acc.username':'Username','profile.acc.displayName':'Nome visualizzato','profile.acc.newPass':'Nuova password','profile.acc.changepw':'Cambia password','profile.acc.oldPw':'Password attuale','profile.acc.newPw':'Nuova password','profile.acc.savePw':'Salva','profile.acc.logout':'Esci',
    'profile.prefs.title':'Preferenze','profile.prefs.servings':'Porzioni predefinite','profile.prefs.units':'Sistema di unità',
    'profile.prefs.metric':'metrico','profile.prefs.imperial':'imperiale','profile.prefs.veg':'Evidenzia ricette vegetariane','profile.prefs.lang':'Lingua',
    'profile.ai.title':'Integrazione IA','profile.ai.note':'La chiave API è salvata cifrata sul server. Senza chiave, le funzioni IA sono disattivate.',
    'profile.ai.provider':'Provider','profile.ai.key':'Chiave API',
    'profile.data.title':'Dati','profile.data.export':'Esporta ricette (JSON)','profile.data.import':'Importa dati','profile.data.delete':'Elimina account',
    'profile.info.title':'Informazioni','profile.info.version':'Versione','profile.info.school':'Scuola','profile.info.team':'Gruppo di progetto',
    'footer.impressum':'Note legali','footer.privacy':'Privacy','footer.privacyLong':'Informativa sulla privacy','legal.back':'← Alla home'
  },
  es: {
    'nav.home':'Inicio','nav.recipes':'Recetas','nav.favourites':'Favoritos','nav.calendar':'Plan','nav.shopping':'Compra','nav.community':'Comunidad','nav.profile':'Perfil',
    'common.save':'Guardar','common.cancel':'Cancelar','common.back':'Atrás','common.edit':'Editar','common.minutes':'min','common.portions':'porciones','common.author':'Autor','common.level':'Nivel','level.easy':'fácil','level.medium':'medio','level.hard':'difícil','common.time':'Tiempo',
    'login.title':'FoodFood — Iniciar sesión','login.tab.login':'Iniciar sesión','login.tab.register':'Registrarse',
    'login.field.name':'Nombre','login.field.username':'Usuario','login.field.password':'Contraseña',
    'login.stayLoggedIn':'Mantener sesión iniciada','login.forgot':'¿Olvidaste la contraseña?',
    'login.submit.login':'Iniciar sesión','login.submit.register':'Crear cuenta',
    'login.peek.hint':'¿Solo mirando?','login.peek.link':'Ver recetas de la comunidad ↓','login.scrollHint':'Más abajo','landing.backToTop':'Volver al inicio','login.headline.kochbuch':'Libro de <em>cocina.</em>','login.headline.einkauf':'Lista de la <em>compra.</em>','login.headline.wochen':'Plan <em>semanal.</em>',
    'dash.morning':'Buenos días','dash.afternoon':'Buenas tardes','dash.evening':'Buenas noches',
    'dash.newRecipe':'Nueva receta','dash.todayDinner':'Hoy · Cena','dash.cookNow':'Cocinar ahora',
    'dash.thisWeek':'Esta semana','dash.plan':'Plan','dash.recent':'Mis recetas','dash.empty':'libre','dash.noRecent':'Aún no hay recetas. ¡Agrega la primera!',
    'recipes.title':'Recetas','recipes.search':'Buscar título o ingrediente…',
    'recipes.filterTime.all':'Tiempo · todos','recipes.filterTime.30':'≤ 30 min','recipes.filterTime.60':'≤ 60 min','recipes.filterTime.120':'≤ 2 h',
    'recipes.filterLevel.all':'Nivel · todos','recipes.filterTag.all':'Tag · todos',
    'recipes.count':'recetas','recipes.empty':'No se encontraron recetas.','recipes.loadMore':'Cargar más',
    'recipe.fav':'Favorito','recipe.addToCart':'Añadir a la lista','recipe.addedToCart':'Añadido a la lista de la compra','recipe.favSet':'Añadir a favoritos','recipe.public':'Público','recipe.private':'Privado','recipe.publicToggleHint':'Visibilidad','recipe.notFound':'Receta no encontrada.',
    'recipe.ingredients':'Ingredientes','recipe.steps':'Preparación',
    'editor.newTitle':'Nueva receta','editor.editTitle':'Editar receta',
    'editor.field.title':'Título','editor.field.titlePh':'Título de la receta','editor.field.blurbPh':'Descripción corta...','editor.section.basics':'Basics','editor.ai.btn':'Import IA','editor.ai.notReady':'Import IA pronto — URL: ','editor.field.blurb':'Descripción',
    'editor.field.timeMin':'Tiempo (min)','editor.field.tags':'Tags (separados por coma)','editor.field.tagsPh':'italiano, horno',
    'editor.field.image':'Imagen','editor.image.drop':'Arrastra una imagen aquí o haz clic',
    'editor.ing.title':'Ingredientes','editor.ing.add':'+ Ingrediente','editor.ing.addGroup':'+ Grupo','editor.ing.groupPh':'p.ej. para la salsa','editor.step.title':'Pasos','editor.step.add':'+ Paso',
    'editor.ing.qty':'Cantidad','editor.ing.unit':'Unidad','editor.ing.name':'Ingrediente',
    'editor.step.placeholder':'¿Qué pasa en este paso?','editor.step.titlePh':'Título del paso','editor.field.tagsExisting':'Existentes:','editor.field.tagsPlaceholderDD':'Elige o escribe',
    'editor.ai.title':'Importar IA','editor.ai.desc':'Importar receta desde URL — imagen, ingredientes y pasos se extraen.',
    'editor.ai.import':'Importar','editor.ai.note':'Requiere proveedor + clave API en el perfil.','editor.ai.tab.url':'URL','editor.ai.tab.image':'Imagen','editor.ai.descImage':'Sube una foto.','editor.ai.imageDrop':'Arrastra o haz clic','editor.ai.loading':'Cargando…',
    'cal.title':'Plan semanal','cal.kw':'Sem.','cal.createShop':'Crear lista de la compra',
    'cal.meal.breakfast':'Desayuno','cal.meal.lunch':'Almuerzo','cal.meal.dinner':'Cena','cal.meal.other':'Otro','cal.meal.pick':'Elegir grupo','cal.pool':'Pool de recetas','cal.poolHint':'Arrastra a un día.','cal.showCommunity':'Mostrar recetas de la comunidad','cal.empty':'libre',
    'shop.title':'Lista de la compra','shop.clearDone':'Borrar marcadas','shop.regenerate':'Desde el plan','shop.clearAll':'Borrar todo','shop.addRecipe':'Añadir receta','shop.gen.1d':'1 día','shop.gen.2d':'2 días','shop.gen.3d':'3 días','shop.gen.1w':'1 semana','shop.noFavs':'Sin favoritos','shop.added':'Añadido',
    'shop.extras':'Mis artículos','shop.extras.placeholder':'Elemento personalizado…','shop.extras.add':'+ Añadir',
    'shop.overview':'Resumen','shop.total':'Total','shop.done':'Hecho','shop.open':'Pendientes',
    'shop.bulk':'Marcar todo','shop.empty':'No hay recetas planificadas. ¡Llena el plan!',
    'fav.title':'Favoritos','fav.count':'guardados','fav.empty':'Aún no hay favoritos — pulsa el corazón en una receta.',
    'com.title':'Comunidad','com.authorWeek':'Autor de la semana',
    'com.authorBlurb':'{recipe} — {count} favoritos esta semana','com.stats.recipes':'recetas','com.stats.recipeOne':'receta','com.stats.favs':'favoritos','com.stats.since':'desde','com.aowTopRecipes':'Recetas top','com.authorBlurbEmpty':'Nadie tiene aún suficientes corazones esta semana.',
    'com.viewProfile':'Ver perfil','com.shared':'Recetas','com.by':'por','com.empty':'Aún no hay recetas compartidas.','editor.field.public':'Público (mostrar en el feed)','author.recipesTitle':'Recetas públicas','author.empty':'Aún no hay recetas públicas.','author.publicCount':'recetas públicas','author.notFound':'Autor no encontrado',
    'profile.subtitle':'miembro desde 2026',
    'profile.tab.account':'Cuenta','profile.tab.prefs':'Preferencias','profile.tab.ai':'IA','profile.tab.data':'Datos','profile.tab.info':'Info','profile.tab.dataMgmt':'Gestionar cuenta','profile.acc.toggleChangepw':'Cambiar contraseña','profile.prefs.hint':'Aplicado a todas tus recetas.','profile.prefs.unitsDesc':'Visualización de ingredientes (g/kg vs. oz/lb).','profile.prefs.langDesc':'Idioma de la interfaz.','profile.dataMgmt.title':'Eliminar cuenta','profile.dataMgmt.warn':'Tu cuenta y todas las recetas, favoritos, planes de comidas y listas de compra se eliminarán definitivamente.','profile.dataMgmt.deleteBtn':'Eliminar definitivamente','profile.dataMgmt.confirm':'¿Seguro? Todos los datos serán eliminados.','profile.dataMgmt.confirmFinal':'¿Es realmente definitivo?',
    'profile.acc.title':'Detalles de la cuenta','profile.acc.username':'Usuario','profile.acc.displayName':'Nombre visible','profile.acc.newPass':'Nueva contraseña','profile.acc.changepw':'Cambiar contraseña','profile.acc.oldPw':'Contraseña actual','profile.acc.newPw':'Nueva contraseña','profile.acc.savePw':'Guardar','profile.acc.logout':'Cerrar sesión',
    'profile.prefs.title':'Preferencias','profile.prefs.servings':'Porciones por defecto','profile.prefs.units':'Sistema de unidades',
    'profile.prefs.metric':'métrico','profile.prefs.imperial':'imperial','profile.prefs.veg':'Resaltar recetas vegetarianas','profile.prefs.lang':'Idioma',
    'profile.ai.title':'Integración IA','profile.ai.note':'La clave API se guarda cifrada en el servidor. Sin clave, las funciones IA están desactivadas.',
    'profile.ai.provider':'Proveedor','profile.ai.key':'Clave API',
    'profile.data.title':'Datos','profile.data.export':'Exportar recetas (JSON)','profile.data.import':'Importar datos','profile.data.delete':'Eliminar cuenta',
    'profile.info.title':'Acerca de','profile.info.version':'Versión','profile.info.school':'Escuela','profile.info.team':'Equipo de proyecto',
    'footer.impressum':'Aviso legal','footer.privacy':'Privacidad','footer.privacyLong':'Política de privacidad','legal.back':'← Inicio'
  }
};

// --- aktuelle sprache lesen / setzen
export function getLang() {
  const v = localStorage.getItem(STORAGE_KEY);
  return LANGS.includes(v) ? v : DEFAULT_LANG;
}
export function setLang(lang) {
  if (!LANGS.includes(lang)) return;
  localStorage.setItem(STORAGE_KEY, lang);
  // --- sprache serverseitig nachziehen wenn eingeloggt (cookie geht automatisch mit)
  if (localStorage.getItem('ff_user')) {
    fetch('/api/users/updateprofile', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: lang })
    }).catch(() => {});
  }
  location.reload();
}
export function getLocaleTag() {
  return LOCALE_TAG[getLang()] || 'de-DE';
}

// --- key uebersetzen (fallback auf de / key)
export function t(key) {
  const lang = getLang();
  return (dict[lang] && dict[lang][key]) || dict.de[key] || key;
}

// --- alle elemente mit data-i18n / data-i18n-html / data-i18n-placeholder rendern
export function applyI18n(root = document) {
  document.documentElement.lang = getLang();
  root.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-html]').forEach(el => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  root.querySelectorAll('[data-i18n-title]').forEach(el => {
    el.title = t(el.dataset.i18nTitle);
  });
}
