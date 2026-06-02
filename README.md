# FoodFood

Revolutionäre Rezept-management-App.

Vanilla HTML/CSS/JS Frontend (kein Framework, kein Build) + Flask/MongoDB Backend.

## Aufbau

```
Browser ──HTTPS──> Nginx ──/api/──> gunicorn ──> Flask ──> MongoDB (Docker)
                    └── liefert Frontend (statische Files)
```

## Doku

- [docs/deployment.md](docs/deployment.md) — auf neuem Server aufsetzen
- [docs/backend.md](docs/backend.md) — Backend-Code erklärt
- [docs/frontend.md](docs/frontend.md) — Frontend-Code erklärt

## Konfiguration (.env)

Die App liest zwei Umgebungs-Variablen. Vorlage kopieren und anpassen:

```bash
cp .env.example .env
```

Der systemd-Service lädt `.env` automatisch (`EnvironmentFile`). Lokal ohne Service kann man die Werte auch direkt setzen, z.B. `FF_DEBUG=1 python3 api.py`.

| Variable | Default | Bedeutung |
|----------|---------|-----------|
| `FF_MONGO_URI` | `mongodb://localhost:27017/FoodFood` | DB-Adresse. Ändern für andere Maschine / Port / Cloud (Atlas). |
| `FF_DEBUG` | `0` | Flask-Debug. `1` = an (nur lokal! zeigt Code bei Fehlern), `0` = aus. In Produktion immer `0`. |

`.env` enthält evtl. echte Adressen → ist im `.gitignore`, wird **nicht** committet. Nur `.env.example` ist im Repo.

## Schnellstart (lokal)

```bash
docker compose up -d                          # MongoDB
cd Backend
pip install --break-system-packages -r requirements.txt
python3 seed.py                               # Test-User: test / Testest1!
python3 api.py                                # oder via gunicorn (siehe deployment.md)
```
