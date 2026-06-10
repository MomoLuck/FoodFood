<div align="center">

# 🍳 FoodFood

**Dein Kochbuch, Einkaufszettel und Wochenplan — an einem Ort.**

`Vanilla JS` · `kein Build-Step` · `Flask + MongoDB` · `bcrypt + httpOnly-Sessions` · `KI-Import` · `5 Sprachen`

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-Gunicorn-000000?logo=flask&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-PyMongo-47A248?logo=mongodb&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-Reverse%20Proxy-009639?logo=nginx&logoColor=white)
![Build](https://img.shields.io/badge/build-none-success)
![Frontend](https://img.shields.io/badge/frontend-vanilla%20JS-f7df1e?logo=javascript&logoColor=black)

[🌐 **Live: foodfood.at**](https://foodfood.at) · [Features](#-features) · [Stack](#-tech-stack) · [Architektur](#-architektur) · [Sicherheit](#-sicherheit) · [Schnellstart](#-schnellstart-lokal)

</div>

---

FoodFood ist eine Web-App zum Sammeln, Teilen und Planen von Rezepten: eigene Rezepte verwalten, in der Community stöbern, die Woche durchplanen und automatisch die passende Einkaufsliste generieren lassen. Inklusive KI-Import, der dir aus einer URL oder einem Foto ein fertiges Rezept zaubert.

Bewusst ohne Framework und ohne Build-Step gebaut — das Frontend ist reines Vanilla-JS, das Nginx direkt ausliefert.

## Inhalt

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architektur](#-architektur)
- [Sicherheit](#-sicherheit)
- [Projektstruktur](#-projektstruktur)
- [Schnellstart (lokal)](#-schnellstart-lokal)
- [Konfiguration](#-konfiguration-env)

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

Eine Origin, ein Einstiegspunkt: Nginx liefert das statische Frontend selbst aus und reicht nur `/api/`-Requests intern ans Flask-Backend weiter. Dadurch laufen Frontend und API same-origin (kein CORS nötig), TLS endet zentral an einer Stelle, und das Backend hängt nie direkt im Netz.

```
                         ┌──────────────────────────────┐
   Browser ──HTTPS──▶    │            Nginx             │
                         │  ┌────────────────────────┐  │
                         │  │ /         statische     │  │
                         │  │           Files (FE)    │  │
                         │  ├────────────────────────┤  │
                         │  │ /api/  ──reverse-proxy──┼──┼──▶ Gunicorn ──▶ Flask ──▶ MongoDB
                         │  └────────────────────────┘  │        (127.0.0.1:5000)    (Docker)
                         └──────────────────────────────┘
```

**Request-Flow:**
1. Der Browser spricht ausschließlich mit Nginx über HTTPS (Let's-Encrypt-Cert).
2. Statische Pfade (`/`, `/rezepte`, CSS/JS, `/uploads`) beantwortet Nginx direkt von der Platte.
3. Alles unter `/api/` geht per Reverse-Proxy an Gunicorn auf `127.0.0.1:5000` — von außen nicht erreichbar.
4. Flask kapselt jede Feature-Gruppe in einem eigenen Helper; persistiert wird in MongoDB (PyMongo).

---

## 🔒 Sicherheit

FoodFood ist gegen die üblichen Web-Angriffe gehärtet:

- **XSS** — zentrales HTML-Escaping auf allen User-Content-Sinks + **Content-Security-Policy** (kein inline/fremdes JS)
- **Session-Token im httpOnly-Cookie** (`Secure`, `SameSite=Strict`) → für JS unsichtbar, schützt vor Token-Diebstahl & CSRF
- **NoSQL-Injection** — Typ-Guards auf allen Auth-Inputs
- **IDOR** — Zugriff auf Rezepte/Favoriten/Kalender nur auf eigene oder öffentliche Daten
- **SSRF-Schutz** beim KI-Import (kein Zugriff aufs interne Netz / Cloud-Metadata)
- **Rate-Limiting** auf Login, Registrierung und KI-Endpoints (pro echter Client-IP via `X-Forwarded-For` + ProxyFix)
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

<div align="center">
<sub>Schulprojekt · HTL · Vanilla-Stack ohne Framework, by design.</sub>
</div>
