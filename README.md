# 🍳 FoodFood

**Dein Kochbuch, Einkaufszettel und Wochenplan — an einem Ort.**

FoodFood ist eine Web-App zum Sammeln, Teilen und Planen von Rezepten: eigene Rezepte verwalten, in der Community stöbern, die Woche durchplanen und automatisch die passende Einkaufsliste generieren lassen. Inklusive KI-Import, der dir aus einer URL oder einem Foto ein fertiges Rezept zaubert.

🌐 **Live:** [foodfood.at](https://foodfood.at)

---

## ✨ Features

**Rezepte**
- Eigene Rezepte anlegen, bearbeiten, löschen (Zutaten mit Gruppen, Schritte, Nährwerte, Bild)
- Öffentlich oder privat schalten
- Bild-Upload (automatisch zu WebP optimiert)

**Community**
- Feed aller öffentlichen Rezepte mit Suche + Filter (Zeit, Schwierigkeit, Tags)
- **Author of the Week** — Autor des meistgelikten Rezepts der letzten 7 Tage
- Favoriten ❤️ + öffentliche Autor-Profile

**Planen & Einkaufen**
- Wochenplan per Drag & Drop (mobil: Tap-to-place), Rezept-Pool aus deinen Favoriten
- Einkaufsliste automatisch aus einem Rezept oder der ganzen Woche generieren, plus freie Extra-Einträge

**KI-Import** 🤖
- Rezept aus einer **URL** oder einem **Foto** extrahieren — du hinterlegst deinen eigenen API-Key
- Unterstützt OpenAI, Claude, Gemini und Grok

**Drumherum**
- Mehrsprachig: 🇩🇪 🇬🇧 🇫🇷 🇮🇹 🇪🇸
- Voll responsive inkl. mobilem Burger-Menü
- Metrisches & imperiales Einheitensystem

---

## 🛠️ Tech Stack

| Schicht | Technologie |
|---|---|
| **Frontend** | Vanilla HTML / CSS / JS (ES-Module, **kein Framework, kein Build-Step**) |
| **Backend** | Python · Flask · Gunicorn |
| **Datenbank** | MongoDB (PyMongo) |
| **Auth** | bcrypt + Session-Token im httpOnly-Cookie |
| **Infra** | Nginx (Reverse Proxy + statische Files) · Docker · Let's Encrypt |

---

## 🏗️ Architektur

```
Browser ──HTTPS──> Nginx ──/api/──> Gunicorn ──> Flask ──> MongoDB (Docker)
                    └── liefert das Frontend (statische Files)
```

Das Frontend ist reines Vanilla-JS und wird direkt von Nginx ausgeliefert — keine Node-Toolchain, kein Bundler. Alle API-Calls laufen über `/api/` als Reverse-Proxy ans Flask-Backend.

---

## 🔒 Sicherheit

FoodFood ist gegen die üblichen Web-Angriffe gehärtet:

- **XSS** — zentrales HTML-Escaping auf allen User-Content-Sinks + **Content-Security-Policy** (kein inline/fremdes JS)
- **Session-Token im httpOnly-Cookie** (`Secure`, `SameSite=Strict`) → für JS unsichtbar, schützt vor Token-Diebstahl & CSRF
- **NoSQL-Injection** — Typ-Guards auf allen Auth-Inputs
- **IDOR** — Zugriff auf Rezepte/Favoriten/Kalender nur auf eigene oder öffentliche Daten
- **SSRF-Schutz** beim KI-Import (kein Zugriff aufs interne Netz / Cloud-Metadata)
- **Rate-Limiting** auf Login, Registrierung und KI-Endpoints
- API-Keys werden write-only behandelt (nie an den Client zurückgegeben)

---

## 📂 Projektstruktur

```
FoodFood/
├── Frontend/            # statische Web-App (11 Seiten)
│   ├── *.html
│   ├── css/             # base · layout · components
│   ├── js/
│   │   ├── common/      # api, auth, i18n, dialog, …
│   │   └── pages/       # eine Datei pro Seite
│   └── assets/
├── Backend/
│   ├── api.py           # Flask-Routen
│   ├── helpers/         # Logik pro Feature (eine Datei pro Endpoint-Gruppe)
│   ├── schemas/         # MongoDB-Dokument-Schemas
│   └── seed.py          # Test-Daten
├── deploy/              # Nginx-Config
└── docker-compose.yml   # MongoDB
```

---

## 🚀 Schnellstart (lokal)

```bash
docker compose up -d                          # MongoDB starten
cd Backend
pip install --break-system-packages -r requirements.txt
python3 seed.py                               # Test-User anlegen:  test / Testest1!
python3 api.py                                # Dev-Server (oder Gunicorn, siehe deployment.md)
```

Frontend dann über einen statischen Server bzw. Nginx ausliefern.

---

## ⚙️ Konfiguration (`.env`)

Die App liest zwei Umgebungs-Variablen. Vorlage kopieren und anpassen:

```bash
cp .env.example .env
```

Der systemd-Service lädt `.env` automatisch (`EnvironmentFile`). Lokal ohne Service kann man die Werte auch direkt setzen, z.B. `FF_DEBUG=1 python3 api.py`.

| Variable | Default | Bedeutung |
|----------|---------|-----------|
| `FF_MONGO_URI` | `mongodb://localhost:27017/FoodFood` | DB-Adresse. Ändern für andere Maschine / Port / Cloud (Atlas). Wird **auch vom Rate-Limiter** als Storage genutzt — ohne diese Variable teilen sich die Gunicorn-Worker keinen Zähler. |
| `FF_DEBUG` | `0` | Flask-Debug. `1` = an (nur lokal! zeigt Code bei Fehlern), `0` = aus. In Produktion immer `0`. |

> `.env` enthält evtl. echte Adressen → ist im `.gitignore`, wird **nicht** committet. Nur `.env.example` ist im Repo.

---

<sub>Schulprojekt · HTL · Vanilla-Stack ohne Framework, by design.</sub>
