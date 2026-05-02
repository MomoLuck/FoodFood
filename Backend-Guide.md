# FoodFood – Backend Development Guide

Dieser Guide fasst die Vorgaben für die Backend-Entwicklung zusammen. Er ist verbindlich und ergänzt das Pflichtenheft.

## 1. Tech Stack

| Komponente | Technologie | Version |
|---|---|---|
| Sprache | Python | 3.12 |
| Framework | Flask | aktuell |
| WSGI-Server | Gunicorn | aktuell |
| Datenbank | MongoDB | 7.x |
| MongoDB-Treiber | PyMongo | 4.x |
| Passwort-Hashing | bcrypt | aktuell |
| Containerisierung | Docker / Docker Compose | aktuell |
| Reverse Proxy | Nginx | 1.24+ |

Keine zusätzlichen Frameworks ohne Absprache (kein Django, kein FastAPI, kein ORM wie SQLAlchemy). Wir bleiben bei Flask + PyMongo.

## 2. Architektur-Prinzipien

- **Reine REST-API:** Backend liefert ausschließlich JSON aus, kein Server-Side-Templating.
- **Schichten-Trennung:**
  - Routen-Handler (Flask Blueprints) → Request-Annahme, Validierung, Response
  - Service-Layer → Geschäftslogik
  - Repository-Layer → einziger Ort, an dem PyMongo-Aufrufe stehen
- Modulübergreifender Zugriff erfolgt über Service-Funktionen, nicht über interne Strukturen anderer Module.

## 3. Modulstruktur

Jedes Modul wird als Flask-Blueprint registriert.

```
backend/
├── auth/          # Registrierung, Login, Logout, Session
├── recipes/       # CRUD für Rezepte, Portionsrechner, Vorschlagslogik
├── calendar/      # Zuordnung Rezept ↔ Tag
├── shopping/      # Einkaufslisten (Snapshot-Erzeugung, Abhaken)
├── favourites/    # Favoriten-Verwaltung
├── feed/          # Community-Feed mit Pagination
├── ai/            # Anbindung OpenAI / Gemini
├── export/        # PDF-Export für Rezepte und Einkaufslisten
└── common/        # Validatoren, Decorators, Hilfsfunktionen
```

Pro Modul:
- `routes.py` – Flask-Routen
- `service.py` – Geschäftslogik
- `repository.py` – PyMongo-Aufrufe

## 4. Authentifizierung

- Server-seitige Sessions über Flask, Cookie als `HttpOnly` und `Secure`.
- Passwörter mit **bcrypt** hashen.
- Geschützte Endpunkte verwenden den `@login_required`-Decorator (in `common/`).

## 5. REST-API-Konventionen

- **Versionierung:** Alle Endpunkte unter `/api/v1/`.
- **Datenformat:** JSON (UTF-8) in Request und Response.
- **HTTP-Methoden:** GET (lesen), POST (erstellen), PUT/PATCH (ändern), DELETE (löschen).
- **Statuscodes:**
  - `200` OK, `201` Created
  - `400` Bad Request (Validierung), `401` Unauthorized, `403` Forbidden, `404` Not Found
  - `500` Internal Server Error
- **Fehler-Response:** `{"error": "Beschreibung"}`
- **Erfolgs-Response:** Sinnvolle Daten oder `{"success": true}` bei reinen Aktionen.

## 6. Datenbank-Vorgaben

- **Collections:** `users`, `recipes`, `calendar`, `shopping_lists`.
- **Schema-Validierung** ist auf DB-Ebene aktiv (`validationLevel: "strict"`). Schema-Verstöße werden von MongoDB abgewiesen.
- **ObjectIds:** Beim Schreiben als `ObjectId(...)` casten, nicht als String.
- **Datentypen:**
  - `amount` (Zutaten) ist `double` → in Python `float()` casten
  - `servings`, `calories` sind `int` → `int()` casten
  - Datumsfelder als `datetime`-Objekt in UTC (`datetime.utcnow()`).
- **Indizes** sind Teil des Setup-Skripts.

## 7. Snapshot-Prinzip bei Einkaufslisten

Beim Hinzufügen eines Rezepts zur Einkaufsliste:

1. Rezept aus DB laden
2. Zutatenmengen anhand der gewünschten Portionsanzahl umrechnen (im Backend)
3. Neues `shopping_lists`-Dokument mit allen Items anlegen (`checked: false`)
4. Spätere Änderungen am Rezept beeinflussen bereits erstellte Einkaufslisten nicht.

## 8. KI-Anbindung

- Service-Klasse `AIClient` mit einheitlichem Interface
- Implementierungen pro Anbieter: `OpenAIClient`, `GeminiClient`
- Auswahl anhand der User-Einstellung
- API-Key des Users wird verschlüsselt gespeichert
- Bei fehlendem/ungültigem Key: definierte Exception → HTTP 403

## 9. Validierung & Fehlerbehandlung

- Eingaben werden im Routen-Handler bzw. Service validiert, bevor sie in die DB gehen. Das DB-Schema ist die letzte Verteidigungslinie, nicht die erste.
- Erwartete Fehler → spezifische HTTP-Codes (400, 401, 403, 404)
- Unerwartete Exceptions → zentral abfangen, HTTP 500 mit generischer Nachricht, Details ins Log

## 10. Logging

- Pythons Standard-`logging`-Modul
- Level: `INFO` für normale Ereignisse (Login, Rezept angelegt), `WARNING`, `ERROR`, `CRITICAL`
- Sensible Daten (Passwörter, API-Keys, vollständige KI-Antworten) gehören nicht ins Log.

## 11. Konfiguration

- Secrets über Umgebungsvariablen (`.env` lokal, Docker-Env in Produktion)
- Erforderliche Variablen: Datenbank-Credentials, Session-Secret, Verschlüsselungs-Key für API-Keys

## 12. Code-Style

- PEP 8 als Grundlage
- Sprechende englische Namen
- Funktionen kurz, eine Aufgabe pro Funktion
- Docstrings für nicht-triviale Funktionen

## 13. Git-Workflow

- Feature-Branches: `feature/<kurzbeschreibung>`
- Bugfix-Branches: `fix/<kurzbeschreibung>`
- Pull Request mit Code-Review vor Merge in den Hauptbranch

## 14. Tests

- **Pytest** für Unit- und Integrationstests
- Geschäftslogik (Portionsrechner, Snapshot-Erzeugung, Vorschlagslogik) hat Unit-Tests
- REST-Endpunkte haben Integrationstests
- Postman-Collection im Repo pflegen
